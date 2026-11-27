'use strict';

var programsData = require('./programsData');

/**
 * Parses a tax string like "$159.80 USD" or "$5.60" into a numeric USD value.
 */
function parseTaxesUsd(taxesStr) {
  if (!taxesStr || typeof taxesStr !== 'string') return 0;
  var match = taxesStr.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

/**
 * Evaluates a credit card partner entry against current time for active transfer bonuses.
 */
function getEffectiveTransferOption(cardPartner, nowDate) {
  var baseRatio = Number(cardPartner && cardPartner.base_ratio) || 1;
  var nowMs = nowDate ? nowDate.getTime() : Date.now();
  var bestBonus = null;
  var effectiveRatio = baseRatio;

  var bonuses = cardPartner && Array.isArray(cardPartner.bonuses) ? cardPartner.bonuses : [];
  for (var i = 0; i < bonuses.length; i++) {
    var b = bonuses[i];
    var startOk = !b.start_date || Date.parse(b.start_date) <= nowMs;
    var endOk = !b.end_date || Date.parse(b.end_date) >= nowMs;
    if (startOk && endOk) {
      var ratio = Number(b.ratio) || (baseRatio * (1 + (Number(b.bonus_percent) || 0) / 100));
      if (ratio > effectiveRatio) {
        effectiveRatio = ratio;
        bestBonus = b;
      }
    }
  }

  return {
    baseRatio: baseRatio,
    effectiveRatio: Number(effectiveRatio.toFixed(4)),
    activeBonus: bestBonus,
    bonusPercent: bestBonus ? (Number(bestBonus.bonus_percent) || Math.round(((effectiveRatio / baseRatio) - 1) * 100)) : 0,
    bonusEndDate: bestBonus ? bestBonus.end_date : null
  };
}

/**
 * Computes direct + credit-card transfer paths and wallet bookability for a flight.
 */
function computeFlightTransferPaths(flight, transferByAirline, wallet, seats, nowDate) {
  var pax = Math.max(Number(seats) || 1, 1);
  var perSeatMiles = Number(flight && flight.miles_price) || 0;
  var totalMiles = perSeatMiles * pax;
  var programId = flight && flight.mileage_program ? flight.mileage_program : '';
  var programMeta = programsData.AIRLINE_PROGRAMS[programId] || {
    id: programId,
    name: programId,
    shortName: programId,
    alliance: 'Independent',
    color: '#475569',
    cppBenchmark: 1.4
  };

  var safeWallet = wallet || {};
  var cardBalances = safeWallet.cards || {};
  var airlineBalances = safeWallet.airlines || {};
  var hasAnyWalletPoints = false;
  var k;
  for (k in cardBalances) {
    if (Object.prototype.hasOwnProperty.call(cardBalances, k) && Number(cardBalances[k]) > 0) {
      hasAnyWalletPoints = true;
      break;
    }
  }
  if (!hasAnyWalletPoints) {
    for (k in airlineBalances) {
      if (Object.prototype.hasOwnProperty.call(airlineBalances, k) && Number(airlineBalances[k]) > 0) {
        hasAnyWalletPoints = true;
        break;
      }
    }
  }

  var existingAirlineMiles = Math.max(Number(airlineBalances[programId]) || 0, 0);
  var directBookable = totalMiles > 0 && existingAirlineMiles >= totalMiles;

  var partners = (transferByAirline && transferByAirline[programId]) ? transferByAirline[programId] : [];
  var transferPaths = [];
  var bestEffectivePoints = totalMiles;
  var bestBonus = null;
  var anySingleCardBookable = false;
  var anyTopUpBookable = false;
  var combinedMaxMilesFromCards = 0;

  for (var i = 0; i < partners.length; i++) {
    var partner = partners[i];
    var cardId = partner.program;
    var cardMeta = programsData.CARD_PROGRAMS[cardId] || {};
    var eff = getEffectiveTransferOption(partner, nowDate);
    var baseCardPointsRequired = eff.baseRatio > 0 ? Math.ceil(totalMiles / eff.baseRatio) : totalMiles;
    var cardPointsRequired = eff.effectiveRatio > 0 ? Math.ceil(totalMiles / eff.effectiveRatio) : totalMiles;
    var pointsSavedByBonus = Math.max(0, baseCardPointsRequired - cardPointsRequired);

    var walletCardBalance = Math.max(Number(cardBalances[cardId]) || 0, 0);
    var maxMilesFromThisCard = Math.floor(walletCardBalance * eff.effectiveRatio);
    combinedMaxMilesFromCards += maxMilesFromThisCard;

    var singleCardBookable = totalMiles > 0 && walletCardBalance >= cardPointsRequired;
    var milesRemainingAfterAirline = Math.max(0, totalMiles - existingAirlineMiles);
    var topUpCardPoints = eff.effectiveRatio > 0 ? Math.ceil(milesRemainingAfterAirline / eff.effectiveRatio) : milesRemainingAfterAirline;
    var topUpBookable = totalMiles > 0 && !directBookable && (existingAirlineMiles + maxMilesFromThisCard >= totalMiles);

    if (singleCardBookable) anySingleCardBookable = true;
    if (topUpBookable) anyTopUpBookable = true;

    if (cardPointsRequired > 0 && cardPointsRequired < bestEffectivePoints) {
      bestEffectivePoints = cardPointsRequired;
    }
    if (eff.activeBonus && (!bestBonus || eff.bonusPercent > bestBonus.bonusPercent)) {
      bestBonus = {
        cardId: cardId,
        cardName: cardMeta.name || partner.friendly_name || cardId,
        cardShortName: cardMeta.shortName || partner.short_name || cardId,
        cardColor: cardMeta.color || partner.color || '#1155CC',
        bonusPercent: eff.bonusPercent,
        effectiveRatio: eff.effectiveRatio,
        baseRatio: eff.baseRatio,
        endDate: eff.bonusEndDate,
        cardPointsRequired: cardPointsRequired,
        pointsSaved: pointsSavedByBonus,
        text: eff.activeBonus.text || (eff.bonusPercent + '% transfer bonus')
      };
    }

    transferPaths.push({
      cardId: cardId,
      cardName: cardMeta.name || partner.friendly_name || cardId,
      cardShortName: cardMeta.shortName || partner.short_name || cardId,
      cardColor: cardMeta.color || partner.color || '#334155',
      region: cardMeta.region || partner.region || 'US',
      baseRatio: eff.baseRatio,
      effectiveRatio: eff.effectiveRatio,
      bonusPercent: eff.bonusPercent,
      bonusEndDate: eff.bonusEndDate,
      bonusText: eff.activeBonus ? eff.activeBonus.text : null,
      cardPointsRequired: cardPointsRequired,
      baseCardPointsRequired: baseCardPointsRequired,
      pointsSavedByBonus: pointsSavedByBonus,
      walletCardBalance: walletCardBalance,
      singleCardBookable: singleCardBookable,
      topUpBookable: topUpBookable,
      topUpCardPoints: topUpCardPoints
    });
  }

  // Sort US cards first, then by lowest cardPointsRequired, then by name
  transferPaths.sort(function (a, b) {
    var aUs = a.region === 'US' ? 0 : 1;
    var bUs = b.region === 'US' ? 0 : 1;
    if (aUs !== bUs) return aUs - bUs;
    if (a.cardPointsRequired !== b.cardPointsRequired) return a.cardPointsRequired - b.cardPointsRequired;
    return a.cardShortName.localeCompare(b.cardShortName);
  });

  var totalReachableMiles = existingAirlineMiles + combinedMaxMilesFromCards;
  var multiCardCombinedBookable = totalMiles > 0 && !directBookable && !anySingleCardBookable && totalReachableMiles >= totalMiles;

  var walletStatus = 'no_wallet';
  var walletLabel = 'Add wallet points to check';
  if (hasAnyWalletPoints) {
    if (directBookable) {
      walletStatus = 'bookable_direct';
      walletLabel = 'Bookable with ' + programMeta.shortName + ' miles';
    } else if (anySingleCardBookable) {
      walletStatus = 'bookable_single_card';
      var firstCard = transferPaths.find(function (p) { return p.singleCardBookable; });
      walletLabel = 'Bookable via ' + (firstCard ? firstCard.cardShortName : 'card transfer');
    } else if (anyTopUpBookable || multiCardCombinedBookable) {
      walletStatus = 'bookable_combined';
      walletLabel = 'Bookable combining wallet balances';
    } else {
      walletStatus = 'insufficient';
      var shortfall = Math.max(0, totalMiles - totalReachableMiles);
      walletLabel = 'Need ' + shortfall.toLocaleString('en-US') + ' more miles';
    }
  }

  return {
    totalMiles: totalMiles,
    existingAirlineMiles: existingAirlineMiles,
    directBookable: directBookable,
    transferPaths: transferPaths,
    bestEffectivePoints: bestEffectivePoints,
    bestPerSeatEffectivePoints: Math.ceil(bestEffectivePoints / pax),
    bestBonus: bestBonus,
    walletSummary: {
      hasWallet: hasAnyWalletPoints,
      status: walletStatus,
      isBookable: walletStatus === 'bookable_direct' || walletStatus === 'bookable_single_card' || walletStatus === 'bookable_combined',
      label: walletLabel,
      totalReachableMiles: totalReachableMiles,
      shortfallMiles: Math.max(0, totalMiles - totalReachableMiles)
    }
  };
}

/**
 * Estimates baseline cash fare benchmark & CPP rating when no live cash quote is attached.
 */
function estimateCashAndCpp(flight, taxesUsd, effectivePerSeatPoints) {
  var cabinMultipliers = {
    economy: 1.4,
    premium: 1.8,
    business: 2.8,
    first: 3.6
  };
  var prog = programsData.AIRLINE_PROGRAMS[flight.mileage_program];
  var baseBenchmark = prog ? prog.cppBenchmark : 1.4;
  var mult = cabinMultipliers[flight.cabin] || 1.5;
  var assumedCpp = Number((baseBenchmark * (mult / 1.5)).toFixed(2));
  var pts = effectivePerSeatPoints || flight.miles_price || 1;
  var estimatedCashUsd = Math.round(((pts * assumedCpp) / 100) + taxesUsd);
  var computedCpp = Number((((estimatedCashUsd - taxesUsd) / pts) * 100).toFixed(2));
  return {
    estimatedCashUsd: estimatedCashUsd,
    estimatedCpp: computedCpp
  };
}

/**
 * Enriches a raw Seats.aero flight object with metadata, transfer paths, bonus math, wallet status, and booking links.
 */
function enrichFlight(flight, transferByAirline, wallet, seats, nowDate) {
  var pax = Math.max(Number(seats) || 1, 1);
  var programId = flight.mileage_program || '';
  var programMeta = programsData.AIRLINE_PROGRAMS[programId] || {
    id: programId,
    name: programId,
    shortName: programId,
    carrierCode: (flight.operating_carriers && flight.operating_carriers[0]) || '',
    alliance: 'Independent',
    color: '#475569',
    cppBenchmark: 1.4
  };

  var taxesUsd = parseTaxesUsd(flight.taxes);
  var totalTaxesUsd = Number((taxesUsd * pax).toFixed(2));
  var paths = computeFlightTransferPaths(flight, transferByAirline, wallet, pax, nowDate);
  var est = estimateCashAndCpp(flight, taxesUsd, paths.bestPerSeatEffectivePoints);
  var departDate = String(flight.departs_at || '').slice(0, 10);

  return Object.assign({}, flight, {
    seatsSearched: pax,
    programMeta: programMeta,
    taxesUsd: taxesUsd,
    totalTaxesUsd: totalTaxesUsd,
    totalMiles: paths.totalMiles,
    existingAirlineMiles: paths.existingAirlineMiles,
    directBookable: paths.directBookable,
    transferPaths: paths.transferPaths,
    bestEffectivePoints: paths.bestEffectivePoints,
    bestPerSeatEffectivePoints: paths.bestPerSeatEffectivePoints,
    bestBonus: paths.bestBonus,
    walletSummary: paths.walletSummary,
    estimatedCashUsd: est.estimatedCashUsd,
    estimatedCpp: est.estimatedCpp,
    bookingUrl: programsData.buildAirlineBookingUrl(programId, flight.origin, flight.destination, departDate, flight.cabin, pax),
    seatsAeroUrl: flight.flight_ref ? ('https://seats.aero/i/' + encodeURIComponent(flight.flight_ref)) : 'https://seats.aero'
  });
}

/**
 * Aggregates enriched flights by departure date YYYY-MM-DD for calendar heatmaps and date price strips.
 */
function buildDailyPriceSummary(flights) {
  var days = {};
  var list = Array.isArray(flights) ? flights : [];

  for (var i = 0; i < list.length; i++) {
    var f = list[i];
    var dateKey = String(f.departs_at || '').slice(0, 10);
    if (!dateKey || dateKey.length !== 10) continue;

    if (!days[dateKey]) {
      days[dateKey] = {
        date: dateKey,
        minMiles: f.miles_price,
        minEffectivePoints: f.bestPerSeatEffectivePoints || f.miles_price,
        count: 0,
        nonstopCount: 0,
        byCabin: {}
      };
    }

    var day = days[dateKey];
    day.count += 1;
    if (f.stops === 0) day.nonstopCount += 1;

    if (f.miles_price > 0 && f.miles_price < day.minMiles) {
      day.minMiles = f.miles_price;
    }
    var effPts = f.bestPerSeatEffectivePoints || f.miles_price;
    if (effPts > 0 && effPts < day.minEffectivePoints) {
      day.minEffectivePoints = effPts;
    }

    var cab = f.cabin || 'economy';
    if (!day.byCabin[cab] || f.miles_price < day.byCabin[cab].minMiles) {
      day.byCabin[cab] = {
        minMiles: f.miles_price,
        minEffectivePoints: effPts,
        program: f.mileage_program,
        programShortName: f.programMeta ? f.programMeta.shortName : f.mileage_program,
        stops: f.stops,
        flight_ref: f.flight_ref
      };
    }
  }

  return days;
}

/**
 * Pure CPP formula matching Seats.aero standard: (cashFareUsd - taxesUsd) / points * 100
 */
function calculateCpp(cashFareUsd, taxesUsd, points) {
  var pts = Number(points);
  if (!pts || pts <= 0) return 0;
  var netValue = (Number(cashFareUsd) || 0) - (Number(taxesUsd) || 0);
  return Number(((netValue / pts) * 100).toFixed(2));
}

module.exports = {
  parseTaxesUsd: parseTaxesUsd,
  getEffectiveTransferOption: getEffectiveTransferOption,
  computeFlightTransferPaths: computeFlightTransferPaths,
  enrichFlight: enrichFlight,
  buildDailyPriceSummary: buildDailyPriceSummary,
  calculateCpp: calculateCpp
};
