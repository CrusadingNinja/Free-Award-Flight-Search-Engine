'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var url = require('url');

var programsData = require('./programsData');
var seatsClient = require('./seatsClient');
var transferEngine = require('./transferEngine');
var awardChartEngine = require('./awardChartEngine');

var ROOT_DIR = path.resolve(__dirname, '..');
var PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');

/**
 * Loads optional .env file into process.env without external dependencies.
 */
function loadDotEnv() {
  var envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    var content = fs.readFileSync(envPath, 'utf8');
    var lines = content.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line || line.charAt(0) === '#') continue;
      var eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      var key = line.slice(0, eqIdx).trim();
      var val = line.slice(eqIdx + 1).trim();
      if ((val.charAt(0) === '"' && val.charAt(val.length - 1) === '"') ||
          (val.charAt(0) === "'" && val.charAt(val.length - 1) === "'")) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch (e) {
    // Ignore malformed .env
  }
}

loadDotEnv();

var MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function sendJson(res, statusCode, payload) {
  var body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function sendError(res, err) {
  var statusCode = (err && err.statusCode) ? err.statusCode : 500;
  var payload = {
    error: (err && err.message) ? err.message : 'Internal server error',
    code: (err && err.code) ? err.code : 'INTERNAL_ERROR'
  };
  if (err && err.details) {
    payload.details = err.details;
  }
  sendJson(res, statusCode, payload);
}

function readJsonBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    var size = 0;
    var maxBytes = 1024 * 1024;
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > maxBytes) {
        var err = new Error('Request body too large');
        err.statusCode = 413;
        err.code = 'PAYLOAD_TOO_LARGE';
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () {
      var raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        var parseErr = new Error('Invalid JSON request body');
        parseErr.statusCode = 400;
        parseErr.code = 'INVALID_JSON';
        reject(parseErr);
      }
    });
    req.on('error', function (err) {
      reject(err);
    });
  });
}

function getApiKeyFromReq(req) {
  var headerKey = req.headers['x-seats-api-key'];
  if (headerKey && String(headerKey).trim()) {
    return String(headerKey).trim();
  }
  return process.env.SEATS_AERO_API_KEY ? String(process.env.SEATS_AERO_API_KEY).trim() : '';
}

function buildAirportLookupMap() {
  var map = {};
  for (var i = 0; i < programsData.POPULAR_AIRPORTS.length; i++) {
    var ap = programsData.POPULAR_AIRPORTS[i];
    map[ap.iata] = ap;
  }
  return map;
}

var AIRPORT_LOOKUP = buildAirportLookupMap();

/**
 * Sorts enriched flights according to requested sort field & direction.
 */
function sortEnrichedFlights(flights, sortField, sortDirection) {
  var dir = sortDirection === 'desc' ? -1 : 1;
  var field = sortField || 'effective_points';
  var copy = flights.slice();

  copy.sort(function (a, b) {
    var cmp = 0;
    if (field === 'effective_points') {
      cmp = (a.bestEffectivePoints || a.totalMiles || 0) - (b.bestEffectivePoints || b.totalMiles || 0);
    } else if (field === 'mileage_cost') {
      cmp = (a.miles_price || 0) - (b.miles_price || 0);
    } else if (field === 'taxes') {
      cmp = (a.taxesUsd || 0) - (b.taxesUsd || 0);
    } else if (field === 'duration_minutes') {
      cmp = (a.duration_minutes || 0) - (b.duration_minutes || 0);
    } else if (field === 'stops') {
      cmp = (a.stops || 0) - (b.stops || 0);
    } else if (field === 'departure_time') {
      cmp = String(a.departs_at || '').localeCompare(String(b.departs_at || ''));
    }
    if (cmp !== 0) return cmp * dir;
    return (a.miles_price || 0) - (b.miles_price || 0);
  });

  return copy;
}

/**
 * Routes API requests.
 */
async function handleApiRequest(req, res, parsedUrl) {
  var pathname = parsedUrl.pathname;
  var method = req.method.toUpperCase();
  var apiKey = getApiKeyFromReq(req);

  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      status: 'ok',
      mode: apiKey ? 'pro' : 'free',
      stats: seatsClient.getStats(),
      serverTimeUtc: new Date().toISOString()
    });
  }

  if (method === 'GET' && pathname === '/api/capabilities') {
    var caps = await seatsClient.getCapabilities(apiKey);
    return sendJson(res, 200, caps);
  }

  if (method === 'GET' && pathname === '/api/programs') {
    var matrix = await seatsClient.getLiveTransferMatrix();
    return sendJson(res, 200, {
      airlines: programsData.AIRLINE_PROGRAMS,
      cards: programsData.CARD_PROGRAMS,
      metaCodes: programsData.META_CODES,
      transferMatrix: matrix,
      activeBonuses: matrix.activeBonuses
    });
  }

  if (method === 'GET' && pathname === '/api/airports') {
    var q = parsedUrl.query && parsedUrl.query.q ? parsedUrl.query.q : '';
    var limit = parsedUrl.query && parsedUrl.query.limit ? parsedUrl.query.limit : 15;
    var airportRes = await seatsClient.searchAirports(q, limit);
    return sendJson(res, 200, airportRes);
  }

  if (method === 'POST' && pathname === '/api/search') {
    var body = await readJsonBody(req);
    var seats = Math.min(Math.max(Number(body.min_seats) || 1, 1), 9);
    var sortField = body.sort || 'effective_points';
    var apiSort = sortField === 'effective_points' ? 'mileage_cost' : sortField;

    var todayUtc = seatsClient.getUtcDateString(0);
    var freeMaxDate = seatsClient.getUtcDateString(60);
    var max365Date = seatsClient.getMax365Date();
    var startDate = String(body.start_date || todayUtc).slice(0, 10);
    var endDate = String(body.end_date || startDate).slice(0, 10);

    if (endDate < startDate) {
      return sendJson(res, 400, { error: 'End date must be on or after start date.', code: 'INVALID_DATE_RANGE' });
    }
    if (endDate > max365Date) {
      return sendJson(res, 400, {
        error: 'Searches are supported up to 365 days in advance (' + max365Date + ').',
        code: 'DATE_OUT_OF_365_WINDOW',
        details: { todayUtc: todayUtc, maxAllowedDate: max365Date }
      });
    }

    var expandedOrigCheck = seatsClient.expandAirportCodes(body.origins || []);
    var expandedDestCheck = seatsClient.expandAirportCodes(body.destinations || []);
    if (!expandedOrigCheck.length) {
      return sendJson(res, 400, { error: 'Please provide at least one valid 3-letter origin airport or metro code (e.g. JFK, NYC).', code: 'INVALID_ORIGIN' });
    }
    if (!expandedDestCheck.length) {
      return sendJson(res, 400, { error: 'Please provide at least one valid 3-letter destination airport or metro code (e.g. LHR, EUR).', code: 'INVALID_DESTINATION' });
    }

    // Days 61-365 without Pro key: Hybrid Award Chart + Live Airline/Web Search mode
    if (!apiKey && startDate > freeMaxDate) {
      var chartMatrix = await seatsClient.getLiveTransferMatrix();
      var chartRes = awardChartEngine.generateChartResults(Object.assign({}, body, {
        origins: expandedOrigCheck,
        destinations: expandedDestCheck,
        min_seats: seats,
        sort: sortField
      }), chartMatrix.byAirline);

      return sendJson(res, 200, {
        flights: chartRes.flights,
        total: chartRes.total,
        offset: 0,
        has_more: false,
        next_offset: null,
        dailyPrices: {},
        resultMode: 'chart_365',
        distanceMiles: chartRes.distanceMiles,
        freeLiveMaxDate: freeMaxDate,
        externalSearchLinks: chartRes.externalSearchLinks,
        operating_carriers: {},
        search_url: 'https://seats.aero',
        warnings: '',
        meta: {
          expandedOrigins: expandedOrigCheck,
          expandedDestinations: expandedDestCheck,
          cached: false,
          stats: seatsClient.getStats(),
          transferSource: chartMatrix.source
        }
      });
    }

    var isHybridSplit = !apiKey && startDate <= freeMaxDate && endDate > freeMaxDate;
    var liveEndDate = isHybridSplit ? freeMaxDate : endDate;

    var searchParams = Object.assign({}, body, {
      end_date: liveEndDate,
      min_seats: seats,
      sort: apiSort
    });

    var resultsArr = await Promise.all([
      seatsClient.searchFlights(searchParams, apiKey),
      seatsClient.getLiveTransferMatrix()
    ]);
    var searchRes = resultsArr[0];
    var matrixData = resultsArr[1];

    var enriched = searchRes.flights.map(function (f) {
      return transferEngine.enrichFlight(f, matrixData.byAirline, body.wallet, seats);
    });

    if (body.bookable_only) {
      enriched = enriched.filter(function (f) {
        return f.walletSummary && f.walletSummary.isBookable;
      });
    }

    enriched = sortEnrichedFlights(enriched, sortField, body.sort_direction || 'asc');
    var dailyPrices = transferEngine.buildDailyPriceSummary(enriched);
    var webLinks = programsData.buildFreeWebSearchLinks(
      expandedOrigCheck[0],
      expandedDestCheck[0],
      startDate,
      endDate,
      body.cabin,
      seats
    );

    var responsePayload = {
      flights: enriched,
      total: searchRes.total,
      offset: searchRes.offset,
      has_more: searchRes.has_more,
      next_offset: searchRes.next_offset,
      dailyPrices: dailyPrices,
      resultMode: isHybridSplit ? 'hybrid_split' : 'live',
      freeLiveMaxDate: freeMaxDate,
      externalSearchLinks: webLinks,
      operating_carriers: searchRes.operating_carriers,
      search_url: searchRes.search_url,
      warnings: searchRes.warnings,
      meta: {
        expandedOrigins: searchRes.expandedOrigins,
        expandedDestinations: searchRes.expandedDestinations,
        cached: Boolean(searchRes.cached),
        stats: seatsClient.getStats(),
        transferSource: matrixData.source
      }
    };

    if (isHybridSplit) {
      var splitChartRes = awardChartEngine.generateChartResults(Object.assign({}, body, {
        origins: expandedOrigCheck,
        destinations: expandedDestCheck,
        start_date: seatsClient.getUtcDateString(61),
        min_seats: seats,
        sort: sortField
      }), matrixData.byAirline);
      responsePayload.liveRangeEnd = freeMaxDate;
      responsePayload.chartResults = splitChartRes.flights;
      responsePayload.distanceMiles = splitChartRes.distanceMiles;
    }

    return sendJson(res, 200, responsePayload);
  }

  if (method === 'POST' && pathname === '/api/calendar') {
    var calBody = await readJsonBody(req);
    var calSeats = Math.min(Math.max(Number(calBody.min_seats) || 1, 1), 9);
    var calToday = seatsClient.getUtcDateString(0);
    var calFreeMax = seatsClient.getUtcDateString(60);
    var calMax365 = seatsClient.getMax365Date();
    var calStart = String(calBody.start_date || calToday).slice(0, 10);
    var calEnd = String(calBody.end_date || calStart).slice(0, 10);

    if (calEnd > calMax365) {
      return sendJson(res, 400, {
        error: 'Calendar is supported up to 365 days in advance (' + calMax365 + ').',
        code: 'DATE_OUT_OF_365_WINDOW'
      });
    }

    var matrixCal = await seatsClient.getLiveTransferMatrix();

    if (!apiKey && calStart > calFreeMax) {
      var calOrig = seatsClient.expandAirportCodes(calBody.origins || []);
      var calDest = seatsClient.expandAirportCodes(calBody.destinations || []);
      var calChart = awardChartEngine.generateChartResults(Object.assign({}, calBody, {
        origins: calOrig,
        destinations: calDest,
        min_seats: calSeats
      }), matrixCal.byAirline);

      var chartSummary = {};
      for (var ci = 0; ci < calChart.flights.length; ci++) {
        var cf = calChart.flights[ci];
        if (!chartSummary[cf.cabin] || cf.bestPerSeatEffectivePoints < chartSummary[cf.cabin].effectivePoints) {
          chartSummary[cf.cabin] = {
            miles_price: cf.miles_price,
            effectivePoints: cf.bestPerSeatEffectivePoints,
            programShortName: cf.programMeta ? cf.programMeta.shortName : cf.mileage_program,
            bookingUrl: cf.bookingUrl
          };
        }
      }

      return sendJson(res, 200, {
        startDate: calStart,
        endDate: calEnd,
        days: {},
        totalFlightsScanned: 0,
        hasMoreAvailable: false,
        resultMode: 'chart_365',
        freeLiveMaxDate: calFreeMax,
        message: 'Day-by-day live seat calendars cover the next 60 days (' + calToday + ' to ' + calFreeMax + '). Below are published saver award chart floors for Days 61–365 plus direct live airline search links.',
        chartSummary: chartSummary,
        externalSearchLinks: calChart.externalSearchLinks,
        stats: seatsClient.getStats()
      });
    }

    var calSplit = !apiKey && calStart <= calFreeMax && calEnd > calFreeMax;
    var effectiveCalEnd = calSplit ? calFreeMax : calEnd;

    var allFlights = [];
    var pageOffset = 0;
    var maxPages = 3;
    var hasMore = true;
    var pageCount = 0;

    while (hasMore && pageCount < maxPages) {
      var pageRes = await seatsClient.searchFlights(Object.assign({}, calBody, {
        end_date: effectiveCalEnd,
        min_seats: calSeats,
        max_results: 50,
        offset: pageOffset,
        sort: 'mileage_cost'
      }), apiKey);

      allFlights = allFlights.concat(pageRes.flights || []);
      hasMore = Boolean(pageRes.has_more && pageRes.next_offset !== null);
      pageOffset = pageRes.next_offset || 0;
      pageCount += 1;
    }

    var enrichedCal = allFlights.map(function (f) {
      return transferEngine.enrichFlight(f, matrixCal.byAirline, calBody.wallet, calSeats);
    });

    if (calBody.bookable_only) {
      enrichedCal = enrichedCal.filter(function (f) {
        return f.walletSummary && f.walletSummary.isBookable;
      });
    }

    var days = transferEngine.buildDailyPriceSummary(enrichedCal);
    return sendJson(res, 200, {
      startDate: calStart,
      endDate: effectiveCalEnd,
      days: days,
      totalFlightsScanned: enrichedCal.length,
      hasMoreAvailable: hasMore,
      resultMode: calSplit ? 'hybrid_split' : 'live',
      liveRangeEnd: calSplit ? calFreeMax : undefined,
      freeLiveMaxDate: calFreeMax,
      stats: seatsClient.getStats()
    });
  }

  if (method === 'POST' && pathname === '/api/explore') {
    var expBody = await readJsonBody(req);
    var expSeats = Math.min(Math.max(Number(expBody.min_seats) || 1, 1), 9);
    var destTargets = expBody.destinations && expBody.destinations.length
      ? expBody.destinations
      : (expBody.regionCode ? [expBody.regionCode] : ['EUR']);

    var expToday = seatsClient.getUtcDateString(0);
    var expFreeMax = seatsClient.getUtcDateString(60);
    var expMax365 = seatsClient.getMax365Date();
    var expStart = String(expBody.start_date || expToday).slice(0, 10);
    var expEnd = String(expBody.end_date || expStart).slice(0, 10);

    if (expEnd > expMax365) {
      return sendJson(res, 400, {
        error: 'Explore is supported up to 365 days in advance (' + expMax365 + ').',
        code: 'DATE_OUT_OF_365_WINDOW'
      });
    }

    var expandedExpDests = seatsClient.expandAirportCodes(destTargets);
    var expandedExpOrigins = seatsClient.expandAirportCodes(expBody.origins || []);
    var expMatrix = await seatsClient.getLiveTransferMatrix();

    if (!apiKey && expStart > expFreeMax) {
      var expChart = awardChartEngine.generateRegionExploreChart(
        Object.assign({}, expBody, { min_seats: expSeats }),
        expandedExpDests,
        expMatrix.byAirline
      );
      return sendJson(res, 200, {
        destinations: expChart.destinations,
        flights: expChart.flights,
        totalScanned: expChart.totalScanned,
        resultMode: 'chart_365',
        freeLiveMaxDate: expFreeMax,
        expandedOrigins: expandedExpOrigins,
        expandedDestinations: expandedExpDests,
        stats: seatsClient.getStats()
      });
    }

    var expSplit = !apiKey && expStart <= expFreeMax && expEnd > expFreeMax;
    var effectiveExpEnd = expSplit ? expFreeMax : expEnd;

    var combinedFlights = [];
    if (expandedExpDests.length > 1) {
      // Fan out per destination hub (up to 12 hubs) so one ultra-cheap hub does not crowd out all other cities
      var hubs = expandedExpDests.slice(0, 12);
      var chunkSize = 6;
      for (var c = 0; c < hubs.length; c += chunkSize) {
        var batch = hubs.slice(c, c + chunkSize);
        var batchResults = await Promise.all(batch.map(function (hubCode) {
          return seatsClient.searchFlights(Object.assign({}, expBody, {
            origins: expandedExpOrigins,
            destinations: [hubCode],
            end_date: effectiveExpEnd,
            min_seats: expSeats,
            max_results: 20,
            offset: 0,
            sort: 'mileage_cost'
          }), apiKey).catch(function () { return { flights: [] }; });
        }));
        for (var br = 0; br < batchResults.length; br++) {
          if (batchResults[br] && Array.isArray(batchResults[br].flights)) {
            combinedFlights = combinedFlights.concat(batchResults[br].flights);
          }
        }
      }
    } else {
      var singlePage = await seatsClient.searchFlights(Object.assign({}, expBody, {
        destinations: destTargets,
        end_date: effectiveExpEnd,
        min_seats: expSeats,
        max_results: 50,
        offset: 0,
        sort: 'mileage_cost'
      }), apiKey);
      combinedFlights = singlePage.flights ? singlePage.flights.slice() : [];
    }

    var enrichedExp = combinedFlights.map(function (f) {
      return transferEngine.enrichFlight(f, expMatrix.byAirline, expBody.wallet, expSeats);
    });

    if (expBody.bookable_only) {
      enrichedExp = enrichedExp.filter(function (f) {
        return f.walletSummary && f.walletSummary.isBookable;
      });
    }

    // Group deals by destination airport
    var destGroups = {};
    for (var i = 0; i < enrichedExp.length; i++) {
      var fl = enrichedExp[i];
      var code = fl.destination;
      if (!destGroups[code]) {
        var apMeta = AIRPORT_LOOKUP[code] || { iata: code, city: code, name: code + ' Airport', country: '' };
        destGroups[code] = {
          destination: code,
          city: apMeta.city,
          airportName: apMeta.name,
          country: apMeta.country,
          flightCount: 0,
          nonstopCount: 0,
          lowestMiles: fl.miles_price,
          lowestEffectivePoints: fl.bestPerSeatEffectivePoints,
          bestCabin: fl.cabin,
          bestDate: String(fl.departs_at || '').slice(0, 10),
          bestProgram: fl.programMeta ? fl.programMeta.shortName : fl.mileage_program,
          cabins: {},
          transferCardIds: {}
        };
      }

      var grp = destGroups[code];
      grp.flightCount += 1;
      if (fl.stops === 0) grp.nonstopCount += 1;

      if (fl.miles_price < grp.lowestMiles) {
        grp.lowestMiles = fl.miles_price;
      }
      if (fl.bestPerSeatEffectivePoints < grp.lowestEffectivePoints) {
        grp.lowestEffectivePoints = fl.bestPerSeatEffectivePoints;
        grp.bestCabin = fl.cabin;
        grp.bestDate = String(fl.departs_at || '').slice(0, 10);
        grp.bestProgram = fl.programMeta ? fl.programMeta.shortName : fl.mileage_program;
      }

      var cabKey = fl.cabin || 'economy';
      if (!grp.cabins[cabKey] || fl.miles_price < grp.cabins[cabKey].miles_price) {
        grp.cabins[cabKey] = {
          miles_price: fl.miles_price,
          effectivePoints: fl.bestPerSeatEffectivePoints,
          taxes: fl.taxes,
          program: fl.mileage_program,
          programShortName: fl.programMeta ? fl.programMeta.shortName : fl.mileage_program,
          stops: fl.stops,
          date: String(fl.departs_at || '').slice(0, 10),
          flight_ref: fl.flight_ref,
          bestBonus: fl.bestBonus
        };
      }

      for (var t = 0; t < fl.transferPaths.length; t++) {
        var tp = fl.transferPaths[t];
        if (tp.region === 'US') {
          grp.transferCardIds[tp.cardId] = {
            cardId: tp.cardId,
            cardShortName: tp.cardShortName,
            cardColor: tp.cardColor
          };
        }
      }
    }

    var destinationsList = Object.keys(destGroups).map(function (k) {
      var item = destGroups[k];
      item.transferCards = Object.keys(item.transferCardIds).map(function (cid) {
        return item.transferCardIds[cid];
      });
      delete item.transferCardIds;
      return item;
    });

    destinationsList.sort(function (a, b) {
      return a.lowestEffectivePoints - b.lowestEffectivePoints;
    });

    return sendJson(res, 200, {
      destinations: destinationsList,
      flights: sortEnrichedFlights(enrichedExp, 'effective_points', 'asc').slice(0, 60),
      totalScanned: enrichedExp.length,
      resultMode: expSplit ? 'hybrid_split' : 'live',
      liveRangeEnd: expSplit ? expFreeMax : undefined,
      freeLiveMaxDate: expFreeMax,
      expandedOrigins: expandedExpOrigins,
      expandedDestinations: expandedExpDests,
      stats: seatsClient.getStats()
    });
  }

  if (method === 'GET' && pathname.indexOf('/api/flight/') === 0) {
    var flightRef = decodeURIComponent(pathname.slice('/api/flight/'.length));
    var detailSeats = parsedUrl.query && parsedUrl.query.seats ? Number(parsedUrl.query.seats) : 1;

    if (flightRef.indexOf('chart:') === 0) {
      var chartDetailMatrix = await seatsClient.getLiveTransferMatrix();
      var chartDetail = awardChartEngine.getChartDetailByRef(flightRef, detailSeats, chartDetailMatrix.byAirline);
      if (!chartDetail) {
        return sendJson(res, 404, { error: 'Award chart strategy not found', code: 'NOT_FOUND' });
      }
      return sendJson(res, 200, chartDetail);
    }

    var detailPair = await Promise.all([
      seatsClient.getFlightDetails(flightRef, detailSeats),
      seatsClient.getLiveTransferMatrix()
    ]);

    var rawDetail = detailPair[0];
    var detailMatrix = detailPair[1];
    var enrichedDetailFlight = rawDetail.flight
      ? transferEngine.enrichFlight(rawDetail.flight, detailMatrix.byAirline, null, detailSeats)
      : null;

    return sendJson(res, 200, {
      flight: enrichedDetailFlight,
      segments: rawDetail.segments || [],
      url: rawDetail.url || (enrichedDetailFlight ? enrichedDetailFlight.seatsAeroUrl : 'https://seats.aero'),
      warning: rawDetail.warning || 'Cached availability can change. Verify with the mileage program before transferring points.'
    });
  }

  return sendJson(res, 404, { error: 'API endpoint not found', code: 'NOT_FOUND' });
}

/**
 * Serves static files from public/ with path traversal guard.
 */
function handleStaticRequest(req, res, pathname) {
  var relPath = pathname === '/' ? '/index.html' : pathname;
  var safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  var fullPath = path.resolve(PUBLIC_DIR, '.' + safePath);

  if (fullPath.indexOf(PUBLIC_DIR) !== 0) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Forbidden');
  }

  fs.stat(fullPath, function (err, stat) {
    if (err || !stat.isFile()) {
      // SPA fallback to index.html for unknown non-asset paths
      var extGuess = path.extname(fullPath);
      if (!extGuess) {
        var indexFile = path.join(PUBLIC_DIR, 'index.html');
        return fs.readFile(indexFile, function (idxErr, idxData) {
          if (idxErr) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            return res.end('Not found');
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end(idxData);
        });
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }

    var ext = path.extname(fullPath).toLowerCase();
    var mime = MIME_TYPES[ext] || 'application/octet-stream';
    fs.readFile(fullPath, function (readErr, data) {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        return res.end('Error reading file');
      }
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': data.length
      });
      res.end(data);
    });
  });
}

function createServer() {
  return http.createServer(function (req, res) {
    var parsed = url.parse(req.url, true);
    var pathname = parsed.pathname || '/';

    if (pathname.indexOf('/api/') === 0) {
      handleApiRequest(req, res, parsed).catch(function (err) {
        sendError(res, err);
      });
      return;
    }

    handleStaticRequest(req, res, pathname);
  });
}

if (require.main === module) {
  var port = Number(process.env.PORT) || 3000;
  var server = createServer();
  server.listen(port, function () {
    console.log('PointPilot server listening on http://localhost:' + port);
  });
}

module.exports = {
  createServer: createServer
};
