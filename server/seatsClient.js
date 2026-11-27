'use strict';

var https = require('https');
var programsData = require('./programsData');

var MCP_URL = 'https://seats.aero/mcp';
var PARTNER_API_HOST = 'seats.aero';
var REQUEST_TIMEOUT_MS = 20000;

/**
 * Simple in-memory TTL cache with max entries eviction.
 */
function TTLCache(maxEntries) {
  this.maxEntries = maxEntries || 400;
  this.store = new Map();
}

TTLCache.prototype.get = function (key) {
  var entry = this.store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    this.store.delete(key);
    return null;
  }
  return entry.value;
};

TTLCache.prototype.set = function (key, value, ttlMs) {
  if (this.store.size >= this.maxEntries) {
    var oldestKey = this.store.keys().next().value;
    if (oldestKey !== undefined) {
      this.store.delete(oldestKey);
    }
  }
  this.store.set(key, {
    value: value,
    expiresAt: Date.now() + ttlMs
  });
};

var cache = new TTLCache(500);
var rpcIdCounter = 1;

var stats = {
  requestsMade: 0,
  cacheHits: 0,
  dailyLimit: 1000,
  lastResetDate: getUtcDateString(0)
};

function resetStatsIfNewDay() {
  var today = getUtcDateString(0);
  if (stats.lastResetDate !== today) {
    stats.requestsMade = 0;
    stats.cacheHits = 0;
    stats.lastResetDate = today;
  }
}

function getUtcDateString(offsetDays) {
  var now = new Date();
  var utcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + (offsetDays || 0));
  var d = new Date(utcMs);
  var yyyy = d.getUTCFullYear();
  var mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  var dd = String(d.getUTCDate()).padStart(2, '0');
  return yyyy + '-' + mm + '-' + dd;
}

function getStats() {
  resetStatsIfNewDay();
  return {
    requestsMade: stats.requestsMade,
    cacheHits: stats.cacheHits,
    dailyLimit: stats.dailyLimit,
    lastResetDate: stats.lastResetDate
  };
}

function createApiError(message, code, statusCode, details) {
  var err = new Error(message);
  err.code = code || 'SEATS_API_ERROR';
  err.statusCode = statusCode || 502;
  if (details) err.details = details;
  return err;
}

/**
 * Low-level HTTPS JSON-RPC caller for https://seats.aero/mcp
 */
function callMcpTool(toolName, args) {
  return new Promise(function (resolve, reject) {
    resetStatsIfNewDay();
    var payload = JSON.stringify({
      jsonrpc: '2.0',
      id: rpcIdCounter++,
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args || {}
      }
    });

    var req = https.request(MCP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Content-Length': Buffer.byteLength(payload, 'utf8'),
        'User-Agent': 'PointPilot/1.0 (Node.js)'
      },
      timeout: REQUEST_TIMEOUT_MS
    }, function (res) {
      var raw = '';
      res.on('data', function (chunk) {
        raw += chunk;
      });
      res.on('end', function () {
        stats.requestsMade += 1;
        if (res.statusCode < 200 || res.statusCode >= 300) {
          return reject(createApiError(
            'Seats.aero MCP returned HTTP ' + res.statusCode,
            'HTTP_' + res.statusCode,
            res.statusCode === 429 ? 429 : 502,
            { body: raw.slice(0, 400) }
          ));
        }
        var parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (e) {
          return reject(createApiError('Invalid JSON from Seats.aero MCP', 'INVALID_JSON', 502));
        }
        if (parsed.error) {
          return reject(createApiError(
            parsed.error.message || 'MCP error',
            'MCP_RPC_ERROR',
            400,
            parsed.error
          ));
        }
        var result = parsed.result || {};
        if (result.isError) {
          var errText = 'Seats.aero tool error';
          if (result.content && result.content[0] && result.content[0].text) {
            errText = result.content[0].text;
          }
          return reject(createApiError(errText, 'MCP_TOOL_ERROR', 400));
        }
        if (result.structuredContent) {
          return resolve(result.structuredContent);
        }
        if (result.content && result.content[0] && result.content[0].text) {
          try {
            return resolve(JSON.parse(result.content[0].text));
          } catch (e2) {
            return resolve({ rawText: result.content[0].text });
          }
        }
        return resolve(result);
      });
    });

    req.on('timeout', function () {
      req.destroy(createApiError('Seats.aero MCP request timed out', 'TIMEOUT', 504));
    });
    req.on('error', function (err) {
      if (err && err.code) {
        return reject(err);
      }
      return reject(createApiError('Failed to connect to Seats.aero MCP: ' + (err ? err.message : 'unknown'), 'NETWORK_ERROR', 502));
    });

    req.write(payload);
    req.end();
  });
}

/**
 * Optional Pro Partner API GET request (for searches beyond 60 days when user provides a Pro key).
 */
function callPartnerApi(pathname, queryObj, apiKey) {
  return new Promise(function (resolve, reject) {
    resetStatsIfNewDay();
    var parts = [];
    var keys = Object.keys(queryObj || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var val = queryObj[k];
      if (val !== undefined && val !== null && val !== '') {
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(val)));
      }
    }
    var fullPath = pathname + (parts.length ? '?' + parts.join('&') : '');

    var req = https.request({
      hostname: PARTNER_API_HOST,
      path: fullPath,
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Partner-Authorization': apiKey,
        'User-Agent': 'PointPilot/1.0 (Node.js)'
      },
      timeout: REQUEST_TIMEOUT_MS
    }, function (res) {
      var raw = '';
      res.on('data', function (chunk) {
        raw += chunk;
      });
      res.on('end', function () {
        stats.requestsMade += 1;
        if (res.statusCode === 401 || res.statusCode === 403) {
          return reject(createApiError('Invalid or unauthorized Seats.aero Partner API key.', 'INVALID_API_KEY', 401));
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          return reject(createApiError('Seats.aero Partner API HTTP ' + res.statusCode, 'PARTNER_HTTP_' + res.statusCode, 502, { body: raw.slice(0, 400) }));
        }
        try {
          resolve(JSON.parse(raw));
        } catch (e) {
          reject(createApiError('Invalid JSON from Seats.aero Partner API', 'INVALID_JSON', 502));
        }
      });
    });

    req.on('timeout', function () {
      req.destroy(createApiError('Seats.aero Partner API timed out', 'TIMEOUT', 504));
    });
    req.on('error', function (err) {
      reject(createApiError('Partner API network error: ' + err.message, 'NETWORK_ERROR', 502));
    });
    req.end();
  });
}

/**
 * Expands airport codes or meta-codes (e.g. NYC, LON, EUR) into unique 3-letter IATA codes.
 */
function expandAirportCodes(codes) {
  var metaMap = programsData.getMetaCodeMap();
  var out = [];
  var seen = {};
  var list = Array.isArray(codes) ? codes : [codes];
  for (var i = 0; i < list.length; i++) {
    var raw = String(list[i] || '').trim().toUpperCase();
    if (!raw) continue;
    if (metaMap[raw]) {
      var expanded = metaMap[raw].airports;
      for (var j = 0; j < expanded.length; j++) {
        if (!seen[expanded[j]]) {
          seen[expanded[j]] = true;
          out.push(expanded[j]);
        }
      }
    } else if (/^[A-Z]{3}$/.test(raw)) {
      if (!seen[raw]) {
        seen[raw] = true;
        out.push(raw);
      }
    }
  }
  return out.slice(0, 100);
}

function getMax365Date() {
  return getUtcDateString(365);
}

/**
 * Get current capabilities + date window constraints.
 */
async function getCapabilities(apiKey) {
  var hasProKey = Boolean(apiKey && String(apiKey).trim());
  var cacheKey = 'capabilities:' + (hasProKey ? 'pro' : 'free');
  var cached = cache.get(cacheKey);
  if (cached) {
    stats.cacheHits += 1;
    return Object.assign({}, cached, { stats: getStats() });
  }

  var caps;
  try {
    caps = await callMcpTool('get_capabilities', {});
  } catch (err) {
    caps = {
      cached_search: true,
      live_search: false,
      daily_requests_per_ip: 1000,
      max_advance_days: 60,
      max_date_range_days: 60,
      max_results: 50,
      scope: 'seats.reference.read seats.awards.read'
    };
  }

  var freeLiveMaxDate = getUtcDateString(caps.max_advance_days || 60);
  var freePlannerMaxDate = getUtcDateString(365);
  var result = Object.assign({}, caps, {
    mode: hasProKey ? 'pro' : 'free',
    hasProKey: hasProKey,
    hybridMode: !hasProKey,
    todayUtc: getUtcDateString(0),
    freeMaxDate: freeLiveMaxDate,
    freeLiveMaxDate: freeLiveMaxDate,
    freePlannerMaxDate: freePlannerMaxDate,
    effectiveMaxDate: freePlannerMaxDate,
    maxAdvanceDays: 365
  });

  cache.set(cacheKey, result, 30 * 60 * 1000);
  return Object.assign({}, result, { stats: getStats() });
}

/**
 * Search airports & meta-codes using local instant list + live MCP search_airports.
 */
async function searchAirports(query, limit) {
  var q = String(query || '').trim();
  var maxLimit = Math.min(Math.max(Number(limit) || 15, 1), 50);

  if (!q) {
    return {
      meta_codes: programsData.META_CODES.slice(0, 10),
      airports: programsData.POPULAR_AIRPORTS.slice(0, maxLimit)
    };
  }

  var qLower = q.toLowerCase();
  var cacheKey = 'airports:' + qLower + ':' + maxLimit;
  var cached = cache.get(cacheKey);
  if (cached) {
    stats.cacheHits += 1;
    return cached;
  }

  // Local fast matches
  var localMeta = [];
  for (var i = 0; i < programsData.META_CODES.length; i++) {
    var mc = programsData.META_CODES[i];
    if (mc.code.toLowerCase().indexOf(qLower) !== -1 || mc.label.toLowerCase().indexOf(qLower) !== -1) {
      localMeta.push(mc);
    }
  }

  var localAirports = [];
  var seenIata = {};
  for (var j = 0; j < programsData.POPULAR_AIRPORTS.length; j++) {
    var ap = programsData.POPULAR_AIRPORTS[j];
    if (
      ap.iata.toLowerCase().indexOf(qLower) !== -1 ||
      ap.name.toLowerCase().indexOf(qLower) !== -1 ||
      ap.city.toLowerCase().indexOf(qLower) !== -1 ||
      ap.country.toLowerCase().indexOf(qLower) !== -1
    ) {
      localAirports.push(ap);
      seenIata[ap.iata] = true;
    }
  }

  // Live MCP search_airports
  var liveMeta = [];
  var liveAirports = [];
  try {
    var res = await callMcpTool('search_airports', { query: q, limit: maxLimit, order_by: 'relevance' });
    if (res && Array.isArray(res.meta_codes)) {
      liveMeta = res.meta_codes;
    }
    if (res && Array.isArray(res.airports)) {
      liveAirports = res.airports;
    }
  } catch (err) {
    // Graceful fallback to local matches
  }

  var mergedMeta = [];
  var seenMeta = {};
  var allMeta = liveMeta.concat(localMeta);
  for (var m = 0; m < allMeta.length; m++) {
    if (!seenMeta[allMeta[m].code]) {
      seenMeta[allMeta[m].code] = true;
      mergedMeta.push(allMeta[m]);
    }
  }

  var mergedAirports = [];
  var finalSeen = {};
  var combined = localAirports.concat(liveAirports);
  // Put exact IATA match first
  combined.sort(function (a, b) {
    var aExact = a.iata.toLowerCase() === qLower ? 0 : 1;
    var bExact = b.iata.toLowerCase() === qLower ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    var aStarts = a.iata.toLowerCase().indexOf(qLower) === 0 ? 0 : 1;
    var bStarts = b.iata.toLowerCase().indexOf(qLower) === 0 ? 0 : 1;
    return aStarts - bStarts;
  });

  for (var k = 0; k < combined.length; k++) {
    var item = combined[k];
    if (item && item.iata && !finalSeen[item.iata]) {
      finalSeen[item.iata] = true;
      mergedAirports.push(item);
      if (mergedAirports.length >= maxLimit) break;
    }
  }

  var payload = {
    meta_codes: mergedMeta.slice(0, 8),
    airports: mergedAirports
  };
  cache.set(cacheKey, payload, 60 * 60 * 1000);
  return payload;
}

/**
 * Fetches live credit card transfer partners & active transfer bonuses from Seats.aero MCP.
 */
async function getLiveTransferMatrix() {
  var cacheKey = 'transfer_matrix_v1';
  var cached = cache.get(cacheKey);
  if (cached) {
    stats.cacheHits += 1;
    return cached;
  }

  var cardIds = Object.keys(programsData.CARD_PROGRAMS);
  var byCard = {};
  var byAirline = {};
  var activeBonuses = [];
  var nowMs = Date.now();
  var liveFetchSucceeded = false;

  var settled = await Promise.all(cardIds.map(function (cardId) {
    return callMcpTool('list_transfer_program_mileage_programs', { transfer_program: cardId })
      .then(function (data) {
        return { ok: true, cardId: cardId, data: data };
      })
      .catch(function (err) {
        return { ok: false, cardId: cardId, err: err };
      });
  }));

  for (var i = 0; i < settled.length; i++) {
    var item = settled[i];
    var cardId = item.cardId;
    var cardMeta = programsData.CARD_PROGRAMS[cardId];
    var partnersList = [];

    if (item.ok && item.data && Array.isArray(item.data.mileage_programs)) {
      liveFetchSucceeded = true;
      partnersList = item.data.mileage_programs;
    } else if (programsData.FALLBACK_TRANSFER_MATRIX[cardId]) {
      partnersList = programsData.FALLBACK_TRANSFER_MATRIX[cardId];
    }

    byCard[cardId] = partnersList;

    for (var j = 0; j < partnersList.length; j++) {
      var p = partnersList[j];
      var airlineId = p.mileage_program;
      if (!byAirline[airlineId]) {
        byAirline[airlineId] = [];
      }

      var validBonuses = [];
      if (Array.isArray(p.bonuses)) {
        for (var b = 0; b < p.bonuses.length; b++) {
          var bonus = p.bonuses[b];
          var startOk = !bonus.start_date || Date.parse(bonus.start_date) <= nowMs;
          var endOk = !bonus.end_date || Date.parse(bonus.end_date) >= nowMs;
          if (startOk && endOk) {
            var cleanRatio = Number((Number(bonus.ratio) || 0).toFixed(4));
            var cleanBonus = Object.assign({}, bonus, { ratio: cleanRatio });
            validBonuses.push(cleanBonus);
            activeBonuses.push({
              id: bonus.id,
              cardId: cardId,
              cardName: cardMeta ? cardMeta.name : cardId,
              cardShortName: cardMeta ? cardMeta.shortName : cardId,
              cardColor: cardMeta ? cardMeta.color : '#334155',
              airlineId: airlineId,
              airlineName: p.friendly_name || (programsData.AIRLINE_PROGRAMS[airlineId] ? programsData.AIRLINE_PROGRAMS[airlineId].name : airlineId),
              baseRatio: Number((Number(p.base_ratio) || 1).toFixed(4)),
              bonusRatio: cleanRatio,
              bonusPercent: bonus.bonus_percent,
              text: bonus.text,
              startDate: bonus.start_date,
              endDate: bonus.end_date,
              targeted: Boolean(bonus.targeted)
            });
          }
        }
      }

      byAirline[airlineId].push({
        program: cardId,
        friendly_name: cardMeta ? cardMeta.name : cardId,
        short_name: cardMeta ? cardMeta.shortName : cardId,
        color: cardMeta ? cardMeta.color : '#334155',
        region: cardMeta ? cardMeta.region : 'US',
        base_ratio: p.base_ratio,
        bonuses: validBonuses
      });
    }
  }

  activeBonuses.sort(function (a, b) {
    if (b.bonusPercent !== a.bonusPercent) return b.bonusPercent - a.bonusPercent;
    return String(a.endDate).localeCompare(String(b.endDate));
  });

  var matrix = {
    byCard: byCard,
    byAirline: byAirline,
    activeBonuses: activeBonuses,
    source: liveFetchSucceeded ? 'seats.aero-live' : 'fallback',
    fetchedAt: new Date().toISOString()
  };

  cache.set(cacheKey, matrix, 30 * 60 * 1000);
  return matrix;
}

/**
 * Normalizes Partner API v1 availability object into MCP get_flights item shape.
 */
function normalizePartnerFlight(av, cabin) {
  var c = cabin || 'economy';
  var cap = c.charAt(0).toUpperCase() + c.slice(1);
  if (c === 'premium') cap = 'Premium';
  var miles = av[cap + 'MileageCost'] || 0;
  var seats = av[cap + 'RemainingSeats'] || 0;
  var direct = Boolean(av[cap + 'Direct']);
  var taxes = av[cap + 'TotalTaxes'] ? ('$' + (Number(av[cap + 'TotalTaxes']) / 100).toFixed(2) + ' USD') : '$0.00 USD';
  var airlinesStr = av[cap + 'Airlines'] || '';
  var carriers = airlinesStr ? airlinesStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [];
  return {
    flight_ref: av.ID,
    origin: av.Route ? av.Route.OriginAirport : '',
    destination: av.Route ? av.Route.DestinationAirport : '',
    cabin: c,
    departs_at: (av.Date || '') + ' 00:00',
    arrives_at: (av.Date || '') + ' 00:00',
    stops: direct ? 0 : 1,
    flights: carriers.join(', ') || 'Award Flight',
    miles_price: Number(miles) || 0,
    mileage_program: av.Source || (av.Route ? av.Route.Source : ''),
    aircraft: [],
    operating_carriers: carriers,
    taxes: taxes,
    duration_minutes: 0,
    amenities: [],
    minutes_old: 60,
    remaining_seats: Number(seats) || 1
  };
}

/**
 * Searches real award flights via Seats.aero MCP (or Pro Partner API if dates exceed 60 days and apiKey is provided).
 */
async function searchFlights(params, apiKey) {
  var expandedOrigins = expandAirportCodes(params.origins || []);
  var expandedDestinations = expandAirportCodes(params.destinations || []);

  if (!expandedOrigins.length) {
    throw createApiError('Please provide at least one valid 3-letter origin airport or metro code (e.g. JFK, NYC).', 'INVALID_ORIGIN', 400);
  }
  if (!expandedDestinations.length) {
    throw createApiError('Please provide at least one valid 3-letter destination airport or metro code (e.g. LHR, EUR).', 'INVALID_DESTINATION', 400);
  }

  var todayUtc = getUtcDateString(0);
  var freeMaxDate = getUtcDateString(60);
  var startDate = String(params.start_date || todayUtc).slice(0, 10);
  var endDate = String(params.end_date || startDate).slice(0, 10);

  if (endDate < startDate) {
    throw createApiError('End date must be on or after start date.', 'INVALID_DATE_RANGE', 400);
  }

  var startMs = Date.parse(startDate + 'T00:00:00Z');
  var endMs = Date.parse(endDate + 'T00:00:00Z');
  var diffDays = Math.round((endMs - startMs) / 86400000);
  if (diffDays > 60) {
    throw createApiError('Date range cannot exceed 60 days per search.', 'DATE_RANGE_TOO_WIDE', 400, { maxRangeDays: 60 });
  }

  var hasProKey = Boolean(apiKey && String(apiKey).trim());
  var exceedsFreeWindow = endDate > freeMaxDate || startDate < todayUtc;

  if (exceedsFreeWindow && !hasProKey) {
    throw createApiError(
      'Free Seats.aero search supports departures from today (' + todayUtc + ') through ' + freeMaxDate + ' (60 days). Adjust your dates or add a Seats.aero Pro API key in Settings.',
      'DATE_OUT_OF_FREE_WINDOW',
      400,
      { todayUtc: todayUtc, maxAllowedDate: freeMaxDate }
    );
  }

  // Optional Partner API path for >60 days when user configured a Pro API key
  if (exceedsFreeWindow && hasProKey) {
    var partnerCabins = params.cabin ? [params.cabin] : ['economy', 'premium', 'business', 'first'];
    var partnerQuery = {
      origin_airport: expandedOrigins.join(','),
      destination_airport: expandedDestinations.join(','),
      start_date: startDate,
      end_date: endDate,
      take: params.max_results || 50,
      skip: params.offset || 0
    };
    if (params.cabin) partnerQuery.cabin = params.cabin;
    if (Array.isArray(params.programs) && params.programs.length) {
      partnerQuery.sources = params.programs.join(',');
    }
    var partnerRes = await callPartnerApi('/partnerapi/search', partnerQuery, apiKey.trim());
    var rows = Array.isArray(partnerRes.data) ? partnerRes.data : [];
    var normalizedFlights = [];
    for (var r = 0; r < rows.length; r++) {
      var av = rows[r];
      for (var cIdx = 0; cIdx < partnerCabins.length; cIdx++) {
        var cab = partnerCabins[cIdx];
        var cap = cab === 'premium' ? 'Premium' : (cab.charAt(0).toUpperCase() + cab.slice(1));
        if (av[cap + 'Available'] && av[cap + 'MileageCost'] > 0) {
          normalizedFlights.push(normalizePartnerFlight(av, cab));
        }
      }
    }
    return {
      flights: normalizedFlights,
      total: partnerRes.count || normalizedFlights.length,
      offset: Number(params.offset) || 0,
      has_more: Boolean(partnerRes.hasMore),
      next_offset: partnerRes.hasMore ? ((Number(params.offset) || 0) + rows.length) : null,
      operating_carriers: {},
      warnings: '',
      search_url: 'https://seats.aero/search',
      status: 'ok_partner_api',
      expandedOrigins: expandedOrigins,
      expandedDestinations: expandedDestinations
    };
  }

  // Standard Free Public Seats.aero MCP get_flights call
  var mcpArgs = {
    origins: expandedOrigins,
    destinations: expandedDestinations,
    start_date: startDate,
    end_date: endDate,
    max_results: Math.min(Math.max(Number(params.max_results) || 50, 1), 50),
    offset: Math.max(Number(params.offset) || 0, 0)
  };

  // CRITICAL: max_stops defaults to 0 on Seats.aero if omitted!
  if (params.max_stops !== undefined && params.max_stops !== null && params.max_stops !== '') {
    mcpArgs.max_stops = Number(params.max_stops);
  } else {
    mcpArgs.max_stops = 3;
  }

  if (params.cabin) mcpArgs.cabin = params.cabin;
  if (params.min_seats && Number(params.min_seats) > 1) mcpArgs.min_seats = Number(params.min_seats);
  if (Array.isArray(params.programs) && params.programs.length) mcpArgs.programs = params.programs;
  if (Array.isArray(params.transfer_partners) && params.transfer_partners.length) mcpArgs.transfer_partners = params.transfer_partners;
  if (Array.isArray(params.alliances) && params.alliances.length) mcpArgs.alliances = params.alliances;
  if (Array.isArray(params.operating_carriers) && params.operating_carriers.length) mcpArgs.operating_carriers = params.operating_carriers;
  if (params.max_points && Number(params.max_points) > 0) mcpArgs.max_points = Number(params.max_points);
  if (params.max_fees && Number(params.max_fees) > 0) mcpArgs.max_fees = Number(params.max_fees);

  var allowedSorts = ['mileage_cost', 'departure_time', 'duration_minutes', 'taxes', 'stops'];
  if (params.sort && allowedSorts.indexOf(params.sort) !== -1) {
    mcpArgs.sort = params.sort;
  } else {
    mcpArgs.sort = 'mileage_cost';
  }
  if (params.sort_direction === 'desc' || params.sort_direction === 'asc') {
    mcpArgs.sort_direction = params.sort_direction;
  }

  var cacheKey = 'flights:' + JSON.stringify(mcpArgs);
  var cached = cache.get(cacheKey);
  if (cached) {
    stats.cacheHits += 1;
    return Object.assign({}, cached, {
      expandedOrigins: expandedOrigins,
      expandedDestinations: expandedDestinations,
      cached: true
    });
  }

  var data = await callMcpTool('get_flights', mcpArgs);
  var response = {
    flights: Array.isArray(data.flights) ? data.flights : [],
    operating_carriers: data.operating_carriers || {},
    warnings: data.warnings || '',
    status: data.status || 'ok',
    truncated_by: data.truncated_by || 0,
    search_url: data.search_url || 'https://seats.aero',
    total: typeof data.total === 'number' ? data.total : 0,
    offset: typeof data.offset === 'number' ? data.offset : 0,
    has_more: Boolean(data.has_more),
    next_offset: data.next_offset !== undefined ? data.next_offset : null
  };

  cache.set(cacheKey, response, 5 * 60 * 1000);
  return Object.assign({}, response, {
    expandedOrigins: expandedOrigins,
    expandedDestinations: expandedDestinations,
    cached: false
  });
}

/**
 * Fetches granular segment itinerary and amenities for a single flight_ref.
 */
async function getFlightDetails(flightRef, seats) {
  var ref = String(flightRef || '').trim();
  if (!ref) {
    throw createApiError('flight_ref is required', 'MISSING_FLIGHT_REF', 400);
  }
  var seatCount = Math.min(Math.max(Number(seats) || 1, 1), 9);
  var cacheKey = 'detail:' + ref + ':' + seatCount;
  var cached = cache.get(cacheKey);
  if (cached) {
    stats.cacheHits += 1;
    return cached;
  }

  var data = await callMcpTool('get_flight_details', {
    flight_ref: ref,
    seats: seatCount
  });
  cache.set(cacheKey, data, 5 * 60 * 1000);
  return data;
}

module.exports = {
  TTLCache: TTLCache,
  getUtcDateString: getUtcDateString,
  getMax365Date: getMax365Date,
  getStats: getStats,
  expandAirportCodes: expandAirportCodes,
  getCapabilities: getCapabilities,
  searchAirports: searchAirports,
  getLiveTransferMatrix: getLiveTransferMatrix,
  searchFlights: searchFlights,
  getFlightDetails: getFlightDetails
};
