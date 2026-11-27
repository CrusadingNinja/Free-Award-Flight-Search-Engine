'use strict';

var assert = require('assert');
var http = require('http');

var transferEngine = require('../server/transferEngine');
var seatsClient = require('../server/seatsClient');
var awardChartEngine = require('../server/awardChartEngine');
var serverModule = require('../server/index');

function httpRequest(port, method, path, bodyObj) {
  return new Promise(function (resolve, reject) {
    var payload = bodyObj ? JSON.stringify(bodyObj) : null;
    var headers = { 'Accept': 'application/json' };
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload, 'utf8');
    }

    var req = http.request({
      hostname: '127.0.0.1',
      port: port,
      path: path,
      method: method,
      headers: headers
    }, function (res) {
      var raw = '';
      res.on('data', function (chunk) { raw += chunk; });
      res.on('end', function () {
        var json = null;
        try {
          json = JSON.parse(raw);
        } catch (e) {
          json = { raw: raw };
        }
        resolve({ status: res.statusCode, body: json });
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function runUnitTests() {
  console.log('--- Running Unit Tests ---');

  // 1. parseTaxesUsd
  assert.strictEqual(transferEngine.parseTaxesUsd('$159.80 USD'), 159.8);
  assert.strictEqual(transferEngine.parseTaxesUsd('$5.60'), 5.6);
  assert.strictEqual(transferEngine.parseTaxesUsd('$1,245.50 USD'), 1245.5);
  assert.strictEqual(transferEngine.parseTaxesUsd(null), 0);

  // 2. getEffectiveTransferOption with active vs expired bonus
  var now = new Date('2026-11-26T00:00:00Z');
  var partnerWithActiveBonus = {
    program: 'chaseus',
    base_ratio: 1,
    bonuses: [
      {
        id: 'b1',
        ratio: 1.3,
        bonus_percent: 30,
        text: '30% transfer bonus',
        start_date: '2026-11-01T00:00:00Z',
        end_date: '2026-12-05T23:59:59Z'
      }
    ]
  };
  var eff = transferEngine.getEffectiveTransferOption(partnerWithActiveBonus, now);
  assert.strictEqual(eff.baseRatio, 1);
  assert.strictEqual(eff.effectiveRatio, 1.3);
  assert.strictEqual(eff.bonusPercent, 30);

  var expiredBonusPartner = {
    program: 'amexus',
    base_ratio: 1,
    bonuses: [
      {
        id: 'b_old',
        ratio: 1.25,
        bonus_percent: 25,
        start_date: '2026-09-01T00:00:00Z',
        end_date: '2026-10-01T00:00:00Z'
      }
    ]
  };
  var effOld = transferEngine.getEffectiveTransferOption(expiredBonusPartner, now);
  assert.strictEqual(effOld.effectiveRatio, 1);
  assert.strictEqual(effOld.bonusPercent, 0);

  // 3. computeFlightTransferPaths: single card, direct, combined wallet, and savings
  var transferByAirline = {
    british: [
      { program: 'chaseus', friendly_name: 'Chase Ultimate Rewards', short_name: 'Chase UR', color: '#1155CC', region: 'US', base_ratio: 1, bonuses: partnerWithActiveBonus.bonuses },
      { program: 'amexus', friendly_name: 'Amex Membership Rewards', short_name: 'Amex MR', color: '#006FCF', region: 'US', base_ratio: 1, bonuses: [] }
    ]
  };
  var sampleFlight = {
    flight_ref: 'ref123',
    origin: 'JFK',
    destination: 'LHR',
    cabin: 'business',
    departs_at: '2026-12-05 19:00',
    arrives_at: '2026-12-06 07:10',
    stops: 0,
    flights: 'BA112',
    miles_price: 50000,
    mileage_program: 'british',
    operating_carriers: ['BA'],
    taxes: '$250.00 USD',
    duration_minutes: 430,
    minutes_old: 15,
    remaining_seats: 2
  };

  // Single card bookable via Chase 30% bonus (ceil(50000 / 1.3) = 38462)
  var walletSingle = { cards: { chaseus: 40000 }, airlines: {} };
  var resSingle = transferEngine.computeFlightTransferPaths(sampleFlight, transferByAirline, walletSingle, 1, now);
  assert.strictEqual(resSingle.bestEffectivePoints, 38462);
  assert.strictEqual(resSingle.walletSummary.status, 'bookable_single_card');
  assert.strictEqual(resSingle.walletSummary.isBookable, true);

  // Direct airline miles bookable for 2 seats (100k miles)
  var walletDirect = { cards: {}, airlines: { british: 105000 } };
  var resDirect = transferEngine.computeFlightTransferPaths(sampleFlight, transferByAirline, walletDirect, 2, now);
  assert.strictEqual(resDirect.totalMiles, 100000);
  assert.strictEqual(resDirect.walletSummary.status, 'bookable_direct');
  assert.strictEqual(resDirect.walletSummary.isBookable, true);

  // Combined wallet bookable (20k BA + 25k Chase * 1.3 = 52.5k >= 50k)
  var walletCombined = { cards: { chaseus: 25000 }, airlines: { british: 20000 } };
  var resCombined = transferEngine.computeFlightTransferPaths(sampleFlight, transferByAirline, walletCombined, 1, now);
  assert.strictEqual(resCombined.walletSummary.status, 'bookable_combined');
  assert.strictEqual(resCombined.walletSummary.isBookable, true);

  // Insufficient wallet
  var walletLow = { cards: { amexus: 5000 }, airlines: {} };
  var resLow = transferEngine.computeFlightTransferPaths(sampleFlight, transferByAirline, walletLow, 1, now);
  assert.strictEqual(resLow.walletSummary.status, 'insufficient');
  assert.strictEqual(resLow.walletSummary.isBookable, false);

  // 4. CPP calculation & daily heatmap aggregation
  assert.strictEqual(transferEngine.calculateCpp(2250, 250, 50000), 4.0);
  var enriched = transferEngine.enrichFlight(sampleFlight, transferByAirline, walletSingle, 1, now);
  var daily = transferEngine.buildDailyPriceSummary([enriched]);
  assert.ok(daily['2026-12-05']);
  assert.strictEqual(daily['2026-12-05'].minMiles, 50000);
  assert.strictEqual(daily['2026-12-05'].minEffectivePoints, 38462);
  assert.strictEqual(daily['2026-12-05'].byCabin.business.minMiles, 50000);

  // 5. AwardChartEngine unit tests
  var jfkLhrDist = awardChartEngine.computeDistanceMiles('JFK', 'LHR');
  assert.strictEqual(jfkLhrDist.estimated, false);
  assert.ok(jfkLhrDist.miles > 3400 && jfkLhrDist.miles < 3500, 'Expected ~3451 mi for JFK-LHR');

  var chartOut = awardChartEngine.generateChartResults({
    origins: ['JFK'],
    destinations: ['LHR'],
    start_date: '2027-09-15',
    end_date: '2027-09-22',
    cabin: 'business',
    wallet: { cards: { chaseus: 90000 }, airlines: {} }
  }, transferByAirline);
  assert.strictEqual(chartOut.resultMode, 'chart_365');
  assert.ok(chartOut.flights.length >= 5, 'Expected multiple chart saver business programs');
  assert.strictEqual(chartOut.flights[0].isChartEstimate, true);
  assert.ok(chartOut.externalSearchLinks.some(function (l) { return l.id === 'google_flights'; }));

  console.log('Unit tests passed!');
}

async function runIntegrationTests() {
  console.log('--- Running Live Integration Tests ---');
  var server = serverModule.createServer();

  await new Promise(function (resolve) {
    server.listen(0, '127.0.0.1', resolve);
  });
  var port = server.address().port;

  try {
    // 1. Health & capabilities
    var health = await httpRequest(port, 'GET', '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ok');

    var caps = await httpRequest(port, 'GET', '/api/capabilities');
    assert.strictEqual(caps.status, 200);
    assert.strictEqual(caps.body.cached_search, true);
    assert.ok(caps.body.freeMaxDate);

    // 2. Programs & live transfer matrix
    var programs = await httpRequest(port, 'GET', '/api/programs');
    assert.strictEqual(programs.status, 200);
    assert.ok(programs.body.airlines.united);
    assert.ok(programs.body.cards.chaseus);
    assert.ok(Array.isArray(programs.body.transferMatrix.byCard.chaseus));
    assert.ok(programs.body.transferMatrix.byCard.chaseus.length > 5);

    // 3. Airport search
    var airports = await httpRequest(port, 'GET', '/api/airports?q=Tokyo');
    assert.strictEqual(airports.status, 200);
    var hasTyo = airports.body.meta_codes.some(function (m) { return m.code === 'TYO'; });
    var hasHnd = airports.body.airports.some(function (a) { return a.iata === 'HND'; });
    assert.ok(hasTyo, 'Expected TYO meta code');
    assert.ok(hasHnd, 'Expected HND airport');

    // 4. Live flight search JFK -> LHR
    var startDate = seatsClient.getUtcDateString(2);
    var endDate = seatsClient.getUtcDateString(14);
    var searchRes = await httpRequest(port, 'POST', '/api/search', {
      origins: ['JFK'],
      destinations: ['LHR'],
      start_date: startDate,
      end_date: endDate,
      max_stops: 3,
      min_seats: 1,
      max_results: 15
    });
    assert.strictEqual(searchRes.status, 200);
    assert.ok(Array.isArray(searchRes.body.flights));
    assert.ok(searchRes.body.flights.length > 0, 'Expected real flights for JFK -> LHR');
    var firstFlight = searchRes.body.flights[0];
    assert.ok(firstFlight.flight_ref);
    assert.ok(firstFlight.programMeta);
    assert.ok(Array.isArray(firstFlight.transferPaths));
    assert.ok(Object.keys(searchRes.body.dailyPrices).length > 0);

    // 5. Flight detail lookup
    var detailRes = await httpRequest(port, 'GET', '/api/flight/' + encodeURIComponent(firstFlight.flight_ref) + '?seats=1');
    assert.strictEqual(detailRes.status, 200);
    assert.ok(Array.isArray(detailRes.body.segments));
    assert.ok(detailRes.body.segments.length > 0);
    assert.ok(detailRes.body.url);

    // 6. Explore NYC -> EUR
    var exploreRes = await httpRequest(port, 'POST', '/api/explore', {
      origins: ['NYC'],
      regionCode: 'EUR',
      start_date: startDate,
      end_date: seatsClient.getUtcDateString(10),
      max_stops: 0
    });
    assert.strictEqual(exploreRes.status, 200);
    assert.ok(Array.isArray(exploreRes.body.destinations));
    assert.ok(exploreRes.body.destinations.length > 0, 'Expected grouped EUR destinations from NYC');

    // 7. 365-Day Free Search (Day +300) returns Hybrid Award Chart + Live Links
    var day300Start = seatsClient.getUtcDateString(300);
    var day307End = seatsClient.getUtcDateString(307);
    var chartSearchRes = await httpRequest(port, 'POST', '/api/search', {
      origins: ['JFK'],
      destinations: ['LHR'],
      start_date: day300Start,
      end_date: day307End,
      cabin: 'business'
    });
    assert.strictEqual(chartSearchRes.status, 200);
    assert.strictEqual(chartSearchRes.body.resultMode, 'chart_365');
    assert.ok(chartSearchRes.body.flights.length > 0);
    assert.strictEqual(chartSearchRes.body.flights[0].isChartEstimate, true);
    assert.ok(chartSearchRes.body.flights[0].transferPaths.length > 0);
    assert.ok(Array.isArray(chartSearchRes.body.externalSearchLinks) && chartSearchRes.body.externalSearchLinks.length >= 3);

    // 8. Chart flight detail lookup
    var chartRef = chartSearchRes.body.flights[0].flight_ref;
    var chartDetail = await httpRequest(port, 'GET', '/api/flight/' + encodeURIComponent(chartRef) + '?seats=2');
    assert.strictEqual(chartDetail.status, 200);
    assert.strictEqual(chartDetail.body.isChartEstimate, true);
    assert.ok(chartDetail.body.flight && chartDetail.body.flight.chartRule);

    // 9. Hybrid Split search straddling Day 60
    var straddleStart = seatsClient.getUtcDateString(50);
    var straddleEnd = seatsClient.getUtcDateString(75);
    var splitRes = await httpRequest(port, 'POST', '/api/search', {
      origins: ['JFK'],
      destinations: ['LHR'],
      start_date: straddleStart,
      end_date: straddleEnd,
      max_stops: 3
    });
    assert.strictEqual(splitRes.status, 200);
    assert.strictEqual(splitRes.body.resultMode, 'hybrid_split');
    assert.ok(Array.isArray(splitRes.body.chartResults) && splitRes.body.chartResults.length > 0);

    // 10. 365-Day Explore (Day +240) & Calendar (Day +300)
    var day240 = seatsClient.getUtcDateString(240);
    var day247 = seatsClient.getUtcDateString(247);
    var expChartRes = await httpRequest(port, 'POST', '/api/explore', {
      origins: ['NYC'],
      regionCode: 'EUR',
      start_date: day240,
      end_date: day247
    });
    assert.strictEqual(expChartRes.status, 200);
    assert.strictEqual(expChartRes.body.resultMode, 'chart_365');
    assert.ok(expChartRes.body.destinations.length >= 10);

    var calChartRes = await httpRequest(port, 'POST', '/api/calendar', {
      origins: ['JFK'],
      destinations: ['LHR'],
      start_date: day300Start,
      end_date: day307End
    });
    assert.strictEqual(calChartRes.status, 200);
    assert.strictEqual(calChartRes.body.resultMode, 'chart_365');
    assert.ok(calChartRes.body.chartSummary);

    // 11. Validation: >365-day date range rejected cleanly
    var day400 = seatsClient.getUtcDateString(400);
    var errRes = await httpRequest(port, 'POST', '/api/search', {
      origins: ['JFK'],
      destinations: ['LHR'],
      start_date: day400,
      end_date: day400
    });
    assert.strictEqual(errRes.status, 400);
    assert.strictEqual(errRes.body.code, 'DATE_OUT_OF_365_WINDOW');

    console.log('Live integration tests passed! (' + searchRes.body.flights.length + ' real JFK->LHR flights, ' + exploreRes.body.destinations.length + ' EUR explore hubs, ' + chartSearchRes.body.flights.length + ' 365d chart options)');
  } finally {
    await new Promise(function (resolve) {
      server.close(resolve);
    });
  }
}

async function main() {
  try {
    runUnitTests();
    await runIntegrationTests();
    console.log('ALL TESTS PASSED');
    process.exit(0);
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exit(1);
  }
}

main();
