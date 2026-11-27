'use strict';

var programsData = require('./programsData');
var transferEngine = require('./transferEngine');

/**
 * Geographic coordinates & award-chart regions for global hub airports.
 * Regions: NA_US, NA_CA, CAR_MX, EU, ME, AF, ASIA_EAST, ASIA_SE, ASIA_SOUTH, OCE, SA
 */
var AIRPORT_GEO = {
  // US Hubs
  JFK: { lat: 40.6413, lon: -73.7781, region: 'NA_US' },
  EWR: { lat: 40.6895, lon: -74.1745, region: 'NA_US' },
  LGA: { lat: 40.7769, lon: -73.8740, region: 'NA_US' },
  BOS: { lat: 42.3656, lon: -71.0096, region: 'NA_US' },
  IAD: { lat: 38.9531, lon: -77.4565, region: 'NA_US' },
  DCA: { lat: 38.8512, lon: -77.0402, region: 'NA_US' },
  BWI: { lat: 39.1774, lon: -76.6684, region: 'NA_US' },
  PHL: { lat: 39.8729, lon: -75.2437, region: 'NA_US' },
  ATL: { lat: 33.6407, lon: -84.4277, region: 'NA_US' },
  CLT: { lat: 35.2144, lon: -80.9473, region: 'NA_US' },
  MIA: { lat: 25.7959, lon: -80.2870, region: 'NA_US' },
  FLL: { lat: 26.0742, lon: -80.1506, region: 'NA_US' },
  PBI: { lat: 26.6832, lon: -80.0956, region: 'NA_US' },
  ORD: { lat: 41.9742, lon: -87.9073, region: 'NA_US' },
  MDW: { lat: 41.7868, lon: -87.7522, region: 'NA_US' },
  DTW: { lat: 42.2162, lon: -83.3554, region: 'NA_US' },
  MSP: { lat: 44.8848, lon: -93.2223, region: 'NA_US' },
  DFW: { lat: 32.8998, lon: -97.0403, region: 'NA_US' },
  DAL: { lat: 32.8481, lon: -96.8512, region: 'NA_US' },
  IAH: { lat: 29.9902, lon: -95.3368, region: 'NA_US' },
  HOU: { lat: 29.6454, lon: -95.2789, region: 'NA_US' },
  AUS: { lat: 30.1975, lon: -97.6664, region: 'NA_US' },
  DEN: { lat: 39.8561, lon: -104.6737, region: 'NA_US' },
  PHX: { lat: 33.4352, lon: -112.0101, region: 'NA_US' },
  SEA: { lat: 47.4502, lon: -122.3088, region: 'NA_US' },
  SFO: { lat: 37.6213, lon: -122.3790, region: 'NA_US' },
  OAK: { lat: 37.7126, lon: -122.2197, region: 'NA_US' },
  SJC: { lat: 37.3639, lon: -121.9289, region: 'NA_US' },
  LAX: { lat: 33.9416, lon: -118.4085, region: 'NA_US' },
  BUR: { lat: 34.2007, lon: -118.3587, region: 'NA_US' },
  SNA: { lat: 33.6762, lon: -117.8675, region: 'NA_US' },
  ONT: { lat: 34.0560, lon: -117.6012, region: 'NA_US' },
  SAN: { lat: 32.7338, lon: -117.1933, region: 'NA_US' },
  HNL: { lat: 21.3187, lon: -157.9225, region: 'NA_HI' },
  OGG: { lat: 20.8986, lon: -156.4305, region: 'NA_HI' },

  // Canada
  YYZ: { lat: 43.6777, lon: -79.6248, region: 'NA_CA' },
  YVR: { lat: 49.1967, lon: -123.1815, region: 'NA_CA' },
  YUL: { lat: 45.4706, lon: -73.7408, region: 'NA_CA' },
  YYC: { lat: 51.1215, lon: -114.0076, region: 'NA_CA' },

  // Caribbean & Mexico
  MEX: { lat: 19.4363, lon: -99.0721, region: 'CAR_MX' },
  CUN: { lat: 21.0365, lon: -86.8771, region: 'CAR_MX' },
  SJD: { lat: 23.1518, lon: -109.7215, region: 'CAR_MX' },
  MBJ: { lat: 18.5037, lon: -77.9134, region: 'CAR_MX' },
  PUJ: { lat: 18.5674, lon: -68.3634, region: 'CAR_MX' },
  NAS: { lat: 25.0390, lon: -77.4662, region: 'CAR_MX' },
  AUA: { lat: 12.5014, lon: -70.0152, region: 'CAR_MX' },
  SJU: { lat: 18.4394, lon: -66.0018, region: 'CAR_MX' },
  GCM: { lat: 19.2928, lon: -81.3577, region: 'CAR_MX' },
  PLS: { lat: 21.7736, lon: -72.2659, region: 'CAR_MX' },
  SXM: { lat: 18.0410, lon: -63.1089, region: 'CAR_MX' },
  BGI: { lat: 13.0746, lon: -59.4925, region: 'CAR_MX' },

  // Europe
  LHR: { lat: 51.4700, lon: -0.4543, region: 'EU' },
  LGW: { lat: 51.1537, lon: -0.1821, region: 'EU' },
  LCY: { lat: 51.5048, lon: 0.0495, region: 'EU' },
  STN: { lat: 51.8860, lon: 0.2389, region: 'EU' },
  EDI: { lat: 55.9508, lon: -3.3615, region: 'EU' },
  MAN: { lat: 53.3588, lon: -2.2727, region: 'EU' },
  DUB: { lat: 53.4264, lon: -6.2499, region: 'EU' },
  CDG: { lat: 49.0097, lon: 2.5479, region: 'EU' },
  ORY: { lat: 48.7262, lon: 2.3652, region: 'EU' },
  NCE: { lat: 43.6584, lon: 7.2159, region: 'EU' },
  AMS: { lat: 52.3105, lon: 4.7683, region: 'EU' },
  FRA: { lat: 50.0379, lon: 8.5622, region: 'EU' },
  MUC: { lat: 48.3537, lon: 11.7750, region: 'EU' },
  BER: { lat: 52.3667, lon: 13.5033, region: 'EU' },
  ZRH: { lat: 47.4582, lon: 8.5555, region: 'EU' },
  GVA: { lat: 46.2370, lon: 6.1092, region: 'EU' },
  MAD: { lat: 40.4983, lon: -3.5676, region: 'EU' },
  BCN: { lat: 41.2974, lon: 2.0833, region: 'EU' },
  LIS: { lat: 38.7756, lon: -9.1354, region: 'EU' },
  FCO: { lat: 41.8003, lon: 12.2389, region: 'EU' },
  CIA: { lat: 41.7994, lon: 12.5949, region: 'EU' },
  MXP: { lat: 45.6301, lon: 8.7255, region: 'EU' },
  LIN: { lat: 45.4491, lon: 9.2783, region: 'EU' },
  VCE: { lat: 45.5053, lon: 12.3519, region: 'EU' },
  ATH: { lat: 37.9364, lon: 23.9445, region: 'EU' },
  VIE: { lat: 48.1103, lon: 16.5697, region: 'EU' },
  CPH: { lat: 55.6180, lon: 12.6508, region: 'EU' },
  ARN: { lat: 59.6498, lon: 17.9238, region: 'EU' },
  HEL: { lat: 60.3172, lon: 24.9633, region: 'EU' },
  BRU: { lat: 50.9010, lon: 4.4856, region: 'EU' },
  WAW: { lat: 52.1672, lon: 20.9679, region: 'EU' },
  IST: { lat: 41.2753, lon: 28.7519, region: 'EU' },

  // Middle East & Africa
  DXB: { lat: 25.2532, lon: 55.3657, region: 'ME' },
  DOH: { lat: 25.2731, lon: 51.6081, region: 'ME' },
  AUH: { lat: 24.4330, lon: 54.6511, region: 'ME' },
  RUH: { lat: 24.9576, lon: 46.6988, region: 'ME' },
  JED: { lat: 21.6796, lon: 39.1565, region: 'ME' },
  AMM: { lat: 31.7226, lon: 35.9932, region: 'ME' },
  CAI: { lat: 30.1219, lon: 31.4056, region: 'AF' },
  JNB: { lat: -26.1367, lon: 28.2411, region: 'AF' },
  CPT: { lat: -33.9715, lon: 18.6021, region: 'AF' },

  // Asia
  HND: { lat: 35.5494, lon: 139.7798, region: 'ASIA_EAST' },
  NRT: { lat: 35.7720, lon: 140.3929, region: 'ASIA_EAST' },
  KIX: { lat: 34.4342, lon: 135.2440, region: 'ASIA_EAST' },
  ICN: { lat: 37.4602, lon: 126.4407, region: 'ASIA_EAST' },
  HKG: { lat: 22.3080, lon: 113.9185, region: 'ASIA_EAST' },
  TPE: { lat: 25.0797, lon: 121.2342, region: 'ASIA_EAST' },
  SIN: { lat: 1.3644, lon: 103.9915, region: 'ASIA_SE' },
  BKK: { lat: 13.6900, lon: 100.7501, region: 'ASIA_SE' },
  KUL: { lat: 2.7456, lon: 101.7099, region: 'ASIA_SE' },
  CGK: { lat: -6.1256, lon: 106.6559, region: 'ASIA_SE' },
  MNL: { lat: 14.5086, lon: 121.0198, region: 'ASIA_SE' },
  SGN: { lat: 10.8188, lon: 106.6519, region: 'ASIA_SE' },
  DEL: { lat: 28.5562, lon: 77.1000, region: 'ASIA_SOUTH' },
  BOM: { lat: 19.0896, lon: 72.8656, region: 'ASIA_SOUTH' },

  // Oceania
  SYD: { lat: -33.9399, lon: 151.1753, region: 'OCE' },
  MEL: { lat: -37.6690, lon: 144.8410, region: 'OCE' },
  BNE: { lat: -27.3842, lon: 153.1175, region: 'OCE' },
  AKL: { lat: -37.0082, lon: 174.7850, region: 'OCE' },
  NAN: { lat: -17.7554, lon: 177.4431, region: 'OCE' },

  // South America
  GRU: { lat: -23.4356, lon: -46.4731, region: 'SA' },
  GIG: { lat: -22.8099, lon: -43.2505, region: 'SA' },
  EZE: { lat: -34.8222, lon: -58.5358, region: 'SA' },
  SCL: { lat: -33.3930, lon: -70.7858, region: 'SA' },
  BOG: { lat: 4.7016, lon: -74.1469, region: 'SA' },
  LIM: { lat: -12.0219, lon: -77.1143, region: 'SA' }
};

var AIRPORT_LOOKUP = (function () {
  var map = {};
  for (var i = 0; i < programsData.POPULAR_AIRPORTS.length; i++) {
    var ap = programsData.POPULAR_AIRPORTS[i];
    map[ap.iata] = ap;
  }
  return map;
})();

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle distance in statute miles between two IATA codes.
 */
function computeDistanceMiles(originIata, destIata) {
  var o = AIRPORT_GEO[String(originIata || '').toUpperCase()];
  var d = AIRPORT_GEO[String(destIata || '').toUpperCase()];
  if (!o || !d) {
    return { miles: 3500, estimated: true };
  }
  var R = 3958.8;
  var dLat = toRad(d.lat - o.lat);
  var dLon = toRad(d.lon - o.lon);
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(o.lat)) * Math.cos(toRad(d.lat)) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return { miles: Math.max(100, Math.round(R * c)), estimated: false };
}

function getRegion(iata) {
  var g = AIRPORT_GEO[String(iata || '').toUpperCase()];
  return g ? g.region : 'OTHER';
}

function isNorthAmerica(reg) {
  return reg === 'NA_US' || reg === 'NA_CA';
}

function isAsia(reg) {
  return reg === 'ASIA_EAST' || reg === 'ASIA_SE' || reg === 'ASIA_SOUTH';
}

function isShortHaul(distanceMiles, origReg, destReg) {
  return isNorthAmerica(origReg) && (isNorthAmerica(destReg) || destReg === 'CAR_MX') && distanceMiles < 3200;
}

/**
 * Evaluates published saver award chart prices for a given loyalty program & route.
 */
function evaluateProgramChart(programId, distanceMiles, origReg, destReg, originIata, destIata) {
  var shortHaul = isShortHaul(distanceMiles, origReg, destReg);
  var transatlantic = (isNorthAmerica(origReg) && destReg === 'EU') || (origReg === 'EU' && isNorthAmerica(destReg));
  var transpacific = (isNorthAmerica(origReg) && (isAsia(destReg) || destReg === 'OCE')) ||
                     ((isAsia(origReg) || origReg === 'OCE') && isNorthAmerica(destReg));
  var toHawaii = (origReg === 'NA_US' && destReg === 'NA_HI') || (origReg === 'NA_HI' && destReg === 'NA_US');
  var toMiddleEast = destReg === 'ME' || origReg === 'ME';
  var toSouthAmerica = destReg === 'SA' || origReg === 'SA';
  var ukDest = destIata === 'LHR' || destIata === 'LGW' || destIata === 'MAN' || destIata === 'EDI';

  // Aeroplan: Zone + Distance bands (North America, Atlantic, Pacific, South America)
  if (programId === 'aeroplan') {
    var acCabins;
    var acRule;
    if (shortHaul) {
      if (distanceMiles <= 500) acCabins = { economy: 6000, business: 15000 };
      else if (distanceMiles <= 1500) acCabins = { economy: 10000, business: 20000 };
      else if (distanceMiles <= 2750) acCabins = { economy: 12500, business: 25000 };
      else acCabins = { economy: 15000, business: 30000 };
      acRule = 'Aeroplan Within North America Chart (' + distanceMiles + ' mi band)';
    } else if (transatlantic) {
      if (distanceMiles <= 4000) acCabins = { economy: 35000, premium: 50000, business: 60000, first: 90000 };
      else if (distanceMiles <= 6000) acCabins = { economy: 40000, premium: 55000, business: 70000, first: 100000 };
      else acCabins = { economy: 45000, premium: 60000, business: 85000, first: 110000 };
      acRule = 'Aeroplan NA-Atlantic Distance Chart (' + distanceMiles + ' mi band)';
    } else if (transpacific) {
      if (distanceMiles <= 5000) acCabins = { economy: 35000, premium: 50000, business: 55000 };
      else if (distanceMiles <= 7500) acCabins = { economy: 50000, premium: 65000, business: 75000, first: 110000 };
      else acCabins = { economy: 60000, premium: 75000, business: 87500, first: 130000 };
      acRule = 'Aeroplan NA-Pacific Distance Chart (' + distanceMiles + ' mi band)';
    } else if (toSouthAmerica) {
      acCabins = distanceMiles <= 4500
        ? { economy: 30000, premium: 40000, business: 50000 }
        : { economy: 35000, premium: 45000, business: 60000 };
      acRule = 'Aeroplan Americas Chart (' + distanceMiles + ' mi band)';
    } else {
      acCabins = { economy: 40000, premium: 55000, business: 75000, first: 105000 };
      acRule = 'Aeroplan International Partner Chart';
    }
    return {
      cabins: acCabins,
      typicalTaxesUsd: { economy: 55, premium: 75, business: 85, first: 95 },
      chartRule: acRule,
      operatingHint: 'Air Canada + Star Alliance & Emirates/Etihad',
      sweetSpotNote: 'No carrier fuel surcharges on Star Alliance partners; stopovers available for +5,000 pts.'
    };
  }

  // Alaska Airlines Mileage Plan: Unified Distance Chart (2024+)
  if (programId === 'alaska') {
    var asCabins;
    var asRule;
    if (shortHaul) {
      if (distanceMiles <= 700) asCabins = { economy: 4500, business: 9000 };
      else if (distanceMiles <= 1400) asCabins = { economy: 7500, business: 15000 };
      else if (distanceMiles <= 2100) asCabins = { economy: 12500, business: 25000 };
      else asCabins = { economy: 17500, business: 35000 };
      asRule = 'Alaska Americas Distance Chart (' + distanceMiles + ' mi band)';
    } else if (transatlantic) {
      if (distanceMiles <= 3500) asCabins = { economy: 22500, premium: 30000, business: 45000 };
      else if (distanceMiles <= 5000) asCabins = { economy: 27500, premium: 35000, business: 55000, first: 85000 };
      else asCabins = { economy: 35000, premium: 45000, business: 70000, first: 105000 };
      asRule = 'Alaska Europe/Atlantic Distance Chart (' + distanceMiles + ' mi band)';
    } else if (transpacific || destReg === 'OCE' || origReg === 'OCE') {
      if (distanceMiles <= 5000) asCabins = { economy: 30000, premium: 40000, business: 60000, first: 90000 };
      else if (distanceMiles <= 7000) asCabins = { economy: 37500, premium: 50000, business: 75000, first: 110000 };
      else asCabins = { economy: 42500, premium: 55000, business: 85000, first: 130000 };
      asRule = 'Alaska Asia-Pacific Distance Chart (' + distanceMiles + ' mi band)';
    } else {
      asCabins = { economy: 35000, premium: 45000, business: 70000 };
      asRule = 'Alaska Global Partner Chart';
    }
    return {
      cabins: asCabins,
      typicalTaxesUsd: { economy: 35, premium: 50, business: 65, first: 85 },
      chartRule: asRule,
      operatingHint: 'Alaska + Oneworld (AA, BA, JAL, Cathay, Condor, Starlux)',
      sweetSpotNote: '4.5k-22.5k short-haul & Aer Lingus/Condor Europe sweet spots; free stopover on one-way awards.'
    };
  }

  // American Airlines AAdvantage: Saver Partner & Web Special Floor
  if (programId === 'american') {
    var aaCabins;
    if (shortHaul) aaCabins = { economy: 7500, business: 15000 };
    else if (toHawaii) aaCabins = { economy: 22500, business: 55000 };
    else if (transatlantic) aaCabins = { economy: 22500, premium: 40000, business: 57500, first: 85000 };
    else if (destReg === 'ASIA_EAST' || origReg === 'ASIA_EAST') aaCabins = { economy: 35000, premium: 50000, business: 60000, first: 80000 };
    else if (isAsia(destReg) || isAsia(origReg)) aaCabins = { economy: 37500, premium: 55000, business: 70000, first: 110000 };
    else if (destReg === 'OCE' || origReg === 'OCE') aaCabins = { economy: 40000, premium: 60000, business: 80000, first: 110000 };
    else if (toMiddleEast) aaCabins = { economy: 40000, business: 70000, first: 115000 };
    else aaCabins = { economy: 20000, business: 57500 };

    return {
      cabins: aaCabins,
      typicalTaxesUsd: { economy: 45, premium: 60, business: 75, first: 90 },
      chartRule: 'AAdvantage Partner Saver Chart',
      operatingHint: 'AA + Oneworld (JAL, Qatar, British Airways, Finnair, Iberia)',
      sweetSpotNote: '60k US-Japan / 80k Japan First on JAL; 57.5k US-Europe Business; 70k Qsuites to Doha.'
    };
  }

  // United MileagePlus: Saver Award Floor
  if (programId === 'united') {
    var uaCabins;
    if (shortHaul) uaCabins = { economy: 10000, business: 25000 };
    else if (toHawaii) uaCabins = { economy: 22500, business: 50000 };
    else if (transatlantic) uaCabins = { economy: 30000, premium: 50000, business: 80000 };
    else if (isAsia(destReg) || isAsia(origReg)) uaCabins = { economy: 45000, premium: 65000, business: 100000 };
    else if (destReg === 'OCE' || origReg === 'OCE') uaCabins = { economy: 45000, business: 100000 };
    else uaCabins = { economy: 35000, business: 80000 };

    return {
      cabins: uaCabins,
      typicalTaxesUsd: { economy: 45, premium: 55, business: 65 },
      chartRule: 'United Saver Award Floor (XN/IN/I)',
      operatingHint: 'United + Star Alliance (Lufthansa, Swiss, ANA, Turkish)',
      sweetSpotNote: 'Low taxes with zero carrier surcharges; Chase Sapphire/Ink cardholders see expanded XN saver space.'
    };
  }

  // Air France / KLM Flying Blue: Dynamic Saver Starting Floors
  if (programId === 'flyingblue') {
    var fbCabins;
    if (shortHaul) fbCabins = { economy: 10000, business: 25000 };
    else if (transatlantic) fbCabins = { economy: 20000, premium: 35000, business: 50000 };
    else if (isAsia(destReg) || isAsia(origReg)) fbCabins = { economy: 35000, premium: 55000, business: 85000 };
    else fbCabins = { economy: 25000, premium: 45000, business: 65000 };

    return {
      cabins: fbCabins,
      typicalTaxesUsd: { economy: 95, premium: 175, business: 240 },
      chartRule: 'Flying Blue Saver Base Floor',
      operatingHint: 'Air France, KLM, Delta, Virgin Atlantic, SkyTeam',
      sweetSpotNote: '50k Business / 20k Economy transatlantic saver floor (Promo Rewards drop as low as 15k Econ / 37.5k Biz).'
    };
  }

  // Virgin Atlantic Flying Club
  if (programId === 'virginatlantic') {
    var vsCabins;
    var vsTaxes = { economy: 160, premium: 290, business: 620 };
    var vsRule = 'Virgin Atlantic Saver Chart';
    var vsNote = 'Dynamic Saver floors start at 6k-12k Economy & 29k-47.5k Upper Class to London (UK APD taxes apply).';
    if (shortHaul) {
      vsCabins = { economy: 11000, business: 28500 };
      vsTaxes = { economy: 12, business: 12 };
      vsRule = 'Virgin Atlantic Delta Partner Distance Chart';
      vsNote = 'Book Delta domestic flights with low $5.60 taxes.';
    } else if (transatlantic && ukDest) {
      vsCabins = distanceMiles <= 4000
        ? { economy: 6000, premium: 10500, business: 29000 }
        : { economy: 9000, premium: 14000, business: 35000 };
      vsRule = 'Virgin Atlantic UK Dynamic Saver Floor';
    } else if (transatlantic) {
      vsCabins = { economy: 15000, premium: 27500, business: 47500 };
      vsTaxes = { economy: 50, premium: 75, business: 110 };
      vsRule = 'Virgin Atlantic AF/KLM Partner Zone Chart';
    } else if ((isNorthAmerica(origReg) && destIata && (destIata === 'HND' || destIata === 'NRT' || destIata === 'KIX')) ||
               ((originIata === 'HND' || originIata === 'NRT') && isNorthAmerica(destReg))) {
      var eastCoastJp = distanceMiles > 5800;
      vsCabins = eastCoastJp
        ? { economy: 32500, business: 60000, first: 85000 }
        : { economy: 30000, business: 52500, first: 72500 };
      vsTaxes = { economy: 180, business: 220, first: 240 };
      vsRule = 'Virgin Atlantic ANA Partner Chart (One-Way)';
      vsNote = 'Legendary ANA sweet spot: 52.5k-60k Business / 72.5k-85k First to Tokyo (must call to book).';
    } else {
      vsCabins = { economy: 25000, premium: 40000, business: 75000 };
    }
    return {
      cabins: vsCabins,
      typicalTaxesUsd: vsTaxes,
      chartRule: vsRule,
      operatingHint: 'Virgin Atlantic, Delta, Air France, KLM, ANA',
      sweetSpotNote: vsNote
    };
  }

  // British Airways Club (Distance-based Avios)
  if (programId === 'british') {
    var baCabins;
    if (distanceMiles <= 650) baCabins = { economy: 8250, business: 16500 };
    else if (distanceMiles <= 1151) baCabins = { economy: 11000, business: 22000 };
    else if (distanceMiles <= 2000) baCabins = { economy: 13000, business: 26000 };
    else if (distanceMiles <= 3000) baCabins = { economy: 16000, business: 38750 };
    else if (distanceMiles <= 4000) baCabins = { economy: 25000, premium: 42500, business: 80000, first: 85000 };
    else if (distanceMiles <= 5500) baCabins = { economy: 30000, premium: 47500, business: 90000, first: 100000 };
    else baCabins = { economy: 35000, premium: 60000, business: 103000, first: 136000 };
    return {
      cabins: baCabins,
      typicalTaxesUsd: ukDest ? { economy: 160, premium: 280, business: 350, first: 380 } : { economy: 45, premium: 95, business: 140, first: 180 },
      chartRule: 'BA Club Off-Peak Distance Chart (' + distanceMiles + ' mi band)',
      operatingHint: 'British Airways + Oneworld (AA, Iberia, Aer Lingus, JAL, Qatar)',
      sweetSpotNote: 'Avios transfer 1:1 freely between BA, Iberia, Qatar, and Finnair.'
    };
  }

  // Iberia Plus (Off-Peak MAD Sweet Spot)
  if (programId === 'iberia') {
    var ibCabins;
    if (distanceMiles <= 1000) ibCabins = { economy: 6500, business: 15000 };
    else if (distanceMiles <= 4000) ibCabins = { economy: 17000, premium: 25500, business: 34000 };
    else if (distanceMiles <= 5500) ibCabins = { economy: 21250, premium: 31750, business: 42500 };
    else ibCabins = { economy: 25500, premium: 38250, business: 51000 };
    return {
      cabins: ibCabins,
      typicalTaxesUsd: { economy: 85, premium: 110, business: 125 },
      chartRule: 'Iberia Plus Off-Peak Distance Chart (' + distanceMiles + ' mi band)',
      operatingHint: 'Iberia, Level, British Airways, American Airlines',
      sweetSpotNote: '34,000 Avios Business Class from East Coast (JFK/BOS/ORD) to Madrid with ~$125 taxes.'
    };
  }

  // Qatar Privilege Club (Qsuites & Oneworld)
  if (programId === 'qatar') {
    var qrCabins;
    if (shortHaul) qrCabins = { economy: 9500, business: 20000 };
    else if (transatlantic) qrCabins = { economy: 25000, business: 70000 };
    else if (toMiddleEast) qrCabins = { economy: 35000, business: 70000, first: 105000 };
    else qrCabins = { economy: 42500, business: 85000, first: 127500 };
    return {
      cabins: qrCabins,
      typicalTaxesUsd: { economy: 75, business: 185, first: 220 },
      chartRule: 'Qatar Privilege Club Saver Avios Chart',
      operatingHint: 'Qatar Airways (Qsuites) + Oneworld Partners',
      sweetSpotNote: '70k Avios for Qatar Qsuites US → Doha (or 85k–95k onward to Asia/Africa/Middle East).'
    };
  }

  // Avianca LifeMiles (Star Alliance No-Surcharge Chart)
  if (programId === 'lifemiles') {
    var avCabins;
    if (shortHaul) avCabins = { economy: 7500, business: 20000 };
    else if (transatlantic) avCabins = { economy: 20000, business: 63000, first: 87000 };
    else if (isAsia(destReg) || isAsia(origReg)) avCabins = { economy: 35000, business: 75000, first: 90000 };
    else if (toSouthAmerica) avCabins = { economy: 20000, business: 50000 };
    else avCabins = { economy: 35000, business: 78000 };
    return {
      cabins: avCabins,
      typicalTaxesUsd: { economy: 35, business: 55, first: 65 },
      chartRule: 'LifeMiles Star Alliance Zone Chart',
      operatingHint: 'Star Alliance (Lufthansa, Swiss, United, ANA, EVA, Turkish)',
      sweetSpotNote: 'Zero fuel surcharges on Lufthansa First/Business (often released 14d out or select saver dates).'
    };
  }

  // Singapore KrisFlyer
  if (programId === 'singapore') {
    var sqCabins;
    if (shortHaul) sqCabins = { economy: 14000, business: 26000 };
    else if (transatlantic) sqCabins = { economy: 25000, premium: 52000, business: 81000, first: 97000 };
    else if (destReg === 'ASIA_EAST' || origReg === 'ASIA_EAST') sqCabins = { economy: 44000, premium: 73000, business: 103500, first: 143500 };
    else if (destReg === 'ASIA_SE' || origReg === 'ASIA_SE') sqCabins = { economy: 42000, premium: 75000, business: 107000, first: 148500 };
    else sqCabins = { economy: 40000, premium: 70000, business: 105000 };
    return {
      cabins: sqCabins,
      typicalTaxesUsd: { economy: 45, premium: 55, business: 65, first: 75 },
      chartRule: 'Singapore KrisFlyer Saver Chart',
      operatingHint: 'Singapore Airlines + Star Alliance',
      sweetSpotNote: 'Best calendar availability for Singapore Airlines Business/First 355 days out at schedule open.'
    };
  }

  // Turkish Airlines Miles&Smiles
  if (programId === 'turkish') {
    var tkCabins;
    if (shortHaul) tkCabins = { economy: 10000, business: 15000 };
    else if (toHawaii) tkCabins = { economy: 10000, business: 15000 };
    else if (transatlantic) tkCabins = { economy: 40000, business: 65000 };
    else tkCabins = { economy: 45000, business: 85000 };
    return {
      cabins: tkCabins,
      typicalTaxesUsd: { economy: 120, business: 230 },
      chartRule: 'Turkish Miles&Smiles Promotional Award Chart',
      operatingHint: 'Turkish Airlines + Star Alliance (United domestic)',
      sweetSpotNote: '10k Economy / 15k Business on United nonstop US domestic/Hawaii; 65k Business on Turkish to Europe.'
    };
  }

  // Cathay Pacific Asia Miles
  if (programId === 'asiamiles') {
    var cxCabins;
    if (distanceMiles <= 750) cxCabins = { economy: 7500, business: 16000 };
    else if (distanceMiles <= 2750) cxCabins = { economy: 12500, premium: 23000, business: 32000 };
    else if (distanceMiles <= 5000) cxCabins = { economy: 27000, premium: 50000, business: 63000, first: 100000 };
    else if (distanceMiles <= 7500) cxCabins = { economy: 31000, premium: 60000, business: 84000, first: 125000 };
    else cxCabins = { economy: 38000, premium: 75000, business: 110000, first: 160000 };
    return {
      cabins: cxCabins,
      typicalTaxesUsd: { economy: 95, premium: 150, business: 210, first: 240 },
      chartRule: 'Cathay Pacific Asia Miles Distance Chart (' + distanceMiles + ' mi band)',
      operatingHint: 'Cathay Pacific + Oneworld Partners',
      sweetSpotNote: 'Asia Miles opens Cathay Pacific seats 360 days out before partner programs get access.'
    };
  }

  // JAL Mileage Bank
  if (programId === 'jal') {
    var jlCabins;
    if (distanceMiles <= 2000) jlCabins = { economy: 12000, business: 24000 };
    else if (distanceMiles <= 6000) jlCabins = { economy: 27000, premium: 40000, business: 55000, first: 100000 };
    else jlCabins = { economy: 35000, premium: 50000, business: 70000, first: 110000 };
    return {
      cabins: jlCabins,
      typicalTaxesUsd: { economy: 110, premium: 140, business: 190, first: 210 },
      chartRule: 'JAL Mileage Bank Saver Base Chart (' + distanceMiles + ' mi band)',
      operatingHint: 'Japan Airlines + Oneworld Partners (Bilt 1:1 transfer)',
      sweetSpotNote: 'JAL opens A350-1000 Business/First seats 360 days in advance via Bilt Rewards.'
    };
  }

  // JetBlue TrueBlue (NA, Caribbean, Transatlantic only)
  if (programId === 'jetblue') {
    if (!(shortHaul || transatlantic)) return null;
    var b6Cabins = shortHaul
      ? { economy: 7500, business: 35000 }
      : { economy: 22000, business: 78000 };
    return {
      cabins: b6Cabins,
      typicalTaxesUsd: { economy: 25, business: 85 },
      chartRule: 'JetBlue TrueBlue Revenue-Linked Saver Floor',
      operatingHint: 'JetBlue (Mint Business Class)',
      sweetSpotNote: 'Good value when cash fares are low; Mint suites on select transatlantic & transcon routes.'
    };
  }

  // Emirates Skywards
  if (programId === 'emirates') {
    if (!(transatlantic || toMiddleEast || isAsia(destReg))) return null;
    var ekCabins = transatlantic
      ? { economy: 25000, business: 87000, first: 102000 }
      : { economy: 42500, business: 100000, first: 136250 };
    return {
      cabins: ekCabins,
      typicalTaxesUsd: { economy: 150, business: 450, first: 550 },
      chartRule: 'Emirates Skywards Saver Calculator',
      operatingHint: 'Emirates (Fifth Freedom JFK-MXP / EWR-ATH & Dubai)',
      sweetSpotNote: 'JFK-Milan & EWR-Athens Fifth Freedom A380/777 routes often have 365-day availability.'
    };
  }

  return null;
}

var CHART_PROGRAMS = [
  'aeroplan', 'alaska', 'american', 'united', 'flyingblue',
  'virginatlantic', 'british', 'iberia', 'qatar', 'lifemiles',
  'singapore', 'turkish', 'asiamiles', 'jal', 'jetblue', 'emirates'
];

/**
 * Generates enriched 365-day Award Chart Planner rows for a route,
 * combining published saver charts with LIVE credit card transfer bonuses & My Wallet math.
 */
function generateChartResults(params, transferByAirline) {
  var origins = Array.isArray(params.origins) && params.origins.length ? params.origins : ['JFK'];
  var destinations = Array.isArray(params.destinations) && params.destinations.length ? params.destinations : ['LHR'];
  var primaryOrigin = origins[0];
  var primaryDest = destinations[0];
  var startDate = String(params.start_date || '').slice(0, 10);
  var seats = Math.min(Math.max(Number(params.min_seats) || 1, 1), 9);

  var distInfo = computeDistanceMiles(primaryOrigin, primaryDest);
  var origReg = getRegion(primaryOrigin);
  var destReg = getRegion(primaryDest);

  var cabinFilter = params.cabin ? [params.cabin] : ['economy', 'premium', 'business', 'first'];
  var programFilter = Array.isArray(params.programs) && params.programs.length ? params.programs : null;
  var allianceFilter = Array.isArray(params.alliances) && params.alliances.length ? params.alliances : null;
  var cardFilter = Array.isArray(params.transfer_partners) && params.transfer_partners.length ? params.transfer_partners : null;
  var maxPoints = params.max_points ? Number(params.max_points) : 0;
  var maxFeesUsd = params.max_fees ? (Number(params.max_fees) / 100) : 0;

  var rawRows = [];

  for (var pIdx = 0; pIdx < CHART_PROGRAMS.length; pIdx++) {
    var programId = CHART_PROGRAMS[pIdx];
    if (programFilter && programFilter.indexOf(programId) === -1) continue;

    var progMeta = programsData.AIRLINE_PROGRAMS[programId];
    if (allianceFilter && (!progMeta || allianceFilter.indexOf(progMeta.alliance) === -1)) continue;

    var chart = evaluateProgramChart(programId, distInfo.miles, origReg, destReg, primaryOrigin, primaryDest);
    if (!chart || !chart.cabins) continue;

    for (var cIdx = 0; cIdx < cabinFilter.length; cIdx++) {
      var cab = cabinFilter[cIdx];
      var milesPrice = chart.cabins[cab];
      if (!milesPrice) continue;

      if (maxPoints > 0 && milesPrice > maxPoints) continue;

      var estTaxesUsd = (chart.typicalTaxesUsd && chart.typicalTaxesUsd[cab]) ? chart.typicalTaxesUsd[cab] : 65;
      if (maxFeesUsd > 0 && estTaxesUsd > maxFeesUsd) continue;

      var estDurationMin = Math.round((distInfo.miles / 500) * 60 + 45);
      var ref = 'chart:' + programId + ':' + primaryOrigin + ':' + primaryDest + ':' + cab + ':' + startDate;

      var syntheticFlight = {
        flight_ref: ref,
        origin: primaryOrigin,
        destination: primaryDest,
        cabin: cab,
        departs_at: startDate + ' 00:00',
        arrives_at: startDate + ' 00:00',
        stops: 0,
        flights: chart.operatingHint,
        miles_price: milesPrice,
        mileage_program: programId,
        aircraft: [],
        operating_carriers: progMeta && progMeta.carrierCode ? [progMeta.carrierCode] : [],
        taxes: '~$' + estTaxesUsd.toFixed(0) + ' USD (est.)',
        duration_minutes: estDurationMin,
        amenities: [],
        minutes_old: null,
        remaining_seats: null,
        isChartEstimate: true,
        dataSource: 'award_chart',
        distanceMiles: distInfo.miles,
        distanceEstimated: distInfo.estimated,
        chartRule: chart.chartRule,
        operatingHint: chart.operatingHint,
        sweetSpotNote: chart.sweetSpotNote
      };

      var enriched = transferEngine.enrichFlight(syntheticFlight, transferByAirline, params.wallet, seats);

      if (cardFilter) {
        var matchesCard = enriched.transferPaths.some(function (tp) {
          return cardFilter.indexOf(tp.cardId) !== -1;
        });
        if (!matchesCard) continue;
      }

      if (params.bookable_only && (!enriched.walletSummary || !enriched.walletSummary.isBookable)) {
        continue;
      }

      rawRows.push(enriched);
    }
  }

  // Sort results
  var sortField = params.sort || 'effective_points';
  var dir = params.sort_direction === 'desc' ? -1 : 1;
  rawRows.sort(function (a, b) {
    var cmp = 0;
    if (sortField === 'effective_points') {
      cmp = (a.bestEffectivePoints || a.totalMiles) - (b.bestEffectivePoints || b.totalMiles);
    } else if (sortField === 'mileage_cost') {
      cmp = a.miles_price - b.miles_price;
    } else if (sortField === 'taxes') {
      cmp = (a.taxesUsd || 0) - (b.taxesUsd || 0);
    } else if (sortField === 'duration_minutes') {
      cmp = (a.duration_minutes || 0) - (b.duration_minutes || 0);
    }
    if (cmp !== 0) return cmp * dir;
    return a.miles_price - b.miles_price;
  });

  var externalLinks = programsData.buildFreeWebSearchLinks(
    primaryOrigin,
    primaryDest,
    startDate,
    params.end_date,
    params.cabin,
    seats
  );

  return {
    flights: rawRows,
    total: rawRows.length,
    offset: 0,
    has_more: false,
    next_offset: null,
    dailyPrices: {},
    resultMode: 'chart_365',
    distanceMiles: distInfo.miles,
    externalSearchLinks: externalLinks
  };
}

/**
 * Generates grouped Explore destination cards for 61-365 day free planning.
 */
function generateRegionExploreChart(params, destAirports, transferByAirline) {
  var origins = Array.isArray(params.origins) && params.origins.length ? params.origins : ['NYC'];
  var primaryOrigin = origins[0];
  // If origin is a meta code, pick its main hub for distance calc
  var metaMap = programsData.getMetaCodeMap();
  var originHub = metaMap[primaryOrigin] ? metaMap[primaryOrigin].airports[0] : primaryOrigin;

  var hubs = (destAirports || []).slice(0, 12);
  var destinationsList = [];
  var allFlights = [];

  for (var i = 0; i < hubs.length; i++) {
    var destCode = hubs[i];
    var res = generateChartResults(Object.assign({}, params, {
      origins: [originHub],
      destinations: [destCode]
    }), transferByAirline);

    if (!res.flights.length) continue;
    allFlights = allFlights.concat(res.flights);

    var apMeta = AIRPORT_LOOKUP[destCode] || { iata: destCode, city: destCode, name: destCode + ' Airport', country: '' };
    var cheapest = res.flights[0];
    var cabins = {};
    var cardMap = {};

    for (var j = 0; j < res.flights.length; j++) {
      var fl = res.flights[j];
      var cKey = fl.cabin;
      if (!cabins[cKey] || fl.bestPerSeatEffectivePoints < cabins[cKey].effectivePoints) {
        cabins[cKey] = {
          miles_price: fl.miles_price,
          effectivePoints: fl.bestPerSeatEffectivePoints,
          taxes: fl.taxes,
          program: fl.mileage_program,
          programShortName: fl.programMeta ? fl.programMeta.shortName : fl.mileage_program,
          stops: 0,
          date: String(params.start_date || '').slice(0, 10),
          flight_ref: fl.flight_ref,
          bestBonus: fl.bestBonus,
          isChartEstimate: true
        };
      }
      for (var t = 0; t < fl.transferPaths.length; t++) {
        var tp = fl.transferPaths[t];
        if (tp.region === 'US') {
          cardMap[tp.cardId] = {
            cardId: tp.cardId,
            cardShortName: tp.cardShortName,
            cardColor: tp.cardColor
          };
        }
      }
    }

    destinationsList.push({
      destination: destCode,
      city: apMeta.city,
      airportName: apMeta.name,
      country: apMeta.country,
      flightCount: res.flights.length,
      nonstopCount: res.flights.length,
      lowestMiles: cheapest.miles_price,
      lowestEffectivePoints: cheapest.bestPerSeatEffectivePoints,
      bestCabin: cheapest.cabin,
      bestDate: String(params.start_date || '').slice(0, 10),
      bestProgram: cheapest.programMeta ? cheapest.programMeta.shortName : cheapest.mileage_program,
      cabins: cabins,
      transferCards: Object.keys(cardMap).map(function (k) { return cardMap[k]; }),
      isChartEstimate: true,
      distanceMiles: res.distanceMiles
    });
  }

  destinationsList.sort(function (a, b) {
    return a.lowestEffectivePoints - b.lowestEffectivePoints;
  });

  return {
    destinations: destinationsList,
    flights: allFlights.slice(0, 60),
    totalScanned: allFlights.length,
    resultMode: 'chart_365'
  };
}

/**
 * Reconstructs full chart strategy detail for GET /api/flight/chart:...
 */
function getChartDetailByRef(flightRef, seats, transferByAirline) {
  var parts = String(flightRef || '').split(':');
  // format: chart:programId:origin:dest:cabin:date
  if (parts.length < 6 || parts[0] !== 'chart') {
    return null;
  }
  var programId = parts[1];
  var origin = parts[2];
  var destination = parts[3];
  var cabin = parts[4];
  var startDate = parts[5];

  var res = generateChartResults({
    origins: [origin],
    destinations: [destination],
    start_date: startDate,
    end_date: startDate,
    cabin: cabin,
    programs: [programId],
    min_seats: seats || 1
  }, transferByAirline);

  var flight = res.flights[0];
  if (!flight) return null;

  return {
    flight: flight,
    segments: [],
    url: flight.bookingUrl,
    externalSearchLinks: res.externalSearchLinks,
    isChartEstimate: true,
    warning: 'Published Saver Award Chart Pricing (' + flight.chartRule + '). Live award space 61–365 days out is verified directly on the airline website via the Search Live links below.'
  };
}

module.exports = {
  AIRPORT_GEO: AIRPORT_GEO,
  computeDistanceMiles: computeDistanceMiles,
  evaluateProgramChart: evaluateProgramChart,
  generateChartResults: generateChartResults,
  generateRegionExploreChart: generateRegionExploreChart,
  getChartDetailByRef: getChartDetailByRef
};
