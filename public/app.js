(function () {
  'use strict';

  var STORAGE_WALLET = 'pointpilot_wallet_v1';
  var STORAGE_API_KEY = 'pointpilot_seats_pro_key_v1';
  var STORAGE_THEME = 'pointpilot_theme_v1';

  var CORE_US_CARDS = ['chaseus', 'amexus', 'capitalone', 'citius', 'bilt', 'wellsfargo'];

  var state = {
    capabilities: null,
    programs: null,
    origins: [{ code: 'NYC', isMeta: true, label: 'New York City Area' }],
    destinations: [{ code: 'LON', isMeta: true, label: 'London Area' }],
    selectedCards: [],
    selectedAlliances: [],
    layout: 'table',
    activeDateFilter: null,
    lastSearchPayload: null,
    searchResults: [],
    searchTotal: 0,
    searchHasMore: false,
    searchNextOffset: null,
    dailyPrices: {},
    resultMode: 'live',
    distanceMiles: null,
    externalSearchLinks: [],
    liveRangeEnd: null,
    chartResults: [],
    wallet: loadWallet(),
    proApiKey: localStorage.getItem(STORAGE_API_KEY) || '',
    theme: localStorage.getItem(STORAGE_THEME) || 'light'
  };

  function loadWallet() {
    try {
      var raw = localStorage.getItem(STORAGE_WALLET);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            cards: parsed.cards || {},
            airlines: parsed.airlines || {}
          };
        }
      }
    } catch (e) {
      // Ignore corrupt storage
    }
    return { cards: {}, airlines: {} };
  }

  function saveWallet() {
    try {
      localStorage.setItem(STORAGE_WALLET, JSON.stringify(state.wallet));
    } catch (e) {
      // Ignore quota errors
    }
    updateWalletNavBadge();
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(n) {
    return (Number(n) || 0).toLocaleString('en-US');
  }

  function formatCompactPoints(n) {
    var num = Number(n) || 0;
    if (num >= 1000) {
      var k = num / 1000;
      return (k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)) + 'k';
    }
    return String(num);
  }

  function formatDuration(mins) {
    var m = Number(mins) || 0;
    if (!m) return '—';
    var h = Math.floor(m / 60);
    var rem = m % 60;
    return h + 'h ' + (rem < 10 ? '0' + rem : rem) + 'm';
  }

  function formatFreshness(minsOld) {
    var m = Number(minsOld);
    if (isNaN(m)) return '';
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    return Math.floor(h / 24) + 'd ago';
  }

  function formatDateDisplay(dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.slice(0, 10).split('-');
    if (parts.length !== 3) return dateStr;
    var dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' });
  }

  function addUtcDays(baseYmd, offsetDays) {
    var parts = baseYmd.split('-');
    var ms = Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + offsetDays);
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function todayUtcYmd() {
    var d = new Date();
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function apiFetch(url, options) {
    var opts = options || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (state.proApiKey) {
      headers['x-seats-api-key'] = state.proApiKey;
    }
    return fetch(url, Object.assign({}, opts, { headers: headers })).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var err = new Error(data.error || ('Request failed (' + res.status + ')'));
          err.code = data.code;
          err.details = data.details;
          throw err;
        }
        return data;
      });
    });
  }

  /* ==================== THEME & NAVIGATION ==================== */
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME, theme);
    var moon = document.getElementById('theme-icon-moon');
    var sun = document.getElementById('theme-icon-sun');
    if (theme === 'dark') {
      moon.hidden = true;
      sun.hidden = false;
    } else {
      moon.hidden = false;
      sun.hidden = true;
    }
  }

  function switchView(viewName) {
    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      if (t.getAttribute('data-view') === viewName) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    }
    var sections = document.querySelectorAll('.view-section');
    for (var j = 0; j < sections.length; j++) {
      var s = sections[j];
      s.hidden = s.id !== 'view-' + viewName;
      if (!s.hidden) {
        s.classList.add('active');
      } else {
        s.classList.remove('active');
      }
    }
  }

  function updateQuotaStatus(stats) {
    if (!stats) return;
    var quotaEl = document.getElementById('status-quota-text');
    if (quotaEl) {
      quotaEl.textContent = formatNumber(stats.requestsMade) + '/' + formatCompactPoints(stats.dailyLimit || 1000) + ' req';
    }
    var modeEl = document.getElementById('status-mode-text');
    if (modeEl) {
      modeEl.textContent = state.proApiKey ? 'Pro 365d Live' : 'Live 60d + 365d Free';
    }
  }

  /* ==================== AIRPORT TOKEN INPUTS & AUTOCOMPLETE ==================== */
  function isMetaCode(code) {
    if (!state.programs || !state.programs.metaCodes) return false;
    for (var i = 0; i < state.programs.metaCodes.length; i++) {
      if (state.programs.metaCodes[i].code === code) return true;
    }
    return false;
  }

  function renderTokens(type) {
    var listEl = document.getElementById(type === 'origin' ? 'origin-tokens' : 'dest-tokens');
    var items = type === 'origin' ? state.origins : state.destinations;
    listEl.innerHTML = items.map(function (item, idx) {
      var cls = item.isMeta ? 'airport-token is-meta' : 'airport-token';
      return '<span class="' + cls + '" title="' + escapeHtml(item.label || item.code) + '">' +
        '<span>' + escapeHtml(item.code) + '</span>' +
        '<button type="button" data-type="' + type + '" data-idx="' + idx + '" aria-label="Remove ' + escapeHtml(item.code) + '">×</button>' +
      '</span>';
    }).join('');

    var btns = listEl.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function (e) {
        e.stopPropagation();
        var t = this.getAttribute('data-type');
        var idx = Number(this.getAttribute('data-idx'));
        if (t === 'origin') {
          state.origins.splice(idx, 1);
          renderTokens('origin');
        } else {
          state.destinations.splice(idx, 1);
          renderTokens('dest');
        }
      });
    }
  }

  function addToken(type, code, isMeta, label) {
    var clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    var arr = type === 'origin' ? state.origins : state.destinations;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].code === clean) return;
    }
    arr.push({
      code: clean,
      isMeta: Boolean(isMeta || isMetaCode(clean)),
      label: label || clean
    });
    renderTokens(type);
  }

  function setupAutocomplete(type) {
    var input = document.getElementById(type === 'origin' ? 'origin-input' : 'dest-input');
    var box = document.getElementById(type === 'origin' ? 'origin-token-box' : 'dest-token-box');
    var dropdown = document.getElementById(type === 'origin' ? 'origin-dropdown' : 'dest-dropdown');
    var timer = null;

    box.addEventListener('click', function () {
      input.focus();
    });

    function showResults(query) {
      apiFetch('/api/airports?q=' + encodeURIComponent(query || '') + '&limit=12').then(function (data) {
        var html = '';
        if (data.meta_codes && data.meta_codes.length) {
          html += '<div class="ac-section-label">Metro &amp; Region Groups</div>';
          for (var i = 0; i < data.meta_codes.length; i++) {
            var m = data.meta_codes[i];
            var preview = (m.airports || []).slice(0, 6).join(', ') + ((m.airports && m.airports.length > 6) ? ' +' + (m.airports.length - 6) : '');
            html += '<button type="button" class="ac-item" data-code="' + escapeHtml(m.code) + '" data-meta="1" data-label="' + escapeHtml(m.label || m.code) + '">' +
              '<span class="ac-code meta">' + escapeHtml(m.code) + '</span>' +
              '<div class="ac-main"><div class="ac-title">' + escapeHtml(m.label || m.code) + '</div><div class="ac-sub">' + escapeHtml(preview) + '</div></div>' +
            '</button>';
          }
        }
        if (data.airports && data.airports.length) {
          html += '<div class="ac-section-label">Airports</div>';
          for (var j = 0; j < data.airports.length; j++) {
            var a = data.airports[j];
            var sub = [a.city, a.country].filter(Boolean).join(', ');
            html += '<button type="button" class="ac-item" data-code="' + escapeHtml(a.iata) + '" data-meta="0" data-label="' + escapeHtml(a.name) + '">' +
              '<span class="ac-code">' + escapeHtml(a.iata) + '</span>' +
              '<div class="ac-main"><div class="ac-title">' + escapeHtml(a.name) + '</div><div class="ac-sub">' + escapeHtml(sub) + '</div></div>' +
            '</button>';
          }
        }
        if (!html) {
          html = '<div class="ac-section-label">No matching airports found</div>';
        }
        dropdown.innerHTML = html;
        dropdown.hidden = false;

        var items = dropdown.querySelectorAll('.ac-item');
        for (var k = 0; k < items.length; k++) {
          items[k].addEventListener('click', function () {
            addToken(type, this.getAttribute('data-code'), this.getAttribute('data-meta') === '1', this.getAttribute('data-label'));
            input.value = '';
            dropdown.hidden = true;
          });
        }
      }).catch(function () {
        dropdown.hidden = true;
      });
    }

    input.addEventListener('focus', function () {
      showResults(input.value);
    });

    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        showResults(input.value);
      }, 180);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        var val = input.value.trim().toUpperCase().replace(/,/g, '');
        if (/^[A-Z]{3}$/.test(val)) {
          e.preventDefault();
          addToken(type, val, isMetaCode(val), val);
          input.value = '';
          dropdown.hidden = true;
        }
      } else if (e.key === 'Backspace' && !input.value) {
        var arr = type === 'origin' ? state.origins : state.destinations;
        if (arr.length) {
          arr.pop();
          renderTokens(type);
        }
      }
    });

    document.addEventListener('click', function (e) {
      if (!box.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.hidden = true;
      }
    });
  }

  /* ==================== INIT DATES & FILTERS ==================== */
  function getFreeLiveMaxDate() {
    if (state.capabilities && state.capabilities.freeLiveMaxDate) {
      return state.capabilities.freeLiveMaxDate;
    }
    return addUtcDays(todayUtcYmd(), 60);
  }

  function updateDateWindowHint() {
    var hintEl = document.getElementById('max-date-hint');
    if (!hintEl) return;
    if (state.proApiKey) {
      hintEl.textContent = 'Max 365d (Pro)';
      hintEl.className = 'hint-badge live-mode';
      return;
    }
    var endVal = document.getElementById('end-date').value;
    var liveMax = getFreeLiveMaxDate();
    if (!endVal || endVal <= liveMax) {
      hintEl.textContent = 'Live 60d';
      hintEl.className = 'hint-badge live-mode';
    } else {
      hintEl.textContent = '365d Chart + Live Links';
      hintEl.className = 'hint-badge chart-mode';
    }
  }

  function initDates() {
    var today = todayUtcYmd();
    var tomorrow = addUtcDays(today, 1);
    var defaultEnd = addUtcDays(tomorrow, 14);
    var max365 = (state.capabilities && state.capabilities.effectiveMaxDate) ? state.capabilities.effectiveMaxDate : addUtcDays(today, 365);

    var startEl = document.getElementById('start-date');
    var endEl = document.getElementById('end-date');
    startEl.min = today;
    startEl.max = max365;
    endEl.min = today;
    endEl.max = max365;
    if (!startEl.value) startEl.value = tomorrow;
    if (!endEl.value) endEl.value = defaultEnd > max365 ? max365 : defaultEnd;

    var expStart = document.getElementById('explore-start');
    var expEnd = document.getElementById('explore-end');
    expStart.min = today;
    expStart.max = max365;
    expEnd.min = today;
    expEnd.max = max365;
    if (!expStart.value) expStart.value = tomorrow;
    if (!expEnd.value) expEnd.value = addUtcDays(tomorrow, 21) > max365 ? max365 : addUtcDays(tomorrow, 21);

    updateDateWindowHint();
  }

  function renderCardFilterChips() {
    var wrap = document.getElementById('card-filter-chips');
    if (!state.programs) return;
    var cards = state.programs.cards;
    var bonuses = state.programs.activeBonuses || [];
    var bestBonusByCard = {};
    for (var i = 0; i < bonuses.length; i++) {
      var b = bonuses[i];
      if (!bestBonusByCard[b.cardId] || b.bonusPercent > bestBonusByCard[b.cardId]) {
        bestBonusByCard[b.cardId] = b.bonusPercent;
      }
    }

    wrap.innerHTML = CORE_US_CARDS.map(function (cid) {
      var c = cards[cid];
      if (!c) return '';
      var active = state.selectedCards.indexOf(cid) !== -1;
      var maxBonus = bestBonusByCard[cid];
      return '<button type="button" class="filter-chip card-chip' + (active ? ' active' : '') + '" data-card="' + escapeHtml(cid) + '">' +
        '<span class="chip-dot" style="background:' + escapeHtml(c.color) + '"></span>' +
        '<span>' + escapeHtml(c.shortName) + '</span>' +
        (maxBonus ? '<span class="bonus-mini-pill">+' + maxBonus + '%</span>' : '') +
      '</button>';
    }).join('');

    var chips = wrap.querySelectorAll('.card-chip');
    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener('click', function () {
        var cid = this.getAttribute('data-card');
        var idx = state.selectedCards.indexOf(cid);
        if (idx === -1) state.selectedCards.push(cid);
        else state.selectedCards.splice(idx, 1);
        renderCardFilterChips();
      });
    }
  }

  function populateProgramDropdown() {
    var sel = document.getElementById('program-filter-select');
    if (!state.programs) return;
    var airlines = state.programs.airlines;
    var keys = Object.keys(airlines).sort(function (a, b) {
      return airlines[a].name.localeCompare(airlines[b].name);
    });
    var html = '<option value="">All ' + keys.length + ' Programs</option>';
    for (var i = 0; i < keys.length; i++) {
      var p = airlines[keys[i]];
      html += '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + ' (' + escapeHtml(p.alliance) + ')</option>';
    }
    sel.innerHTML = html;
  }

  /* ==================== SEARCH EXECUTION & RENDERING ==================== */
  function buildSearchPayload(offsetOverride) {
    var origCodes = state.origins.map(function (o) { return o.code; });
    var destCodes = state.destinations.map(function (d) { return d.code; });

    var origInputVal = document.getElementById('origin-input').value.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(origInputVal) && origCodes.indexOf(origInputVal) === -1) {
      addToken('origin', origInputVal, isMetaCode(origInputVal), origInputVal);
      document.getElementById('origin-input').value = '';
      origCodes = state.origins.map(function (o) { return o.code; });
    }
    var destInputVal = document.getElementById('dest-input').value.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(destInputVal) && destCodes.indexOf(destInputVal) === -1) {
      addToken('dest', destInputVal, isMetaCode(destInputVal), destInputVal);
      document.getElementById('dest-input').value = '';
      destCodes = state.destinations.map(function (d) { return d.code; });
    }

    var progVal = document.getElementById('program-filter-select').value;
    var maxPts = Number(document.getElementById('max-points-input').value);
    var maxFeesUsd = Number(document.getElementById('max-fees-input').value);

    return {
      origins: origCodes,
      destinations: destCodes,
      start_date: document.getElementById('start-date').value,
      end_date: document.getElementById('end-date').value,
      cabin: document.getElementById('cabin-select').value || null,
      max_stops: Number(document.getElementById('stops-select').value),
      min_seats: Number(document.getElementById('seats-select').value) || 1,
      sort: document.getElementById('sort-select').value || 'effective_points',
      sort_direction: 'asc',
      transfer_partners: state.selectedCards.length ? state.selectedCards.slice() : null,
      alliances: state.selectedAlliances.length ? state.selectedAlliances.slice() : null,
      programs: progVal ? [progVal] : null,
      max_points: maxPts > 0 ? maxPts : null,
      max_fees: maxFeesUsd > 0 ? Math.round(maxFeesUsd * 100) : null,
      bookable_only: document.getElementById('bookable-only-toggle').checked,
      wallet: state.wallet,
      offset: offsetOverride || 0,
      max_results: 50
    };
  }

  function showSearchSkeleton() {
    var sec = document.getElementById('results-section');
    sec.hidden = false;
    document.getElementById('search-onboarding').hidden = true;
    document.getElementById('results-container').innerHTML =
      '<div class="skeleton-card"></div>' +
      '<div class="skeleton-card"></div>' +
      '<div class="skeleton-card"></div>' +
      '<div class="skeleton-card"></div>';
  }

  function runSearch(appendPage) {
    var alertEl = document.getElementById('search-alert');
    alertEl.hidden = true;

    var payload = appendPage && state.lastSearchPayload
      ? Object.assign({}, state.lastSearchPayload, { offset: state.searchNextOffset || 0 })
      : buildSearchPayload(0);

    if (!payload.origins.length || !payload.destinations.length) {
      alertEl.textContent = 'Please add at least one origin and one destination airport or region code.';
      alertEl.className = 'alert-banner error';
      alertEl.hidden = false;
      return;
    }

    var btn = document.getElementById('search-submit-btn');
    btn.disabled = true;
    btn.textContent = appendPage ? 'Loading...' : 'Searching...';
    if (!appendPage) {
      state.activeDateFilter = null;
      showSearchSkeleton();
    }

    apiFetch('/api/search', {
      method: 'POST',
      body: JSON.stringify(payload)
    }).then(function (data) {
      state.lastSearchPayload = payload;
      if (appendPage) {
        state.searchResults = state.searchResults.concat(data.flights || []);
      } else {
        state.searchResults = data.flights || [];
      }
      state.searchTotal = data.total || state.searchResults.length;
      state.searchHasMore = Boolean(data.has_more);
      state.searchNextOffset = data.next_offset;
      state.dailyPrices = mergeDailyPrices(state.dailyPrices, data.dailyPrices, appendPage);
      state.resultMode = data.resultMode || 'live';
      state.distanceMiles = data.distanceMiles || null;
      state.externalSearchLinks = data.externalSearchLinks || [];
      state.liveRangeEnd = data.liveRangeEnd || null;
      state.chartResults = data.chartResults || [];

      if (data.meta && data.meta.stats) {
        updateQuotaStatus(data.meta.stats);
      }

      document.getElementById('search-onboarding').hidden = true;
      document.getElementById('results-section').hidden = false;
      renderPlannerBanner();
      renderDateStrip();
      renderSearchResults();
    }).catch(function (err) {
      alertEl.textContent = err.message || 'Search failed. Please try again.';
      alertEl.className = 'alert-banner error';
      alertEl.hidden = false;
      if (!appendPage) {
        document.getElementById('results-section').hidden = true;
      }
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Search Awards';
    });
  }

  function mergeDailyPrices(existing, incoming, shouldMerge) {
    if (!shouldMerge) return incoming || {};
    var out = Object.assign({}, existing || {});
    var keys = Object.keys(incoming || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!out[k] || incoming[k].minEffectivePoints < out[k].minEffectivePoints) {
        out[k] = incoming[k];
      }
    }
    return out;
  }

  function renderPlannerBanner() {
    var banner = document.getElementById('planner-banner');
    var dateStripCard = document.getElementById('date-strip-card');

    if (state.resultMode === 'chart_365') {
      dateStripCard.hidden = true;
      banner.hidden = false;
      var distTxt = state.distanceMiles ? (' • ' + formatNumber(state.distanceMiles) + ' mi route') : '';
      var linksHtml = (state.externalSearchLinks || []).map(function (lnk) {
        return '<a class="ext-link-btn" href="' + escapeHtml(lnk.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(lnk.label) + ' ↗</a>';
      }).join('');

      banner.innerHTML =
        '<div class="planner-banner-top">' +
          '<div>' +
            '<div class="planner-banner-title"><span class="chart-saver-pill">365-Day Award Chart + Live Search Mode</span><span>Days 61–365 Free Planner' + escapeHtml(distTxt) + '</span></div>' +
            '<div class="planner-banner-desc">Free live Seats.aero seat counts cover the next 60 days (through ' + escapeHtml(getFreeLiveMaxDate()) + '). For 61–365 days out, PointPilot calculates real published saver award charts + live credit card transfer bonuses &amp; wallet math, with 1-click live airline search links below.</div>' +
          '</div>' +
          '<button type="button" class="ext-link-btn primary-action" id="open-top-airlines-btn">Open Top 3 Airlines ↗</button>' +
        '</div>' +
        '<div class="external-links-bar">' + linksHtml + '</div>';

      var topBtn = document.getElementById('open-top-airlines-btn');
      if (topBtn) {
        topBtn.addEventListener('click', function () {
          var list = getFilteredDisplayedFlights();
          var opened = {};
          var count = 0;
          for (var i = 0; i < list.length && count < 3; i++) {
            var prog = list[i].mileage_program;
            if (!opened[prog] && list[i].bookingUrl) {
              opened[prog] = true;
              window.open(list[i].bookingUrl, '_blank', 'noopener,noreferrer');
              count += 1;
            }
          }
        });
      }
      return;
    }

    if (state.resultMode === 'hybrid_split') {
      dateStripCard.hidden = false;
      banner.hidden = false;
      var splitLinks = (state.externalSearchLinks || []).slice(0, 3).map(function (lnk) {
        return '<a class="ext-link-btn" href="' + escapeHtml(lnk.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(lnk.label) + ' ↗</a>';
      }).join('');
      banner.innerHTML =
        '<div class="planner-banner-top">' +
          '<div>' +
            '<div class="planner-banner-title"><span class="chart-saver-pill">Hybrid Window</span><span>Live Seats.aero Data through ' + escapeHtml(state.liveRangeEnd || getFreeLiveMaxDate()) + '</span></div>' +
            '<div class="planner-banner-desc">Showing live seat inventory up to Day 60 below. Your range extends past Day 60 — use the +3m/+6m/+11m buttons or live search links for Day 61–365 dates (' + (state.chartResults ? state.chartResults.length : 0) + ' chart saver options available).</div>' +
          '</div>' +
        '</div>' +
        '<div class="external-links-bar">' + splitLinks + '</div>';
      return;
    }

    dateStripCard.hidden = false;
    banner.hidden = true;
    banner.innerHTML = '';
  }

  function renderDateStrip() {
    var stripEl = document.getElementById('date-strip-items');
    var clearBtn = document.getElementById('clear-date-filter-btn');
    clearBtn.hidden = !state.activeDateFilter;

    if (state.resultMode === 'chart_365') {
      return;
    }

    var dateKeys = Object.keys(state.dailyPrices || {}).sort();
    if (!dateKeys.length) {
      stripEl.innerHTML = '<span class="muted">No date summary available for current filter.</span>';
      return;
    }

    var minGlobal = Infinity;
    for (var i = 0; i < dateKeys.length; i++) {
      var val = state.dailyPrices[dateKeys[i]].minEffectivePoints;
      if (val < minGlobal) minGlobal = val;
    }

    stripEl.innerHTML = dateKeys.map(function (dt) {
      var info = state.dailyPrices[dt];
      var price = info.minEffectivePoints;
      var tier = '';
      if (price <= minGlobal * 1.15) tier = 'tier-great';
      else if (price <= minGlobal * 1.45) tier = 'tier-good';
      var isActive = state.activeDateFilter === dt;

      return '<button type="button" class="date-cell ' + tier + (isActive ? ' active' : '') + '" data-date="' + escapeHtml(dt) + '">' +
        '<span class="dc-day">' + escapeHtml(formatDateDisplay(dt)) + '</span>' +
        '<span class="dc-price tabular">' + escapeHtml(formatCompactPoints(price)) + '</span>' +
        '<span class="dc-day">' + info.count + ' flt</span>' +
      '</button>';
    }).join('');

    var cells = stripEl.querySelectorAll('.date-cell');
    for (var j = 0; j < cells.length; j++) {
      cells[j].addEventListener('click', function () {
        var clickedDate = this.getAttribute('data-date');
        state.activeDateFilter = (state.activeDateFilter === clickedDate) ? null : clickedDate;
        renderDateStrip();
        renderSearchResults();
      });
    }
  }

  function getFilteredDisplayedFlights() {
    if (!state.activeDateFilter) return state.searchResults;
    return state.searchResults.filter(function (f) {
      return String(f.departs_at || '').slice(0, 10) === state.activeDateFilter;
    });
  }

  function renderCardBadgesHtml(flight) {
    var paths = (flight.transferPaths || []).filter(function (p) { return p.region === 'US'; });
    if (!paths.length) return '<span class="muted" style="font-size:0.76rem">Direct miles only</span>';
    return '<div class="card-badges-wrap">' + paths.map(function (p) {
      var bonusTxt = p.bonusPercent ? (' +' + p.bonusPercent + '%') : '';
      return '<span class="card-mini-badge' + (p.bonusPercent ? ' has-bonus' : '') + '" style="background:' + escapeHtml(p.cardColor) + '" title="' + escapeHtml(p.cardName + ': ' + formatNumber(p.cardPointsRequired) + ' pts') + '">' +
        escapeHtml(p.cardShortName + bonusTxt) +
      '</span>';
    }).join('') + '</div>';
  }

  function renderWalletBadgeHtml(flight) {
    var ws = flight.walletSummary;
    if (!ws || !ws.hasWallet) return '';
    if (ws.isBookable) {
      return '<div class="wallet-badge ok">✓ ' + escapeHtml(ws.label) + '</div>';
    }
    return '<div class="wallet-badge no">' + escapeHtml(ws.label) + '</div>';
  }

  function renderSearchResults() {
    var flights = getFilteredDisplayedFlights();
    var summaryEl = document.getElementById('results-summary');
    var container = document.getElementById('results-container');
    var pagBar = document.getElementById('pagination-bar');

    var dateMsg = state.activeDateFilter ? (' on ' + formatDateDisplay(state.activeDateFilter)) : '';
    if (state.resultMode === 'chart_365') {
      summaryEl.innerHTML = 'Showing <strong>' + flights.length + '</strong> published saver chart options across <strong>16</strong> loyalty programs';
    } else {
      summaryEl.innerHTML = 'Showing <strong>' + flights.length + '</strong> of <strong>' + formatNumber(state.searchTotal) + '</strong> live award flights' + escapeHtml(dateMsg);
    }

    pagBar.hidden = !state.searchHasMore;

    if (!flights.length) {
      container.innerHTML = '<div class="card" style="text-align:center;padding:2.5rem 1rem;">' +
        '<h3>No matching award seats found</h3>' +
        '<p class="muted">Try expanding your date range, allowing 1+ stops, clearing the Wallet filter, or searching a nearby hub.</p>' +
      '</div>';
      return;
    }

    if (state.layout === 'table') {
      var rowsHtml = flights.map(function (f) {
        var depTime = String(f.departs_at || '').slice(11, 16);
        var arrTime = String(f.arrives_at || '').slice(11, 16);
        var depDate = String(f.departs_at || '').slice(0, 10);
        var arrDate = String(f.arrives_at || '').slice(0, 10);
        var plusDay = (arrDate && depDate && arrDate > depDate) ? ' +1' : '';
        var stopsTxt = f.stops === 0 ? 'Nonstop' : (f.stops + ' stop' + (f.stops > 1 ? 's' : ''));
        var aircraftTxt = (f.aircraft && f.aircraft[0]) ? f.aircraft[0] : '';
        var seatsTxt = f.remaining_seats ? (f.remaining_seats + ' left') : 'Available';
        var bonusHtml = f.bestBonus
          ? '<span class="bonus-call">' + formatCompactPoints(f.bestBonus.cardPointsRequired) + ' ' + escapeHtml(f.bestBonus.cardShortName) + ' (' + f.bestBonus.bonusPercent + '% bonus)</span>'
          : '';
        var seatsLabel = f.seatsSearched > 1 ? (' (' + f.seatsSearched + ' pax: ' + formatCompactPoints(f.totalMiles) + ')') : '';

        var col1Sub = f.isChartEstimate
          ? (escapeHtml(formatDateDisplay(depDate)) + ' • ' + formatNumber(f.distanceMiles || 0) + ' mi')
          : (escapeHtml(formatDateDisplay(depDate)) + ' • ' + escapeHtml(depTime) + ' – ' + escapeHtml(arrTime + plusDay));

        var col2Main = f.isChartEstimate ? escapeHtml(f.chartRule || 'Published Saver Chart') : escapeHtml(f.flights || 'Flight');
        var col2Sub = f.isChartEstimate
          ? escapeHtml(f.operatingHint || 'Alliance & Partner Awards')
          : (escapeHtml(stopsTxt) + ' • ' + escapeHtml(formatDuration(f.duration_minutes)) + (aircraftTxt ? ' • ' + escapeHtml(aircraftTxt) : ''));

        var col3Sub = f.isChartEstimate
          ? '<div class="route-sub"><span class="chart-saver-pill">Chart Saver</span></div>'
          : '<div class="route-sub"><span class="seats-pill">' + escapeHtml(seatsTxt) + '</span> <span class="muted">' + escapeHtml(formatFreshness(f.minutes_old)) + '</span></div>';

        var liveBtnHtml = f.isChartEstimate
          ? '<div><a class="live-search-mini-btn" href="' + escapeHtml(f.bookingUrl) + '" target="_blank" rel="noopener noreferrer">Search Live ↗</a></div>'
          : '';

        return '<tr class="flight-row" tabindex="0" role="button" data-ref="' + escapeHtml(f.flight_ref) + '">' +
          '<td>' +
            '<div class="route-main"><span>' + escapeHtml(f.origin) + ' → ' + escapeHtml(f.destination) + '</span></div>' +
            '<div class="route-sub tabular">' + col1Sub + '</div>' +
          '</td>' +
          '<td>' +
            '<div class="route-main" style="font-size:0.86rem">' + col2Main + '</div>' +
            '<div class="route-sub">' + col2Sub + '</div>' +
          '</td>' +
          '<td>' +
            '<span class="cabin-badge cabin-' + escapeHtml(f.cabin) + '">' + escapeHtml(f.cabin) + '</span>' +
            col3Sub +
          '</td>' +
          '<td>' +
            '<div class="program-pill"><span class="program-dot" style="background:' + escapeHtml(f.programMeta.color) + '"></span><span>' + escapeHtml(f.programMeta.shortName) + '</span></div>' +
            '<div class="route-sub">' + escapeHtml(f.programMeta.alliance) + '</div>' +
          '</td>' +
          '<td>' +
            '<div class="miles-cell">' +
              '<span class="miles-big tabular">' + formatNumber(f.miles_price) + ' pts' + escapeHtml(seatsLabel) + '</span>' +
              bonusHtml +
              '<span class="taxes-sub tabular">+ ' + escapeHtml(f.taxes || '$0.00') + '</span>' +
            '</div>' +
          '</td>' +
          '<td>' +
            renderCardBadgesHtml(f) +
            renderWalletBadgeHtml(f) +
            liveBtnHtml +
          '</td>' +
        '</tr>';
      }).join('');

      container.innerHTML = '<div class="results-table-wrap"><table class="flights-table">' +
        '<thead><tr>' +
          '<th>Route &amp; Schedule</th>' +
          '<th>Flight / Award Chart</th>' +
          '<th>Cabin &amp; Source</th>' +
          '<th>Loyalty Program</th>' +
          '<th>Points &amp; Taxes</th>' +
          '<th>Card Transfers &amp; Wallet</th>' +
        '</tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody>' +
      '</table></div>';
    } else {
      var cardsHtml = flights.map(function (f) {
        var depTime = String(f.departs_at || '').slice(11, 16);
        var arrTime = String(f.arrives_at || '').slice(11, 16);
        var depDate = String(f.departs_at || '').slice(0, 10);
        var stopsTxt = f.stops === 0 ? 'Nonstop' : (f.stops + ' stop' + (f.stops > 1 ? 's' : ''));
        var midHtml = f.isChartEstimate
          ? ('<span>' + escapeHtml(f.chartRule || 'Saver Chart') + '</span><span class="chart-saver-pill">Chart Saver</span>')
          : ('<span class="tabular"><strong>' + escapeHtml(depTime) + '</strong> – <strong>' + escapeHtml(arrTime) + '</strong></span>' +
             '<span>' + escapeHtml(stopsTxt) + ' • ' + escapeHtml(formatDuration(f.duration_minutes)) + '</span>' +
             '<span class="seats-pill">' + escapeHtml((f.remaining_seats || 1) + ' seats') + '</span>');

        return '<div class="flight-card" tabindex="0" role="button" data-ref="' + escapeHtml(f.flight_ref) + '">' +
          '<div class="fc-top">' +
            '<div>' +
              '<div class="route-main">' + escapeHtml(f.origin) + ' → ' + escapeHtml(f.destination) + ' <span class="cabin-badge cabin-' + escapeHtml(f.cabin) + '">' + escapeHtml(f.cabin) + '</span></div>' +
              '<div class="route-sub">' + escapeHtml(formatDateDisplay(depDate)) + ' • ' + escapeHtml(f.programMeta.name) + '</div>' +
            '</div>' +
            '<div class="fc-price-box">' +
              '<div class="miles-big tabular">' + formatNumber(f.miles_price) + ' pts</div>' +
              '<div class="taxes-sub tabular">+ ' + escapeHtml(f.taxes || '$0') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="fc-mid">' + midHtml + '</div>' +
          (f.bestBonus ? '<div class="bonus-call">Transfer Bonus: ' + formatNumber(f.bestBonus.cardPointsRequired) + ' ' + escapeHtml(f.bestBonus.cardShortName) + ' (' + f.bestBonus.bonusPercent + '% bonus)</div>' : '') +
          '<div class="fc-bottom">' +
            renderCardBadgesHtml(f) +
            renderWalletBadgeHtml(f) +
            (f.isChartEstimate ? '<a class="live-search-mini-btn" href="' + escapeHtml(f.bookingUrl) + '" target="_blank" rel="noopener noreferrer">Search Live ↗</a>' : '') +
          '</div>' +
        '</div>';
      }).join('');

      container.innerHTML = '<div class="flight-cards-grid">' + cardsHtml + '</div>';
    }

    var miniBtns = container.querySelectorAll('.live-search-mini-btn');
    for (var m = 0; m < miniBtns.length; m++) {
      miniBtns[m].addEventListener('click', function (e) {
        e.stopPropagation();
      });
    }

    var clickables = container.querySelectorAll('[data-ref]');
    for (var k = 0; k < clickables.length; k++) {
      clickables[k].addEventListener('click', function () {
        openFlightDetailModal(this.getAttribute('data-ref'));
      });
      clickables[k].addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFlightDetailModal(this.getAttribute('data-ref'));
        }
      });
    }
  }

  /* ==================== FLIGHT DETAIL MODAL ==================== */
  function openFlightDetailModal(flightRef) {
    var modal = document.getElementById('flight-modal');
    var body = document.getElementById('flight-modal-body');
    var titleEl = document.getElementById('modal-flight-title');
    var eyebrowEl = document.getElementById('modal-flight-eyebrow');

    modal.hidden = false;
    titleEl.textContent = 'Loading real-time flight segments...';
    eyebrowEl.textContent = 'Award Flight Itinerary';
    body.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div>';

    var seats = Number(document.getElementById('seats-select').value) || 1;
    var cachedMatch = state.searchResults.find(function (x) { return x.flight_ref === flightRef; });

    apiFetch('/api/flight/' + encodeURIComponent(flightRef) + '?seats=' + seats).then(function (data) {
      var f = data.flight || cachedMatch;
      if (!f) {
        body.innerHTML = '<p class="muted">Flight details unavailable.</p>';
        return;
      }

      // Re-run wallet check client-side against cachedMatch if server didn't receive wallet on GET
      var transferPaths = (cachedMatch && cachedMatch.transferPaths) ? cachedMatch.transferPaths : (f.transferPaths || []);
      var segments = data.segments || [];
      var isChart = Boolean(f.isChartEstimate || data.isChartEstimate);

      eyebrowEl.textContent = isChart
        ? (f.programMeta.name + ' • ' + f.cabin.toUpperCase() + ' • PUBLISHED SAVER CHART (' + formatNumber(f.distanceMiles || 0) + ' MI)')
        : (f.programMeta.name + ' • ' + f.cabin.toUpperCase() + ' • ' + (f.remaining_seats || 1) + ' SEAT(S) LEFT');
      titleEl.textContent = f.origin + ' → ' + f.destination + ' (' + formatNumber(f.miles_price) + ' pts + ' + (f.taxes || '$0') + ')';

      var segmentsSectionHtml = '';
      if (isChart) {
        segmentsSectionHtml =
          '<h4>Award Chart Rule &amp; Sweet Spot Strategy</h4>' +
          '<div class="segment-list">' +
            '<div class="segment-card">' +
              '<div>' +
                '<strong>' + escapeHtml(f.chartRule || 'Published Saver Award Chart') + '</strong>' +
                '<div class="route-sub">Eligible Carriers: ' + escapeHtml(f.operatingHint || f.programMeta.alliance) + '</div>' +
                (f.sweetSpotNote ? '<div class="route-sub" style="margin-top:0.35rem;color:var(--emerald);font-weight:600">Tip: ' + escapeHtml(f.sweetSpotNote) + '</div>' : '') +
              '</div>' +
              '<div><span class="chart-saver-pill">Chart Saver</span></div>' +
            '</div>' +
          '</div>';
      } else {
        var segmentsHtml = segments.map(function (seg, idx) {
          var am = (f.amenities && f.amenities[idx]) ? f.amenities[idx] : null;
          var amBadges = [];
          if (am && am.seat) amBadges.push('Seat: ' + am.seat);
          if (am && am.seat_pitch) amBadges.push('Pitch: ' + am.seat_pitch + '"');
          if (am && am.wifi) amBadges.push('Wi-Fi: ' + am.wifi);

          return '<div class="segment-card">' +
            '<div>' +
              '<strong>' + escapeHtml(seg.flight) + ' • ' + escapeHtml(seg.origin) + ' → ' + escapeHtml(seg.destination) + '</strong>' +
              '<div class="route-sub tabular">' + escapeHtml(seg.departs_at) + ' → ' + escapeHtml(seg.arrives_at) + ' (' + escapeHtml(formatDuration(seg.duration_minutes)) + ')</div>' +
              (seg.aircraft ? '<div class="route-sub">Aircraft: ' + escapeHtml(seg.aircraft) + (amBadges.length ? ' • ' + escapeHtml(amBadges.join(' • ')) : '') + '</div>' : '') +
            '</div>' +
            '<div><span class="cabin-badge cabin-' + escapeHtml(seg.cabin || f.cabin) + '">' + escapeHtml(seg.cabin || f.cabin) + '</span></div>' +
          '</div>';
        }).join('');
        segmentsSectionHtml = '<h4>Flight Segments</h4><div class="segment-list">' + (segmentsHtml || '<p class="muted">Segment breakdown unavailable.</p>') + '</div>';
      }

      var totalMiles = f.miles_price * seats;
      var airlineBal = Number(state.wallet.airlines[f.mileage_program]) || 0;
      var directOk = airlineBal >= totalMiles;

      var optRows = '<div class="transfer-opt-row ' + (directOk ? 'bookable' : '') + '">' +
        '<div>' +
          '<strong>Direct: ' + escapeHtml(f.programMeta.name) + '</strong>' +
          '<div class="route-sub">Wallet balance: ' + formatNumber(airlineBal) + ' miles</div>' +
        '</div>' +
        '<div style="text-align:right">' +
          '<strong class="tabular">' + formatNumber(totalMiles) + ' miles</strong>' +
          (directOk ? '<div class="bonus-call">✓ Bookable directly</div>' : '') +
        '</div>' +
      '</div>';

      optRows += transferPaths.map(function (tp) {
        var cardBal = Number(state.wallet.cards[tp.cardId]) || 0;
        var isOk = cardBal >= tp.cardPointsRequired;
        var ratioStr = '1:' + tp.effectiveRatio + (tp.bonusPercent ? (' (includes +' + tp.bonusPercent + '% bonus!)') : '');
        return '<div class="transfer-opt-row ' + (isOk ? 'bookable' : '') + '">' +
          '<div>' +
            '<div class="program-pill"><span class="program-dot" style="background:' + escapeHtml(tp.cardColor) + '"></span><strong>' + escapeHtml(tp.cardName) + '</strong></div>' +
            '<div class="route-sub">Ratio ' + escapeHtml(ratioStr) + (tp.bonusEndDate ? ' • Ends ' + escapeHtml(tp.bonusEndDate.slice(0, 10)) : '') + ' • Wallet: ' + formatNumber(cardBal) + ' pts</div>' +
          '</div>' +
          '<div style="text-align:right">' +
            '<strong class="tabular">' + formatNumber(tp.cardPointsRequired) + ' card pts</strong>' +
            (tp.pointsSavedByBonus ? '<div class="bonus-call">Saves ' + formatNumber(tp.pointsSavedByBonus) + ' pts</div>' : '') +
            (isOk ? '<div class="wallet-badge ok">✓ Covered by Wallet</div>' : '') +
          '</div>' +
        '</div>';
      }).join('');

      var defaultCash = f.estimatedCashUsd || 1200;
      var effPtsPerSeat = f.bestPerSeatEffectivePoints || f.miles_price || 1;
      var initCpp = (((defaultCash - (f.taxesUsd || 0)) / effPtsPerSeat) * 100).toFixed(2);

      var gfLink = (data.externalSearchLinks && data.externalSearchLinks[0])
        ? data.externalSearchLinks[0].url
        : ('https://www.google.com/travel/flights?q=' + encodeURIComponent('Flights from ' + f.origin + ' to ' + f.destination + ' on ' + String(f.departs_at || '').slice(0, 10) + ' oneway'));

      var modalBannerText = isChart
        ? escapeHtml(data.warning)
        : (escapeHtml(data.warning) + ' (Cached ' + escapeHtml(formatFreshness(f.minutes_old)) + ')');

      var ctaHtml = isChart
        ? ('<a class="btn-primary" href="' + escapeHtml(f.bookingUrl) + '" target="_blank" rel="noopener noreferrer">Search Live on ' + escapeHtml(f.programMeta.shortName) + ' ↗</a>' +
           '<a class="btn-secondary" href="' + escapeHtml(gfLink) + '" target="_blank" rel="noopener noreferrer">Check Cash Fare on Google Flights ↗</a>')
        : ('<a class="btn-primary" href="' + escapeHtml(data.url || f.seatsAeroUrl) + '" target="_blank" rel="noopener noreferrer">Open Seats.aero Booking Guide ↗</a>' +
           '<a class="btn-secondary" href="' + escapeHtml(f.bookingUrl) + '" target="_blank" rel="noopener noreferrer">Search on ' + escapeHtml(f.programMeta.shortName) + ' Website ↗</a>');

      body.innerHTML =
        '<div class="alert-banner" style="margin-bottom:0.85rem">' + modalBannerText + '</div>' +
        segmentsSectionHtml +
        '<h4>Ways to Book &amp; Transfer Optimizer (' + seats + ' Passenger' + (seats > 1 ? 's' : '') + ')</h4>' +
        '<div class="transfer-optimizer-list">' + optRows + '</div>' +
        '<h4>Cents-Per-Point (CPP) Value Calculator</h4>' +
        '<div class="cpp-box">' +
          '<div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap">' +
            '<label for="cpp-cash-input" style="font-size:0.85rem;font-weight:600">Cash Ticket Price ($ USD):</label>' +
            '<input type="number" id="cpp-cash-input" class="mini-input tabular" value="' + escapeHtml(defaultCash) + '" min="50" step="25" />' +
            '<span class="muted" style="font-size:0.82rem">Taxes: ' + escapeHtml(f.taxes || '$0') + ' • Best pts: ' + formatNumber(effPtsPerSeat) + '</span>' +
          '</div>' +
          '<div id="cpp-result-badge" class="bonus-call" style="font-size:0.95rem;padding:0.35rem 0.75rem">' + initCpp + '¢ / point</div>' +
        '</div>' +
        '<div class="modal-cta-row">' + ctaHtml + '</div>';

      var cppInput = document.getElementById('cpp-cash-input');
      var cppBadge = document.getElementById('cpp-result-badge');
      function updateCpp() {
        var cash = Number(cppInput.value) || 0;
        var cpp = (((cash - (f.taxesUsd || 0)) / effPtsPerSeat) * 100);
        var rating = cpp >= 2.5 ? 'Exceptional' : (cpp >= 1.8 ? 'Great' : (cpp >= 1.3 ? 'Good' : 'Low'));
        cppBadge.textContent = cpp.toFixed(2) + '¢ / point (' + rating + ')';
      }
      cppInput.addEventListener('input', updateCpp);
      updateCpp();
    }).catch(function (err) {
      body.innerHTML = '<div class="alert-banner error">' + escapeHtml(err.message || 'Could not load flight details.') + '</div>';
    });
  }

  /* ==================== FULL CALENDAR HEATMAP MODAL ==================== */
  function openFullCalendarModal(originCodes, destCodes, label) {
    var modal = document.getElementById('calendar-modal');
    var body = document.getElementById('calendar-modal-body');
    var titleEl = document.getElementById('modal-cal-title');

    var startDate = document.getElementById('start-date').value || addUtcDays(todayUtcYmd(), 1);
    var endDate = document.getElementById('end-date').value || addUtcDays(startDate, 30);

    modal.hidden = false;
    titleEl.textContent = label + ' (' + startDate + ' → ' + endDate + ')';
    body.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div>';

    apiFetch('/api/calendar', {
      method: 'POST',
      body: JSON.stringify({
        origins: originCodes,
        destinations: destCodes,
        start_date: startDate,
        end_date: endDate,
        cabin: document.getElementById('cabin-select').value || null,
        max_stops: Number(document.getElementById('stops-select').value),
        min_seats: Number(document.getElementById('seats-select').value) || 1,
        transfer_partners: state.selectedCards.length ? state.selectedCards : null,
        wallet: state.wallet
      })
    }).then(function (data) {
      updateQuotaStatus(data.stats);
      if (data.resultMode === 'chart_365') {
        var sum = data.chartSummary || {};
        var sumRows = ['economy', 'premium', 'business', 'first'].map(function (c) {
          var item = sum[c];
          if (!item) return '';
          return '<div class="transfer-opt-row">' +
            '<div><span class="cabin-badge cabin-' + c + '">' + c + '</span> <strong>' + escapeHtml(item.programShortName) + '</strong></div>' +
            '<div style="display:flex;align-items:center;gap:0.75rem"><strong class="tabular">' + formatNumber(item.effectivePoints) + ' pts</strong>' +
            '<a class="live-search-mini-btn" style="margin-top:0" href="' + escapeHtml(item.bookingUrl) + '" target="_blank" rel="noopener noreferrer">Search Live ↗</a></div>' +
          '</div>';
        }).join('');
        var extBtns = (data.externalSearchLinks || []).map(function (l) {
          return '<a class="ext-link-btn" href="' + escapeHtml(l.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(l.label) + ' ↗</a>';
        }).join('');
        body.innerHTML =
          '<div class="alert-banner">' + escapeHtml(data.message || 'Published Saver Award Chart Summary for Days 61–365.') + '</div>' +
          '<div class="transfer-optimizer-list">' + (sumRows || '<p class="muted">No chart data available.</p>') + '</div>' +
          '<div class="external-links-bar">' + extBtns + '</div>';
        return;
      }

      var daysMap = data.days || {};
      var keys = Object.keys(daysMap).sort();
      if (!keys.length) {
        body.innerHTML = '<p class="muted">No award flights found in this date window.</p>';
        return;
      }

      var minGlobal = Infinity;
      for (var i = 0; i < keys.length; i++) {
        if (daysMap[keys[i]].minEffectivePoints < minGlobal) minGlobal = daysMap[keys[i]].minEffectivePoints;
      }

      // Build sequential day grid from startDate to endDate
      var cur = startDate;
      var firstParts = cur.split('-');
      var firstDow = new Date(Date.UTC(Number(firstParts[0]), Number(firstParts[1]) - 1, Number(firstParts[2]))).getUTCDay();

      var weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      var gridHtml = weekdays.map(function (w) {
        return '<div class="cal-weekday">' + w + '</div>';
      }).join('');

      for (var pad = 0; pad < firstDow; pad++) {
        gridHtml += '<div class="cal-day empty"></div>';
      }

      var guard = 0;
      while (cur <= endDate && guard < 65) {
        guard += 1;
        var info = daysMap[cur];
        var cls = 'cal-day';
        var inner = '<span style="font-size:0.74rem;font-weight:700">' + escapeHtml(cur.slice(5)) + '</span>';
        if (info) {
          var tier = info.minEffectivePoints <= minGlobal * 1.15 ? 'tier-great' : (info.minEffectivePoints <= minGlobal * 1.45 ? 'tier-good' : '');
          cls += ' has-data ' + tier;
          inner += '<strong class="tabular" style="font-size:0.9rem">' + escapeHtml(formatCompactPoints(info.minEffectivePoints)) + '</strong>' +
            '<span class="muted" style="font-size:0.68rem">' + info.count + ' flt</span>';
        } else {
          inner += '<span class="muted" style="font-size:0.74rem">—</span>';
        }
        gridHtml += '<button type="button" class="' + cls + '" data-cal-date="' + escapeHtml(cur) + '">' + inner + '</button>';
        cur = addUtcDays(cur, 1);
      }

      body.innerHTML =
        '<p class="muted" style="margin-top:0">Scanned <strong>' + data.totalFlightsScanned + '</strong> real award results. Click any highlighted date to jump straight to those flights.</p>' +
        '<div class="calendar-grid">' + gridHtml + '</div>';

      var calBtns = body.querySelectorAll('.cal-day.has-data');
      for (var j = 0; j < calBtns.length; j++) {
        calBtns[j].addEventListener('click', function () {
          var dt = this.getAttribute('data-cal-date');
          modal.hidden = true;
          state.activeDateFilter = dt;
          if (state.lastSearchPayload && state.searchResults.length) {
            renderDateStrip();
            renderSearchResults();
            switchView('search');
          } else {
            document.getElementById('start-date').value = dt;
            document.getElementById('end-date').value = dt;
            switchView('search');
            runSearch(false);
          }
        });
      }
    }).catch(function (err) {
      body.innerHTML = '<div class="alert-banner error">' + escapeHtml(err.message) + '</div>';
    });
  }

  /* ==================== EXPLORE REGION DEALS ==================== */
  function runExplore() {
    var alertEl = document.getElementById('explore-alert');
    var expBanner = document.getElementById('explore-planner-banner');
    var grid = document.getElementById('explore-results-grid');
    var btn = document.getElementById('explore-submit-btn');
    alertEl.hidden = true;
    expBanner.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Scanning...';
    grid.innerHTML = '<div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div>';

    var origin = document.getElementById('explore-origin').value;
    var region = document.getElementById('explore-region').value;
    var card = document.getElementById('explore-card').value;

    apiFetch('/api/explore', {
      method: 'POST',
      body: JSON.stringify({
        origins: [origin],
        regionCode: region,
        start_date: document.getElementById('explore-start').value,
        end_date: document.getElementById('explore-end').value,
        cabin: document.getElementById('explore-cabin').value || null,
        max_stops: Number(document.getElementById('explore-stops').value),
        transfer_partners: card ? [card] : null,
        wallet: state.wallet
      })
    }).then(function (data) {
      updateQuotaStatus(data.stats);
      var isChartExplore = data.resultMode === 'chart_365';
      if (isChartExplore) {
        expBanner.hidden = false;
        expBanner.innerHTML =
          '<div class="planner-banner-top">' +
            '<div>' +
              '<div class="planner-banner-title"><span class="chart-saver-pill">365-Day Award Chart Guide</span><span>Explore Destinations 61–365 Days Out</span></div>' +
              '<div class="planner-banner-desc">Showing published saver award chart floors &amp; live credit card transfer bonuses for each hub. Click <strong>Inspect Flights</strong> on any city to view all 16 loyalty programs and launch live airline searches.</div>' +
            '</div>' +
          '</div>';
      } else if (data.resultMode === 'hybrid_split') {
        expBanner.hidden = false;
        expBanner.innerHTML =
          '<div class="planner-banner-top"><div>' +
            '<div class="planner-banner-title"><span class="chart-saver-pill">Live 60d Window</span><span>Showing live Seats.aero availability through ' + escapeHtml(data.liveRangeEnd || getFreeLiveMaxDate()) + '</span></div>' +
            '<div class="planner-banner-desc">Set start date past ' + escapeHtml(getFreeLiveMaxDate()) + ' to browse 365-day award chart deals across all hubs.</div>' +
          '</div></div>';
      }

      var dests = data.destinations || [];
      if (!dests.length) {
        grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;padding:2rem;"><h3>No award availability found</h3><p class="muted">Try widening the date range or selecting "Any Stops".</p></div>';
        return;
      }

      grid.innerHTML = dests.map(function (d) {
        var cabins = ['economy', 'premium', 'business', 'first'];
        var cabHtml = cabins.map(function (c) {
          var info = d.cabins[c];
          if (!info) {
            return '<div class="cabin-price-cell empty"><div class="cpc-label">' + c + '</div><div class="cpc-val">—</div></div>';
          }
          return '<div class="cabin-price-cell">' +
            '<div class="cpc-label">' + c + '</div>' +
            '<div class="cpc-val tabular">' + escapeHtml(formatCompactPoints(info.effectivePoints)) + ' pts</div>' +
            '<div class="cpc-prog">' + escapeHtml(info.programShortName) + ' • ' + escapeHtml(info.date.slice(5)) + '</div>' +
          '</div>';
        }).join('');

        var badges = (d.transferCards || []).slice(0, 5).map(function (c) {
          return '<span class="card-mini-badge" style="background:' + escapeHtml(c.cardColor) + '">' + escapeHtml(c.cardShortName) + '</span>';
        }).join('');

        var subline = d.isChartEstimate
          ? (escapeHtml(d.country || d.airportName) + ' • ' + formatNumber(d.distanceMiles || 0) + ' mi • <span class="chart-saver-pill">Chart Saver</span>')
          : (escapeHtml(d.country || d.airportName) + ' • ' + d.flightCount + ' flights (' + d.nonstopCount + ' nonstop)');

        return '<div class="explore-card">' +
          '<div class="explore-card-head">' +
            '<div>' +
              '<div class="explore-iata">' + escapeHtml(d.destination) + ' <span class="explore-city">' + escapeHtml(d.city) + '</span></div>' +
              '<div class="route-sub">' + subline + '</div>' +
            '</div>' +
            '<div style="text-align:right">' +
              '<div class="miles-big tabular">' + escapeHtml(formatCompactPoints(d.lowestEffectivePoints)) + '</div>' +
              '<div class="route-sub">from pts</div>' +
            '</div>' +
          '</div>' +
          '<div class="cabin-price-grid">' + cabHtml + '</div>' +
          '<div class="card-badges-wrap">' + badges + '</div>' +
          '<div class="explore-card-actions">' +
            '<button type="button" class="btn-primary btn-sm explore-inspect-btn" data-orig="' + escapeHtml(origin) + '" data-dest="' + escapeHtml(d.destination) + '">Inspect Flights</button>' +
            '<button type="button" class="btn-secondary btn-sm explore-cal-btn" data-orig="' + escapeHtml(origin) + '" data-dest="' + escapeHtml(d.destination) + '" data-city="' + escapeHtml(d.city) + '">Calendar</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var inspectBtns = grid.querySelectorAll('.explore-inspect-btn');
      for (var i = 0; i < inspectBtns.length; i++) {
        inspectBtns[i].addEventListener('click', function () {
          var o = this.getAttribute('data-orig');
          var dest = this.getAttribute('data-dest');
          state.origins = [{ code: o, isMeta: isMetaCode(o), label: o }];
          state.destinations = [{ code: dest, isMeta: false, label: dest }];
          renderTokens('origin');
          renderTokens('dest');
          document.getElementById('start-date').value = document.getElementById('explore-start').value;
          document.getElementById('end-date').value = document.getElementById('explore-end').value;
          document.getElementById('cabin-select').value = document.getElementById('explore-cabin').value;
          document.getElementById('stops-select').value = document.getElementById('explore-stops').value;
          switchView('search');
          runSearch(false);
        });
      }

      var calBtns = grid.querySelectorAll('.explore-cal-btn');
      for (var j = 0; j < calBtns.length; j++) {
        calBtns[j].addEventListener('click', function () {
          var o = this.getAttribute('data-orig');
          var dest = this.getAttribute('data-dest');
          var city = this.getAttribute('data-city');
          openFullCalendarModal([o], [dest], o + ' → ' + dest + ' (' + city + ')');
        });
      }
    }).catch(function (err) {
      alertEl.textContent = err.message || 'Explore failed.';
      alertEl.className = 'alert-banner error';
      alertEl.hidden = false;
      grid.innerHTML = '';
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = 'Explore Deals';
    });
  }

  /* ==================== TRANSFER PARTNERS, BONUSES & CALCULATOR ==================== */
  function renderTransfersView() {
    if (!state.programs) return;
    var bonuses = state.programs.activeBonuses || [];
    var navBadge = document.getElementById('nav-bonus-count');
    navBadge.textContent = String(bonuses.length);
    navBadge.hidden = bonuses.length === 0;

    var sourceBadge = document.getElementById('transfer-source-badge');
    sourceBadge.textContent = state.programs.transferMatrix.source === 'seats.aero-live'
      ? 'Synced Live from Seats.aero'
      : 'Reference Data';

    var bonusesGrid = document.getElementById('active-bonuses-grid');
    if (!bonuses.length) {
      bonusesGrid.innerHTML = '<p class="muted">No active public transfer bonuses reported right now. Check back soon!</p>';
    } else {
      bonusesGrid.innerHTML = bonuses.map(function (b) {
        return '<div class="bonus-card">' +
          '<div class="bonus-card-top">' +
            '<span class="card-mini-badge" style="background:' + escapeHtml(b.cardColor) + '">' + escapeHtml(b.cardShortName) + '</span>' +
            '<span class="bonus-pct-pill">+' + b.bonusPercent + '% Bonus</span>' +
          '</div>' +
          '<div><strong>' + escapeHtml(b.cardName) + ' → ' + escapeHtml(b.airlineName) + '</strong></div>' +
          '<div class="route-sub">Boosted Ratio: <strong>1 : ' + b.bonusRatio + '</strong> (Base 1:' + b.baseRatio + ') • Ends ' + escapeHtml(String(b.endDate || '').slice(0, 10)) + '</div>' +
          '<button type="button" class="btn-secondary btn-sm bonus-search-btn" data-card="' + escapeHtml(b.cardId) + '" data-airline="' + escapeHtml(b.airlineId) + '">Search Flights with Bonus</button>' +
        '</div>';
      }).join('');

      var bBtns = bonusesGrid.querySelectorAll('.bonus-search-btn');
      for (var i = 0; i < bBtns.length; i++) {
        bBtns[i].addEventListener('click', function () {
          var cid = this.getAttribute('data-card');
          var aid = this.getAttribute('data-airline');
          state.selectedCards = [cid];
          renderCardFilterChips();
          document.getElementById('program-filter-select').value = aid;
          switchView('search');
          runSearch(false);
        });
      }
    }

    initTransferCalculator();
    renderTransferMatrix('');
  }

  function initTransferCalculator() {
    var cardSel = document.getElementById('calc-card');
    var airlineSel = document.getElementById('calc-airline');
    var dirSel = document.getElementById('calc-direction');
    var amtInput = document.getElementById('calc-amount');

    var cards = state.programs.cards;
    cardSel.innerHTML = CORE_US_CARDS.map(function (cid) {
      return '<option value="' + escapeHtml(cid) + '">' + escapeHtml(cards[cid].name) + '</option>';
    }).join('');

    function populatePartnersForCard() {
      var cid = cardSel.value;
      var list = state.programs.transferMatrix.byCard[cid] || [];
      airlineSel.innerHTML = list.map(function (p) {
        var hasBonus = p.bonuses && p.bonuses.length;
        return '<option value="' + escapeHtml(p.mileage_program) + '">' + escapeHtml(p.friendly_name) + (hasBonus ? ' ★ BONUS' : '') + '</option>';
      }).join('');
      updateCalcOutput();
    }

    function updateCalcOutput() {
      var cid = cardSel.value;
      var aid = airlineSel.value;
      var dir = dirSel.value;
      var amt = Math.max(Number(amtInput.value) || 0, 0);
      var outEl = document.getElementById('calc-output');

      var list = state.programs.transferMatrix.byCard[cid] || [];
      var partner = list.find(function (p) { return p.mileage_program === aid; });
      if (!partner) {
        outEl.innerHTML = '<span class="muted">Select a valid partner pair.</span>';
        return;
      }

      var baseRatio = Number((Number(partner.base_ratio) || 1).toFixed(4));
      var effRatio = baseRatio;
      var bonusPct = 0;
      if (partner.bonuses && partner.bonuses.length) {
        effRatio = Number((Number(partner.bonuses[0].ratio) || baseRatio).toFixed(4));
        bonusPct = Number(partner.bonuses[0].bonus_percent) || 0;
      }

      if (dir === 'from_card') {
        var milesReceived = Math.floor(amt * effRatio);
        var baseMiles = Math.floor(amt * baseRatio);
        outEl.innerHTML =
          '<div><span class="muted">Effective Ratio:</span> <strong>1 : ' + effRatio + '</strong>' + (bonusPct ? ' <span class="bonus-call">+' + bonusPct + '% Active Bonus</span>' : '') + '</div>' +
          '<div style="text-align:right"><div class="miles-big tabular">' + formatNumber(milesReceived) + ' ' + escapeHtml(partner.friendly_name) + ' miles</div>' +
          (bonusPct ? '<div class="route-sub">+' + formatNumber(milesReceived - baseMiles) + ' extra bonus miles</div>' : '') + '</div>';
      } else {
        var cardNeeded = Math.ceil(amt / effRatio);
        var baseNeeded = Math.ceil(amt / baseRatio);
        outEl.innerHTML =
          '<div><span class="muted">Effective Ratio:</span> <strong>1 : ' + effRatio + '</strong>' + (bonusPct ? ' <span class="bonus-call">+' + bonusPct + '% Active Bonus</span>' : '') + '</div>' +
          '<div style="text-align:right"><div class="miles-big tabular">' + formatNumber(cardNeeded) + ' ' + escapeHtml(cards[cid].shortName) + ' points needed</div>' +
          (bonusPct ? '<div class="route-sub">Saves ' + formatNumber(baseNeeded - cardNeeded) + ' card points</div>' : '') + '</div>';
      }
    }

    cardSel.addEventListener('change', populatePartnersForCard);
    airlineSel.addEventListener('change', updateCalcOutput);
    dirSel.addEventListener('change', updateCalcOutput);
    amtInput.addEventListener('input', updateCalcOutput);

    populatePartnersForCard();
  }

  function renderTransferMatrix(filterStr) {
    if (!state.programs) return;
    var table = document.getElementById('transfer-matrix-table');
    var q = String(filterStr || '').trim().toLowerCase();
    var byAirline = state.programs.transferMatrix.byAirline || {};
    var airlines = state.programs.airlines;
    var cards = state.programs.cards;

    var airlineKeys = Object.keys(byAirline).sort(function (a, b) {
      var nameA = airlines[a] ? airlines[a].name : a;
      var nameB = airlines[b] ? airlines[b].name : b;
      return nameA.localeCompare(nameB);
    }).filter(function (aid) {
      if (!q) return true;
      var meta = airlines[aid];
      var text = (meta ? (meta.name + ' ' + meta.alliance) : aid).toLowerCase();
      return text.indexOf(q) !== -1;
    });

    var headHtml = '<thead><tr><th>Airline Program</th><th>Alliance</th>' +
      CORE_US_CARDS.map(function (cid) {
        return '<th>' + escapeHtml(cards[cid].shortName) + '</th>';
      }).join('') +
      '</tr></thead>';

    var bodyHtml = airlineKeys.map(function (aid) {
      var meta = airlines[aid] || { name: aid, alliance: 'Independent', color: '#475569' };
      var partners = byAirline[aid] || [];
      var cells = CORE_US_CARDS.map(function (cid) {
        var match = partners.find(function (p) { return p.program === cid; });
        if (!match) return '<td class="muted">—</td>';
        var hasBonus = match.bonuses && match.bonuses.length > 0;
        var ratio = Number((Number(hasBonus ? match.bonuses[0].ratio : match.base_ratio) || 1).toFixed(4));
        var cls = hasBonus ? 'ratio-btn boosted' : 'ratio-btn';
        return '<td><button type="button" class="' + cls + '" data-card="' + escapeHtml(cid) + '" data-airline="' + escapeHtml(aid) + '" title="Search flights with ' + escapeHtml(cards[cid].shortName) + '">' +
          '1:' + ratio + (hasBonus ? ' 🔥' : '') +
        '</button></td>';
      }).join('');

      return '<tr>' +
        '<td><div class="program-pill"><span class="program-dot" style="background:' + escapeHtml(meta.color) + '"></span><span>' + escapeHtml(meta.name) + '</span></div></td>' +
        '<td class="muted">' + escapeHtml(meta.alliance) + '</td>' +
        cells +
      '</tr>';
    }).join('');

    table.innerHTML = headHtml + '<tbody>' + bodyHtml + '</tbody>';

    var ratioBtns = table.querySelectorAll('.ratio-btn');
    for (var i = 0; i < ratioBtns.length; i++) {
      ratioBtns[i].addEventListener('click', function () {
        var cid = this.getAttribute('data-card');
        var aid = this.getAttribute('data-airline');
        state.selectedCards = [cid];
        renderCardFilterChips();
        document.getElementById('program-filter-select').value = aid;
        switchView('search');
        runSearch(false);
      });
    }
  }

  /* ==================== MY POINTS WALLET ==================== */
  function updateWalletNavBadge() {
    var total = 0;
    var k;
    for (k in state.wallet.cards) total += Number(state.wallet.cards[k]) || 0;
    for (k in state.wallet.airlines) total += Number(state.wallet.airlines[k]) || 0;
    document.getElementById('nav-wallet-total').textContent = formatCompactPoints(total);
  }

  function updateWalletSummary() {
    var cardsSum = 0;
    var airlinesSum = 0;
    var estValue = 0;
    var cardsMeta = state.programs ? state.programs.cards : {};
    var airMeta = state.programs ? state.programs.airlines : {};

    var k;
    for (k in state.wallet.cards) {
      var cv = Number(state.wallet.cards[k]) || 0;
      cardsSum += cv;
      var cppC = (cardsMeta[k] && cardsMeta[k].defaultCpp) ? cardsMeta[k].defaultCpp : 1.8;
      estValue += (cv * cppC) / 100;
    }
    for (k in state.wallet.airlines) {
      var av = Number(state.wallet.airlines[k]) || 0;
      airlinesSum += av;
      var cppA = (airMeta[k] && airMeta[k].cppBenchmark) ? airMeta[k].cppBenchmark : 1.4;
      estValue += (av * cppA) / 100;
    }

    document.getElementById('wallet-cards-sum').textContent = formatNumber(cardsSum);
    document.getElementById('wallet-airlines-sum').textContent = formatNumber(airlinesSum);
    document.getElementById('wallet-est-value').textContent = '$' + formatNumber(Math.round(estValue));
    updateWalletNavBadge();
  }

  function renderWalletEditor() {
    if (!state.programs) return;
    var cardsList = document.getElementById('wallet-cards-list');
    var airlinesList = document.getElementById('wallet-airlines-list');

    var cardIds = CORE_US_CARDS.concat(['rove', 'usbank']);
    cardsList.innerHTML = cardIds.map(function (cid) {
      var c = state.programs.cards[cid];
      if (!c) return '';
      var val = Number(state.wallet.cards[cid]) || '';
      return '<div class="wallet-row">' +
        '<div class="wallet-row-info">' +
          '<span class="program-dot" style="background:' + escapeHtml(c.color) + '"></span>' +
          '<div><div class="wallet-row-name">' + escapeHtml(c.name) + '</div><div class="wallet-row-sub">' + escapeHtml((c.popularCards || []).slice(0, 2).join(', ')) + '</div></div>' +
        '</div>' +
        '<input type="number" class="control-input tabular wallet-card-input" data-id="' + escapeHtml(cid) + '" value="' + escapeHtml(val) + '" placeholder="0" min="0" step="1000" />' +
      '</div>';
    }).join('');

    var featuredAirlines = ['united', 'aeroplan', 'american', 'alaska', 'delta', 'flyingblue', 'british', 'virginatlantic', 'qatar', 'iberia', 'lifemiles', 'singapore', 'emirates', 'etihad', 'turkish', 'jetblue', 'asiamiles', 'jal', 'qantas', 'finnair'];
    airlinesList.innerHTML = featuredAirlines.map(function (aid) {
      var a = state.programs.airlines[aid];
      if (!a) return '';
      var val = Number(state.wallet.airlines[aid]) || '';
      return '<div class="wallet-row">' +
        '<div class="wallet-row-info">' +
          '<span class="program-dot" style="background:' + escapeHtml(a.color) + '"></span>' +
          '<div><div class="wallet-row-name">' + escapeHtml(a.name) + '</div><div class="wallet-row-sub">' + escapeHtml(a.alliance) + '</div></div>' +
        '</div>' +
        '<input type="number" class="control-input tabular wallet-airline-input" data-id="' + escapeHtml(aid) + '" value="' + escapeHtml(val) + '" placeholder="0" min="0" step="1000" />' +
      '</div>';
    }).join('');

    var cardInputs = cardsList.querySelectorAll('.wallet-card-input');
    for (var i = 0; i < cardInputs.length; i++) {
      cardInputs[i].addEventListener('input', function () {
        var id = this.getAttribute('data-id');
        var v = Math.max(Number(this.value) || 0, 0);
        if (v > 0) state.wallet.cards[id] = v;
        else delete state.wallet.cards[id];
        saveWallet();
        updateWalletSummary();
      });
    }

    var airInputs = airlinesList.querySelectorAll('.wallet-airline-input');
    for (var j = 0; j < airInputs.length; j++) {
      airInputs[j].addEventListener('input', function () {
        var id = this.getAttribute('data-id');
        var v = Math.max(Number(this.value) || 0, 0);
        if (v > 0) state.wallet.airlines[id] = v;
        else delete state.wallet.airlines[id];
        saveWallet();
        updateWalletSummary();
      });
    }

    updateWalletSummary();
  }

  /* ==================== BOOTSTRAP & EVENT WIRING ==================== */
  function wireEvents() {
    document.getElementById('brand-home').addEventListener('click', function () {
      switchView('search');
    });

    var navTabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < navTabs.length; i++) {
      navTabs[i].addEventListener('click', function () {
        switchView(this.getAttribute('data-view'));
      });
    }

    document.getElementById('theme-toggle-btn').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Settings Modal
    var settingsModal = document.getElementById('settings-modal');
    document.getElementById('settings-btn').addEventListener('click', function () {
      document.getElementById('pro-api-key-input').value = state.proApiKey;
      document.getElementById('settings-current-mode').textContent = state.proApiKey
        ? 'Pro Partner API Mode (365-day window)'
        : 'Free Public Seats.aero Data (60-day window)';
      settingsModal.hidden = false;
    });
    document.getElementById('close-settings-modal').addEventListener('click', function () {
      settingsModal.hidden = true;
    });
    document.getElementById('save-pro-key-btn').addEventListener('click', function () {
      var val = document.getElementById('pro-api-key-input').value.trim();
      state.proApiKey = val;
      if (val) localStorage.setItem(STORAGE_API_KEY, val);
      else localStorage.removeItem(STORAGE_API_KEY);
      settingsModal.hidden = true;
      apiFetch('/api/capabilities').then(function (caps) {
        state.capabilities = caps;
        updateQuotaStatus(caps.stats);
        initDates();
      });
    });
    document.getElementById('clear-pro-key-btn').addEventListener('click', function () {
      state.proApiKey = '';
      localStorage.removeItem(STORAGE_API_KEY);
      document.getElementById('pro-api-key-input').value = '';
      settingsModal.hidden = true;
      initDates();
      updateQuotaStatus(state.capabilities ? state.capabilities.stats : { requestsMade: 0, dailyLimit: 1000 });
    });

    // Flight & Calendar modals
    document.getElementById('close-flight-modal').addEventListener('click', function () {
      document.getElementById('flight-modal').hidden = true;
    });
    document.getElementById('close-calendar-modal').addEventListener('click', function () {
      document.getElementById('calendar-modal').hidden = true;
    });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.getElementById('flight-modal').hidden = true;
        document.getElementById('calendar-modal').hidden = true;
        document.getElementById('settings-modal').hidden = true;
      }
    });

    // Search Form Events
    document.getElementById('swap-airports-btn').addEventListener('click', function () {
      var tmp = state.origins;
      state.origins = state.destinations;
      state.destinations = tmp;
      renderTokens('origin');
      renderTokens('dest');
    });

    var quickPills = document.querySelectorAll('.pill-btn');
    for (var q = 0; q < quickPills.length; q++) {
      quickPills[q].addEventListener('click', function () {
        for (var x = 0; x < quickPills.length; x++) quickPills[x].classList.remove('active');
        this.classList.add('active');
        var today = todayUtcYmd();
        var max365 = (state.capabilities && state.capabilities.effectiveMaxDate) ? state.capabilities.effectiveMaxDate : addUtcDays(today, 365);

        if (this.hasAttribute('data-offset')) {
          var offsetDays = Number(this.getAttribute('data-offset')) || 90;
          var jumpStart = addUtcDays(today, offsetDays);
          if (jumpStart > max365) jumpStart = max365;
          var jumpEnd = addUtcDays(jumpStart, 7);
          if (jumpEnd > max365) jumpEnd = max365;
          document.getElementById('start-date').value = jumpStart;
          document.getElementById('end-date').value = jumpEnd;
        } else {
          var days = Number(this.getAttribute('data-days')) || 14;
          var start = addUtcDays(today, 1);
          var targetEnd = addUtcDays(start, days);
          document.getElementById('start-date').value = start;
          document.getElementById('end-date').value = targetEnd > max365 ? max365 : targetEnd;
        }
        updateDateWindowHint();
      });
    }

    document.getElementById('start-date').addEventListener('change', updateDateWindowHint);
    document.getElementById('end-date').addEventListener('change', updateDateWindowHint);

    var allianceChips = document.querySelectorAll('.alliance-chip');
    for (var a = 0; a < allianceChips.length; a++) {
      allianceChips[a].addEventListener('click', function () {
        var al = this.getAttribute('data-alliance');
        var idx = state.selectedAlliances.indexOf(al);
        if (idx === -1) {
          state.selectedAlliances.push(al);
          this.classList.add('active');
        } else {
          state.selectedAlliances.splice(idx, 1);
          this.classList.remove('active');
        }
      });
    }

    document.getElementById('search-form').addEventListener('submit', function (e) {
      e.preventDefault();
      runSearch(false);
    });

    document.getElementById('load-more-btn').addEventListener('click', function () {
      runSearch(true);
    });

    document.getElementById('clear-date-filter-btn').addEventListener('click', function () {
      state.activeDateFilter = null;
      renderDateStrip();
      renderSearchResults();
    });

    document.getElementById('open-full-calendar-btn').addEventListener('click', function () {
      var oCodes = state.origins.map(function (o) { return o.code; });
      var dCodes = state.destinations.map(function (d) { return d.code; });
      openFullCalendarModal(oCodes, dCodes, oCodes.join(',') + ' → ' + dCodes.join(','));
    });

    document.getElementById('layout-table-btn').addEventListener('click', function () {
      state.layout = 'table';
      this.classList.add('active');
      document.getElementById('layout-cards-btn').classList.remove('active');
      renderSearchResults();
    });
    document.getElementById('layout-cards-btn').addEventListener('click', function () {
      state.layout = 'cards';
      this.classList.add('active');
      document.getElementById('layout-table-btn').classList.remove('active');
      renderSearchResults();
    });

    var quickRoutes = document.querySelectorAll('.quick-route-card');
    for (var r = 0; r < quickRoutes.length; r++) {
      quickRoutes[r].addEventListener('click', function () {
        var o = this.getAttribute('data-orig');
        var d = this.getAttribute('data-dest');
        var cab = this.getAttribute('data-cabin') || '';
        var stops = this.getAttribute('data-stops') || '3';
        state.origins = [{ code: o, isMeta: isMetaCode(o), label: o }];
        state.destinations = [{ code: d, isMeta: isMetaCode(d), label: d }];
        renderTokens('origin');
        renderTokens('dest');
        document.getElementById('cabin-select').value = cab;
        document.getElementById('stops-select').value = stops;
        runSearch(false);
      });
    }

    // Explore
    document.getElementById('explore-form').addEventListener('submit', function (e) {
      e.preventDefault();
      runExplore();
    });

    // Transfer matrix filter
    document.getElementById('matrix-search-input').addEventListener('input', function () {
      renderTransferMatrix(this.value);
    });

    // Wallet buttons
    document.getElementById('wallet-sample-btn').addEventListener('click', function () {
      state.wallet = {
        cards: {
          chaseus: 95000,
          amexus: 120000,
          capitalone: 75000,
          citius: 60000,
          bilt: 45000,
          wellsfargo: 30000
        },
        airlines: {
          united: 42000,
          aeroplan: 25000,
          american: 55000,
          flyingblue: 18000
        }
      };
      saveWallet();
      renderWalletEditor();
    });

    document.getElementById('wallet-clear-btn').addEventListener('click', function () {
      state.wallet = { cards: {}, airlines: {} };
      saveWallet();
      renderWalletEditor();
    });

    document.getElementById('wallet-export-btn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state.wallet, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pointpilot-wallet.json';
      a.click();
    });

    document.getElementById('wallet-import-input').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          if (parsed && typeof parsed === 'object') {
            state.wallet = { cards: parsed.cards || {}, airlines: parsed.airlines || {} };
            saveWallet();
            renderWalletEditor();
          }
        } catch (err) {
          alert('Invalid wallet JSON file.');
        }
      };
      reader.readAsText(file);
    });
  }

  function init() {
    applyTheme(state.theme);
    renderTokens('origin');
    renderTokens('dest');
    setupAutocomplete('origin');
    setupAutocomplete('dest');
    updateWalletNavBadge();
    wireEvents();

    Promise.all([
      apiFetch('/api/capabilities'),
      apiFetch('/api/programs')
    ]).then(function (resArr) {
      state.capabilities = resArr[0];
      state.programs = resArr[1];
      updateQuotaStatus(state.capabilities.stats);
      initDates();
      renderCardFilterChips();
      populateProgramDropdown();
      renderTransfersView();
      renderWalletEditor();
    }).catch(function (err) {
      var alertEl = document.getElementById('search-alert');
      alertEl.textContent = 'Initialization warning: ' + err.message;
      alertEl.className = 'alert-banner error';
      alertEl.hidden = false;
      initDates();
    });
  }

  init();
})();
