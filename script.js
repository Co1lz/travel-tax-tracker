(() => {
  'use strict';

  /* ==========================================================================
     CONSTANTS & ISO-3166 COUNTRY DIRECTORY
     ========================================================================== */

  const STORAGE_KEY = 'travelTaxTracker_v1';
  const MS_PER_DAY = 86400000;
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Comprehensive ISO-3166 alpha-2 directory with all 29 Schengen Area states flagged
  const COUNTRIES = [
    { code: 'US', name: 'United States', schengen: false },
    { code: 'GB', name: 'United Kingdom', schengen: false },
    { code: 'PT', name: 'Portugal', schengen: true },
    { code: 'ES', name: 'Spain', schengen: true },
    { code: 'FR', name: 'France', schengen: true },
    { code: 'DE', name: 'Germany', schengen: true },
    { code: 'IT', name: 'Italy', schengen: true },
    { code: 'CH', name: 'Switzerland', schengen: true },
    { code: 'NL', name: 'Netherlands', schengen: true },
    { code: 'AE', name: 'United Arab Emirates', schengen: false },
    { code: 'SG', name: 'Singapore', schengen: false },
    { code: 'JP', name: 'Japan', schengen: false },
    { code: 'CA', name: 'Canada', schengen: false },
    { code: 'AU', name: 'Australia', schengen: false },
    { code: 'MX', name: 'Mexico', schengen: false },
    { code: 'TH', name: 'Thailand', schengen: false },
    { code: 'GR', name: 'Greece', schengen: true },
    { code: 'IE', name: 'Ireland', schengen: false },
    { code: 'AT', name: 'Austria', schengen: true },
    { code: 'BE', name: 'Belgium', schengen: true },
    { code: 'BG', name: 'Bulgaria', schengen: true },
    { code: 'HR', name: 'Croatia', schengen: true },
    { code: 'CZ', name: 'Czech Republic', schengen: true },
    { code: 'DK', name: 'Denmark', schengen: true },
    { code: 'EE', name: 'Estonia', schengen: true },
    { code: 'FI', name: 'Finland', schengen: true },
    { code: 'HU', name: 'Hungary', schengen: true },
    { code: 'IS', name: 'Iceland', schengen: true },
    { code: 'LV', name: 'Latvia', schengen: true },
    { code: 'LI', name: 'Liechtenstein', schengen: true },
    { code: 'LT', name: 'Lithuania', schengen: true },
    { code: 'LU', name: 'Luxembourg', schengen: true },
    { code: 'MT', name: 'Malta', schengen: true },
    { code: 'NO', name: 'Norway', schengen: true },
    { code: 'PL', name: 'Poland', schengen: true },
    { code: 'RO', name: 'Romania', schengen: true },
    { code: 'SK', name: 'Slovakia', schengen: true },
    { code: 'SI', name: 'Slovenia', schengen: true },
    { code: 'SE', name: 'Sweden', schengen: true },
    { code: 'CY', name: 'Cyprus', schengen: false },
    { code: 'NZ', name: 'New Zealand', schengen: false },
    { code: 'KR', name: 'South Korea', schengen: false },
    { code: 'HK', name: 'Hong Kong', schengen: false },
    { code: 'TW', name: 'Taiwan', schengen: false },
    { code: 'ID', name: 'Indonesia', schengen: false },
    { code: 'MY', name: 'Malaysia', schengen: false },
    { code: 'VN', name: 'Vietnam', schengen: false },
    { code: 'PH', name: 'Philippines', schengen: false },
    { code: 'IN', name: 'India', schengen: false },
    { code: 'TR', name: 'Turkey', schengen: false },
    { code: 'BR', name: 'Brazil', schengen: false },
    { code: 'AR', name: 'Argentina', schengen: false },
    { code: 'CL', name: 'Chile', schengen: false },
    { code: 'CO', name: 'Colombia', schengen: false },
    { code: 'CR', name: 'Costa Rica', schengen: false },
    { code: 'PA', name: 'Panama', schengen: false },
    { code: 'ZA', name: 'South Africa', schengen: false },
    { code: 'EG', name: 'Egypt', schengen: false },
    { code: 'MA', name: 'Morocco', schengen: false },
    { code: 'SA', name: 'Saudi Arabia', schengen: false },
    { code: 'QA', name: 'Qatar', schengen: false },
    { code: 'IL', name: 'Israel', schengen: false },
    { code: 'CN', name: 'China', schengen: false }
  ];

  const COUNTRY_MAP = new Map(COUNTRIES.map((c) => [c.code, c]));

  const RULE_TEMPLATES = {
    uk: {
      countryCode: 'GB',
      name: 'UK Statutory Tax Year (Apr 6 – Apr 5)',
      threshold: 183,
      warningPct: 80,
      windowType: 'fiscal',
      fiscalStartMonth: 4,
      fiscalStartDay: 6,
      rollingDays: 365,
      countingMode: 'nights'
    },
    au: {
      countryCode: 'AU',
      name: 'Australia Tax Year (Jul 1 – Jun 30)',
      threshold: 183,
      warningPct: 80,
      windowType: 'fiscal',
      fiscalStartMonth: 7,
      fiscalStartDay: 1,
      rollingDays: 365,
      countingMode: 'inclusive'
    },
    pt: {
      countryCode: 'PT',
      name: 'Portugal Rolling 12-Month Test',
      threshold: 183,
      warningPct: 80,
      windowType: 'rolling',
      fiscalStartMonth: 1,
      fiscalStartDay: 1,
      rollingDays: 365,
      countingMode: 'inclusive'
    },
    ae: {
      countryCode: 'AE',
      name: 'UAE 90-Day Residency Threshold',
      threshold: 90,
      warningPct: 80,
      windowType: 'rolling',
      fiscalStartMonth: 1,
      fiscalStartDay: 1,
      rollingDays: 365,
      countingMode: 'inclusive'
    }
  };

  /* ==========================================================================
     PURE UTC DATE & INTERVAL UTILITIES
     ========================================================================== */

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function todayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function parseDateToDay(isoStr) {
    if (typeof isoStr !== 'string') return NaN;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
    if (!m) return NaN;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const ms = Date.UTC(y, mo - 1, d);
    const dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      return NaN;
    }
    return Math.floor(ms / MS_PER_DAY);
  }

  function dayToIso(dayNum) {
    const dt = new Date(dayNum * MS_PER_DAY);
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
  }

  function formatShortDate(isoStr) {
    const day = parseDateToDay(isoStr);
    if (Number.isNaN(day)) return isoStr || '';
    const dt = new Date(day * MS_PER_DAY);
    return `${MONTHS_SHORT[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
  }

  function formatDayNum(dayNum) {
    return formatShortDate(dayToIso(dayNum));
  }

  function yearRangeDays(year) {
    return {
      start: parseDateToDay(`${year}-01-01`),
      end: parseDateToDay(`${year}-12-31`)
    };
  }

  function fiscalRangeDays(year, startMonth, startDay) {
    const start = Math.floor(Date.UTC(year, startMonth - 1, startDay) / MS_PER_DAY);
    const nextStart = Math.floor(Date.UTC(year + 1, startMonth - 1, startDay) / MS_PER_DAY);
    return { start, end: nextStart - 1 };
  }

  function getCountryInfo(code) {
    const upper = String(code || '').toUpperCase();
    return COUNTRY_MAP.get(upper) || { code: upper || '??', name: upper || 'Unknown', schengen: false };
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ==========================================================================
     APPLICATION STATE & PERSISTENCE
     ========================================================================== */

  function createDefaultState() {
    const today = todayIso();
    const currentYear = Number(today.slice(0, 4)) || 2026;
    return {
      activeTab: 'dashboard',
      activeYear: currentYear,
      settings: {
        defaultCountingMode: 'inclusive',
        defaultThreshold: 183,
        warningPct: 80,
        referenceDate: today
      },
      trips: [],
      customRules: [],
      filters: {
        year: 'ALL',
        country: 'ALL',
        purpose: 'ALL',
        search: ''
      }
    };
  }

  let state = loadState();
  let confirmCallback = null;
  let toastTimer = null;

  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;

      const merged = createDefaultState();
      if (Number.isInteger(parsed.activeYear) && parsed.activeYear >= 2000 && parsed.activeYear <= 2100) {
        merged.activeYear = parsed.activeYear;
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        merged.settings.defaultCountingMode = parsed.settings.defaultCountingMode === 'nights' ? 'nights' : 'inclusive';
        const thr = Number(parsed.settings.defaultThreshold);
        merged.settings.defaultThreshold = Number.isFinite(thr) && thr >= 1 && thr <= 366 ? Math.round(thr) : 183;
        const wp = Number(parsed.settings.warningPct);
        merged.settings.warningPct = Number.isFinite(wp) && wp >= 50 && wp <= 99 ? Math.round(wp) : 80;
        if (typeof parsed.settings.referenceDate === 'string' && !Number.isNaN(parseDateToDay(parsed.settings.referenceDate))) {
          merged.settings.referenceDate = parsed.settings.referenceDate;
        }
      }
      if (Array.isArray(parsed.trips)) {
        merged.trips = parsed.trips.map(normalizeTrip).filter(Boolean);
      }
      if (Array.isArray(parsed.customRules)) {
        merged.customRules = parsed.customRules.map(normalizeRule).filter(Boolean);
      }
      return merged;
    } catch {
      return fallback;
    }
  }

  function saveState() {
    try {
      const payload = {
        version: 1,
        activeYear: state.activeYear,
        settings: state.settings,
        trips: state.trips,
        customRules: state.customRules
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private mode failures silently
    }
  }

  function normalizeTrip(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const countryCode = String(raw.countryCode || '').toUpperCase().trim();
    const arrival = String(raw.arrival || '').trim();
    const departure = String(raw.departure || '').trim();
    const aDay = parseDateToDay(arrival);
    const dDay = parseDateToDay(departure);
    if (!countryCode || Number.isNaN(aDay) || Number.isNaN(dDay) || dDay < aDay) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('trip'),
      countryCode,
      arrival,
      departure,
      countingMode: raw.countingMode === 'nights' ? 'nights' : 'inclusive',
      purpose: typeof raw.purpose === 'string' && raw.purpose.trim() ? raw.purpose.trim() : 'Work',
      notes: typeof raw.notes === 'string' ? raw.notes.trim() : ''
    };
  }

  function normalizeRule(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const countryCode = String(raw.countryCode || '').toUpperCase().trim();
    const threshold = Number(raw.threshold);
    if (!countryCode || !Number.isFinite(threshold) || threshold < 1 || threshold > 366) return null;
    const windowType = ['calendar', 'rolling', 'fiscal'].includes(raw.windowType) ? raw.windowType : 'calendar';
    const warningPct = Number(raw.warningPct);
    const rollingDays = Number(raw.rollingDays);
    const fiscalStartMonth = Number(raw.fiscalStartMonth);
    const fiscalStartDay = Number(raw.fiscalStartDay);
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('rule'),
      countryCode,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `${getCountryInfo(countryCode).name} Custom Rule`,
      threshold: Math.round(threshold),
      warningPct: Number.isFinite(warningPct) && warningPct >= 50 && warningPct <= 99 ? Math.round(warningPct) : 80,
      windowType,
      rollingDays: Number.isFinite(rollingDays) && rollingDays >= 30 && rollingDays <= 1095 ? Math.round(rollingDays) : 365,
      fiscalStartMonth: Number.isFinite(fiscalStartMonth) && fiscalStartMonth >= 1 && fiscalStartMonth <= 12 ? Math.round(fiscalStartMonth) : 4,
      fiscalStartDay: Number.isFinite(fiscalStartDay) && fiscalStartDay >= 1 && fiscalStartDay <= 31 ? Math.round(fiscalStartDay) : 6,
      countingMode: ['trip', 'inclusive', 'nights'].includes(raw.countingMode) ? raw.countingMode : 'trip'
    };
  }

  /* ==========================================================================
     DAY-COUNT ENGINE, BOUNDARY SPLITTER & OVERLAP DETECTOR
     ========================================================================== */

  function getTripCountedInterval(trip, modeOverride) {
    const mode = modeOverride && modeOverride !== 'trip'
      ? modeOverride
      : (trip.countingMode || state.settings.defaultCountingMode);
    const start = parseDateToDay(trip.arrival);
    const end = parseDateToDay(trip.departure);
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;

    if (mode === 'nights') {
      if (end === start) return null; // 0 nights
      return { start, end: end - 1, mode };
    }
    return { start, end, mode };
  }

  function getTripTotalDays(trip, modeOverride) {
    const iv = getTripCountedInterval(trip, modeOverride);
    if (!iv) return 0;
    return iv.end - iv.start + 1;
  }

  function countTripDaysInWindow(trip, winStart, winEnd, modeOverride) {
    const iv = getTripCountedInterval(trip, modeOverride);
    if (!iv) return 0;
    const oStart = Math.max(iv.start, winStart);
    const oEnd = Math.min(iv.end, winEnd);
    return oEnd >= oStart ? (oEnd - oStart + 1) : 0;
  }

  function splitTripByCalendarYears(trip) {
    const aYear = Number(trip.arrival.slice(0, 4));
    const dYear = Number(trip.departure.slice(0, 4));
    const splits = [];
    for (let y = aYear; y <= dYear; y++) {
      const { start, end } = yearRangeDays(y);
      const days = countTripDaysInWindow(trip, start, end);
      if (days > 0 || (aYear === dYear)) {
        splits.push({ year: y, days });
      }
    }
    return splits;
  }

  function mergeIntervals(intervals) {
    if (!intervals.length) return [];
    const sorted = intervals
      .filter((iv) => iv && iv.end >= iv.start)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    if (!sorted.length) return [];

    const merged = [{ start: sorted[0].start, end: sorted[0].end }];
    for (let i = 1; i < sorted.length; i++) {
      const prev = merged[merged.length - 1];
      const curr = sorted[i];
      if (curr.start <= prev.end + 1) {
        if (curr.end > prev.end) prev.end = curr.end;
      } else {
        merged.push({ start: curr.start, end: curr.end });
      }
    }
    return merged;
  }

  function countUniqueDaysInWindow(trips, winStart, winEnd, modeOverride) {
    const clipped = [];
    for (const trip of trips) {
      const iv = getTripCountedInterval(trip, modeOverride);
      if (!iv) continue;
      const oStart = Math.max(iv.start, winStart);
      const oEnd = Math.min(iv.end, winEnd);
      if (oEnd >= oStart) {
        clipped.push({ start: oStart, end: oEnd });
      }
    }
    const merged = mergeIntervals(clipped);
    return merged.reduce((sum, iv) => sum + (iv.end - iv.start + 1), 0);
  }

  /**
   * Detects both strict multi-day/same-country overlaps and same-day transit touches.
   */
  function analyzeOverlaps(trips) {
    const byTripId = new Map();
    const strictPairs = [];
    const transitPairs = [];

    for (const t of trips) {
      byTripId.set(t.id, { strict: [], transit: [] });
    }

    for (let i = 0; i < trips.length; i++) {
      const a = trips[i];
      const aS = parseDateToDay(a.arrival);
      const aE = parseDateToDay(a.departure);

      for (let j = i + 1; j < trips.length; j++) {
        const b = trips[j];
        const bS = parseDateToDay(b.arrival);
        const bE = parseDateToDay(b.departure);

        const oS = Math.max(aS, bS);
        const oE = Math.min(aE, bE);
        if (oS > oE) continue;

        const overlapDays = oE - oS + 1;
        const isSameDayTransit =
          overlapDays === 1 &&
          a.countryCode !== b.countryCode &&
          (aE === bS || bE === aS);

        const detailA = {
          otherTrip: b,
          overlapDays,
          overlapStart: dayToIso(oS),
          overlapEnd: dayToIso(oE)
        };
        const detailB = {
          otherTrip: a,
          overlapDays,
          overlapStart: dayToIso(oS),
          overlapEnd: dayToIso(oE)
        };

        if (isSameDayTransit) {
          transitPairs.push({ a, b, date: dayToIso(oS) });
          byTripId.get(a.id).transit.push(detailA);
          byTripId.get(b.id).transit.push(detailB);
        } else {
          strictPairs.push({ a, b, overlapDays, start: dayToIso(oS), end: dayToIso(oE) });
          byTripId.get(a.id).strict.push(detailA);
          byTripId.get(b.id).strict.push(detailB);
        }
      }
    }

    return { byTripId, strictPairs, transitPairs };
  }

  function evaluateThresholdStatus(used, threshold, warningPct) {
    const pct = threshold > 0 ? (used / threshold) * 100 : 0;
    let status = 'safe';
    if (used >= threshold) status = 'breached';
    else if (pct >= warningPct) status = 'warning';

    return {
      used,
      threshold,
      remaining: Math.max(0, threshold - used),
      excess: Math.max(0, used - threshold),
      pct,
      barPct: Math.min(100, Math.max(0, pct)),
      status
    };
  }

  /* ==========================================================================
     RESIDENCY RULES CALCULATIONS (183-DAY, CUSTOM, SCHENGEN 90/180, US SPT)
     ========================================================================== */

  function resolveRuleWindow(rule, activeYear) {
    if (rule.windowType === 'rolling') {
      const refDay = parseDateToDay(state.settings.referenceDate) || parseDateToDay(todayIso());
      const start = refDay - (rule.rollingDays - 1);
      return {
        start,
        end: refDay,
        label: `Rolling ${rule.rollingDays}d (${formatDayNum(start)} – ${formatDayNum(refDay)})`
      };
    }
    if (rule.windowType === 'fiscal') {
      const range = fiscalRangeDays(activeYear, rule.fiscalStartMonth, rule.fiscalStartDay);
      return {
        start: range.start,
        end: range.end,
        label: `Fiscal (${formatDayNum(range.start)} – ${formatDayNum(range.end)})`
      };
    }
    const range = yearRangeDays(activeYear);
    return {
      start: range.start,
      end: range.end,
      label: `Calendar Year ${activeYear}`
    };
  }

  function evaluateCountryExposures(activeYear) {
    const rulesByCountry = new Map();
    for (const rule of state.customRules) {
      if (!rulesByCountry.has(rule.countryCode)) {
        rulesByCountry.set(rule.countryCode, []);
      }
      rulesByCountry.get(rule.countryCode).push(rule);
    }

    // Collect all countries that appear in trips OR have custom rules
    const countryCodes = new Set();
    for (const t of state.trips) countryCodes.add(t.countryCode);
    for (const r of state.customRules) countryCodes.add(r.countryCode);

    const results = [];

    for (const code of countryCodes) {
      const countryTrips = state.trips.filter((t) => t.countryCode === code);
      const customList = rulesByCountry.get(code) || [];

      if (customList.length > 0) {
        for (const rule of customList) {
          const win = resolveRuleWindow(rule, activeYear);
          const used = countUniqueDaysInWindow(countryTrips, win.start, win.end, rule.countingMode);
          const stats = evaluateThresholdStatus(used, rule.threshold, rule.warningPct);
          results.push({
            id: rule.id,
            countryCode: code,
            country: getCountryInfo(code),
            ruleName: rule.name,
            windowLabel: win.label,
            isCustom: true,
            rule,
            ...stats
          });
        }
      } else {
        const win = yearRangeDays(activeYear);
        const used = countUniqueDaysInWindow(countryTrips, win.start, win.end, 'trip');
        if (used > 0) {
          const stats = evaluateThresholdStatus(used, state.settings.defaultThreshold, state.settings.warningPct);
          results.push({
            id: `default_${code}`,
            countryCode: code,
            country: getCountryInfo(code),
            ruleName: `Standard ${state.settings.defaultThreshold}-Day Rule`,
            windowLabel: `Calendar Year ${activeYear}`,
            isCustom: false,
            rule: null,
            ...stats
          });
        }
      }
    }

    results.sort((a, b) => b.pct - a.pct || b.used - a.used || a.country.name.localeCompare(b.country.name));
    return results;
  }

  function evaluateSchengen90180(activeYear) {
    const schengenTrips = state.trips.filter((t) => getCountryInfo(t.countryCode).schengen);
    const refDay = parseDateToDay(state.settings.referenceDate) || parseDateToDay(todayIso());
    const winStart = refDay - 179;
    const winEnd = refDay;

    // Schengen immigration rule strictly uses inclusive entry/exit days
    const currentUsed = countUniqueDaysInWindow(schengenTrips, winStart, winEnd, 'inclusive');

    // Compute peak 180-day rolling count across activeYear
    const yearBounds = yearRangeDays(activeYear);
    const expandedIntervals = mergeIntervals(
      schengenTrips
        .map((t) => getTripCountedInterval(t, 'inclusive'))
        .filter(Boolean)
    );
    const allDays = [];
    for (const iv of expandedIntervals) {
      if (iv.end < yearBounds.start - 180 || iv.start > yearBounds.end) continue;
      const s = Math.max(iv.start, yearBounds.start - 180);
      const e = Math.min(iv.end, yearBounds.end);
      for (let d = s; d <= e; d++) allDays.push(d);
    }

    let peakUsed = 0;
    let peakDateDay = null;
    if (allDays.length > 0) {
      let left = 0;
      for (let right = 0; right < allDays.length; right++) {
        const anchor = allDays[right];
        while (allDays[left] < anchor - 179) left++;
        if (anchor >= yearBounds.start && anchor <= yearBounds.end) {
          const count = right - left + 1;
          if (count > peakUsed) {
            peakUsed = count;
            peakDateDay = anchor;
          }
        }
      }
    }

    const stats = evaluateThresholdStatus(currentUsed, 90, state.settings.warningPct);
    const peakStats = evaluateThresholdStatus(peakUsed, 90, state.settings.warningPct);

    return {
      ...stats,
      winStartLabel: formatDayNum(winStart),
      winEndLabel: formatDayNum(winEnd),
      peakUsed,
      peakDateLabel: peakDateDay ? formatDayNum(peakDateDay) : null,
      peakStatus: peakStats.status,
      tripCount: schengenTrips.length
    };
  }

  function evaluateUsSpt(activeYear) {
    const usTrips = state.trips.filter((t) => t.countryCode === 'US');
    const y0 = activeYear;
    const y1 = activeYear - 1;
    const y2 = activeYear - 2;

    const r0 = yearRangeDays(y0);
    const r1 = yearRangeDays(y1);
    const r2 = yearRangeDays(y2);

    // IRS Substantial Presence Test counts any part of a day (inclusive)
    const d0 = countUniqueDaysInWindow(usTrips, r0.start, r0.end, 'inclusive');
    const d1 = countUniqueDaysInWindow(usTrips, r1.start, r1.end, 'inclusive');
    const d2 = countUniqueDaysInWindow(usTrips, r2.start, r2.end, 'inclusive');

    const w0 = d0;
    const w1 = d1 / 3;
    const w2 = d2 / 6;
    const weightedTotal = w0 + w1 + w2;
    const weightedDisplay = Math.round(weightedTotal * 10) / 10;

    const meets31Day = d0 >= 31;
    // Exact fractional check: d0 + d1/3 + d2/6 >= 183  <=>  6*d0 + 2*d1 + d2 >= 1098
    const meets183Weighted = (6 * d0 + 2 * d1 + d2) >= 183 * 6;
    const breached = meets31Day && meets183Weighted;

    const pct = (weightedTotal / 183) * 100;
    let status = 'safe';
    if (breached) status = 'breached';
    else if (pct >= state.settings.warningPct || (meets183Weighted && !meets31Day)) status = 'warning';

    const remainingCurrentYear = Math.max(0, Math.floor(183 - weightedTotal));

    return {
      y0, y1, y2,
      d0, d1, d2,
      w0,
      w1Display: Math.round(w1 * 10) / 10,
      w2Display: Math.round(w2 * 10) / 10,
      weightedTotal,
      weightedDisplay,
      meets31Day,
      meets183Weighted,
      breached,
      status,
      pct,
      barPct: Math.min(100, Math.max(0, pct)),
      remainingCurrentYear
    };
  }

  function getAvailableYears() {
    const years = new Set([state.activeYear, Number(todayIso().slice(0, 4))]);
    for (const t of state.trips) {
      const aY = Number(t.arrival.slice(0, 4));
      const dY = Number(t.departure.slice(0, 4));
      for (let y = aY; y <= dY; y++) years.add(y);
    }
    // Always include adjacent years for smooth switching
    years.add(state.activeYear - 1);
    years.add(state.activeYear + 1);
    return Array.from(years).sort((a, b) => b - a);
  }

  /* ==========================================================================
     DOM REFERENCES & INITIALIZATION
     ========================================================================== */

  const els = {
    headerYearSelect: document.getElementById('header-year-select'),
    btnAddTripTop: document.getElementById('btn-add-trip-top'),
    btnAddTripList: document.getElementById('btn-add-trip-list'),
    btnAddRule: document.getElementById('btn-add-rule'),
    navPills: document.querySelectorAll('.nav-pill'),
    bottomTabs: document.querySelectorAll('.bottom-tab'),
    views: {
      dashboard: document.getElementById('view-dashboard'),
      trips: document.getElementById('view-trips'),
      rules: document.getElementById('view-rules'),
      settings: document.getElementById('view-settings')
    },

    // Dashboard
    kpiTotalDays: document.getElementById('kpi-total-days'),
    kpiTotalSub: document.getElementById('kpi-total-sub'),
    kpiHighestCountry: document.getElementById('kpi-highest-country'),
    kpiHighestSub: document.getElementById('kpi-highest-sub'),
    kpiDaysRemaining: document.getElementById('kpi-days-remaining'),
    kpiRemainingSub: document.getElementById('kpi-remaining-sub'),
    kpiActiveYear: document.getElementById('kpi-active-year'),
    kpiModeSub: document.getElementById('kpi-mode-sub'),
    btnYearPrev: document.getElementById('btn-year-prev'),
    btnYearNext: document.getElementById('btn-year-next'),
    dashboardOverlapAlert: document.getElementById('dashboard-overlap-alert'),
    dashboardOverlapText: document.getElementById('dashboard-overlap-text'),
    btnInspectOverlaps: document.getElementById('btn-inspect-overlaps'),
    dashboardCountrySubtitle: document.getElementById('dashboard-country-subtitle'),
    dashboardCountryList: document.getElementById('dashboard-country-list'),
    dashboardPresetsSummary: document.getElementById('dashboard-presets-summary'),

    // Trips
    tripsCountSubtitle: document.getElementById('trips-count-subtitle'),
    filterYear: document.getElementById('filter-year'),
    filterCountry: document.getElementById('filter-country'),
    filterPurpose: document.getElementById('filter-purpose'),
    filterSearch: document.getElementById('filter-search'),
    btnClearFilters: document.getElementById('btn-clear-filters'),
    tripsOverlapBanner: document.getElementById('trips-overlap-banner'),
    tripsOverlapText: document.getElementById('trips-overlap-text'),
    tripsList: document.getElementById('trips-list'),

    // Rules
    rulesRefSubtitle: document.getElementById('rules-ref-subtitle'),
    presetRulesList: document.getElementById('preset-rules-list'),
    customRulesList: document.getElementById('custom-rules-list'),

    // Settings
    settingModeBtns: document.querySelectorAll('[data-setting-mode]'),
    settingsModeHint: document.getElementById('settings-mode-hint'),
    settingDefaultThreshold: document.getElementById('setting-default-threshold'),
    settingWarningPct: document.getElementById('setting-warning-pct'),
    settingRefDate: document.getElementById('setting-ref-date'),
    btnRefToday: document.getElementById('btn-ref-today'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    importFileInput: document.getElementById('import-file-input'),
    btnLoadSample: document.getElementById('btn-load-sample'),
    btnResetAll: document.getElementById('btn-reset-all'),

    // Trip Modal
    tripModal: document.getElementById('trip-modal'),
    tripModalTitle: document.getElementById('trip-modal-title'),
    tripForm: document.getElementById('trip-form'),
    tripId: document.getElementById('trip-id'),
    tripCountrySearch: document.getElementById('trip-country-search'),
    tripCountry: document.getElementById('trip-country'),
    tripArrival: document.getElementById('trip-arrival'),
    tripDeparture: document.getElementById('trip-departure'),
    tripModeBtns: document.querySelectorAll('[data-trip-mode]'),
    tripLivePreview: document.getElementById('trip-live-preview'),
    tripOverlapPreview: document.getElementById('trip-overlap-preview'),
    tripFormError: document.getElementById('trip-form-error'),
    tripPurposeChips: document.getElementById('trip-purpose-chips'),
    tripPurpose: document.getElementById('trip-purpose'),
    tripNotes: document.getElementById('trip-notes'),

    // Rule Modal
    ruleModal: document.getElementById('rule-modal'),
    ruleModalTitle: document.getElementById('rule-modal-title'),
    ruleForm: document.getElementById('rule-form'),
    ruleId: document.getElementById('rule-id'),
    ruleCountry: document.getElementById('rule-country'),
    ruleName: document.getElementById('rule-name'),
    ruleThreshold: document.getElementById('rule-threshold'),
    ruleWarningPct: document.getElementById('rule-warning-pct'),
    ruleWindowType: document.getElementById('rule-window-type'),
    ruleRollingFields: document.getElementById('rule-rolling-fields'),
    ruleRollingDays: document.getElementById('rule-rolling-days'),
    ruleFiscalFields: document.getElementById('rule-fiscal-fields'),
    ruleFiscalMonth: document.getElementById('rule-fiscal-month'),
    ruleFiscalDay: document.getElementById('rule-fiscal-day'),
    ruleCountMode: document.getElementById('rule-count-mode'),
    ruleFormError: document.getElementById('rule-form-error'),

    // Confirm Modal
    confirmModal: document.getElementById('confirm-modal'),
    confirmModalTitle: document.getElementById('confirm-modal-title'),
    confirmModalMessage: document.getElementById('confirm-modal-message'),
    btnConfirmProceed: document.getElementById('btn-confirm-proceed'),

    // Toast
    toast: document.getElementById('toast')
  };

  /* ==========================================================================
     UI HELPERS (TOAST, MODALS, NAVIGATION)
     ========================================================================== */

  function showToast(message, variant = 'blue') {
    if (toastTimer) clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.className = `toast toast-${variant}`;
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2800);
  }

  function openModal(modalEl) {
    modalEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
    const anyOpen = [els.tripModal, els.ruleModal, els.confirmModal].some((m) => !m.classList.contains('hidden'));
    if (!anyOpen) document.body.style.overflow = '';
  }

  function openConfirm({ title, message, confirmText = 'Confirm', danger = true, onConfirm }) {
    els.confirmModalTitle.textContent = title;
    els.confirmModalMessage.textContent = message;
    els.btnConfirmProceed.textContent = confirmText;
    els.btnConfirmProceed.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    confirmCallback = onConfirm;
    openModal(els.confirmModal);
  }

  function switchTab(tabName) {
    if (!els.views[tabName]) return;
    state.activeTab = tabName;

    Object.entries(els.views).forEach(([key, viewEl]) => {
      viewEl.classList.toggle('active', key === tabName);
    });
    els.navPills.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));
    els.bottomTabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabName));

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function populateCountrySelect(selectEl, filterText = '', selectedCode = '') {
    const q = filterText.trim().toLowerCase();
    const list = COUNTRIES.filter((c) => {
      if (!q) return true;
      return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    });

    const currentVal = selectedCode || selectEl.value || 'US';
    selectEl.innerHTML = '';

    if (!list.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'No matching countries';
      selectEl.appendChild(opt);
      return;
    }

    for (const c of list) {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.textContent = `${c.code} — ${c.name}${c.schengen ? ' (Schengen)' : ''}`;
      if (c.code === currentVal) opt.selected = true;
      selectEl.appendChild(opt);
    }
  }

  /* ==========================================================================
     RENDERING ENGINE
     ========================================================================== */

  function renderAll() {
    renderHeaderYears();
    renderDashboard();
    renderTrips();
    renderRules();
    renderSettings();
  }

  function renderHeaderYears() {
    const years = getAvailableYears();
    els.headerYearSelect.innerHTML = years
      .map((y) => `<option value="${y}"${y === state.activeYear ? ' selected' : ''}>${y}</option>`)
      .join('');
    els.kpiActiveYear.textContent = String(state.activeYear);
  }

  function renderStatusBadgeHtml(status, labelOverride) {
    if (status === 'breached') {
      return `<span class="status-badge status-breached">${escapeHtml(labelOverride || 'Breached')}</span>`;
    }
    if (status === 'warning') {
      return `<span class="status-badge status-warning">${escapeHtml(labelOverride || 'Near Limit')}</span>`;
    }
    return `<span class="status-badge status-safe">${escapeHtml(labelOverride || 'Safe')}</span>`;
  }

  function renderDashboard() {
    const year = state.activeYear;
    const { start: yStart, end: yEnd } = yearRangeDays(year);

    // Total unique tracked days in active year
    const totalUniqueDays = countUniqueDaysInWindow(state.trips, yStart, yEnd, 'trip');
    const tripsTouchingYear = state.trips.filter((t) => countTripDaysInWindow(t, yStart, yEnd) > 0);

    const exposures = evaluateCountryExposures(year);
    const schengen = evaluateSchengen90180(year);
    const spt = evaluateUsSpt(year);
    const overlaps = analyzeOverlaps(state.trips);

    // KPI 1: Total Tracked Days
    els.kpiTotalDays.textContent = String(totalUniqueDays);
    els.kpiTotalSub.textContent = `${tripsTouchingYear.length} trip${tripsTouchingYear.length === 1 ? '' : 's'} in ${year}`;

    // Determine highest-risk exposure across countries
    const topExposure = exposures[0] || null;
    if (topExposure) {
      els.kpiHighestCountry.textContent = `${topExposure.countryCode} · ${topExposure.country.name}`;
      els.kpiHighestCountry.className = `kpi-value kpi-value-sm ${
        topExposure.status === 'breached' ? 'text-danger' : topExposure.status === 'warning' ? 'text-amber' : ''
      }`;
      els.kpiHighestSub.textContent = `${topExposure.used} / ${topExposure.threshold}d (${Math.round(topExposure.pct)}%)`;

      if (topExposure.status === 'breached') {
        els.kpiDaysRemaining.textContent = `+${topExposure.excess}d`;
        els.kpiDaysRemaining.className = 'kpi-value tabular-nums text-danger';
        els.kpiRemainingSub.textContent = `Over ${topExposure.countryCode} limit`;
      } else {
        els.kpiDaysRemaining.textContent = `${topExposure.remaining}d`;
        els.kpiDaysRemaining.className = `kpi-value tabular-nums ${
          topExposure.status === 'warning' ? 'text-amber' : 'text-blue'
        }`;
        els.kpiRemainingSub.textContent = `Left in ${topExposure.countryCode}`;
      }
    } else {
      els.kpiHighestCountry.textContent = '—';
      els.kpiHighestCountry.className = 'kpi-value kpi-value-sm';
      els.kpiHighestSub.textContent = 'No active exposure';
      els.kpiDaysRemaining.textContent = '—';
      els.kpiDaysRemaining.className = 'kpi-value tabular-nums';
      els.kpiRemainingSub.textContent = `Default ${state.settings.defaultThreshold}d limit`;
    }

    els.kpiActiveYear.textContent = String(year);
    els.kpiModeSub.textContent = `Default: ${state.settings.defaultCountingMode === 'nights' ? 'Nights' : 'Inclusive'}`;
    els.dashboardCountrySubtitle.textContent = `${exposures.length} tracked jurisdiction${exposures.length === 1 ? '' : 's'} · ${year}`;

    // Overlap banner on Dashboard
    if (overlaps.strictPairs.length > 0) {
      const count = overlaps.strictPairs.length;
      const first = overlaps.strictPairs[0];
      els.dashboardOverlapAlert.classList.remove('hidden');
      els.dashboardOverlapText.textContent =
        `${count} overlapping trip conflict${count > 1 ? 's' : ''} found (e.g., ${first.a.countryCode} & ${first.b.countryCode} overlap ${first.overlapDays}d on ${formatShortDate(first.start)}).`;
    } else {
      els.dashboardOverlapAlert.classList.add('hidden');
    }

    // Country Exposure Cards
    if (exposures.length === 0) {
      els.dashboardCountryList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"/>
              <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 000 18M12 3a14 14 0 010 18"/>
            </svg>
          </div>
          <div class="empty-title">No trips logged for ${year}</div>
          <p class="empty-desc">Log your international stays to monitor 183-day tax thresholds, year-crossing splits, and rolling windows.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-add-trip">Log First Trip</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-load-demo">Load Demo Trips</button>
          </div>
        </div>
      `;
      const addBtn = document.getElementById('btn-empty-add-trip');
      const demoBtn = document.getElementById('btn-empty-load-demo');
      if (addBtn) addBtn.addEventListener('click', () => openTripModal());
      if (demoBtn) demoBtn.addEventListener('click', loadDemoData);
    } else {
      els.dashboardCountryList.innerHTML = exposures.map((item) => {
        const badgeClass = item.status === 'breached' ? 'red' : item.status === 'safe' ? 'blue' : '';
        const cardState = item.status === 'breached' ? 'is-breached' : item.status === 'warning' ? 'is-warning' : '';
        const leftText = item.status === 'breached'
          ? `<span class="text-danger">Exceeded by ${item.excess}d</span>`
          : `${item.remaining} days remaining`;

        return `
          <article class="exposure-card ${cardState}">
            <div class="exposure-top">
              <div class="country-identity">
                <span class="iso-badge ${badgeClass}">${escapeHtml(item.countryCode)}</span>
                <div class="country-meta">
                  <div class="country-name-row">
                    <span class="country-name">${escapeHtml(item.country.name)}</span>
                    ${item.country.schengen ? '<span class="mini-tag blue">Schengen</span>' : ''}
                    ${item.isCustom ? '<span class="mini-tag">Custom</span>' : ''}
                  </div>
                  <div class="country-rule-sub">${escapeHtml(item.ruleName)} · ${escapeHtml(item.windowLabel)}</div>
                </div>
              </div>
              ${renderStatusBadgeHtml(item.status)}
            </div>
            <div class="exposure-metrics tabular-nums">
              <div class="days-fraction">${item.used} <span>/ ${item.threshold} days (${Math.round(item.pct)}%)</span></div>
              <div class="days-left-label">${leftText}</div>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${item.used}" aria-valuemin="0" aria-valuemax="${item.threshold}">
              <div class="progress-fill ${item.status}" style="width: ${item.barPct.toFixed(1)}%"></div>
            </div>
          </article>
        `;
      }).join('');
    }

    // Special Window Monitors Summary (Schengen + US SPT)
    const schengenSub = schengen.peakUsed > schengen.used
      ? `Peak ${year}: ${schengen.peakUsed}/90d (${schengen.peakDateLabel})`
      : `Window: ${schengen.winStartLabel} – ${schengen.winEndLabel}`;

    const sptBadgeLabel = spt.breached
      ? 'SPT Triggered'
      : spt.meets183Weighted && !spt.meets31Day
        ? '< 31d Current Yr'
        : spt.status === 'warning'
          ? 'Near 183'
          : 'Safe';

    els.dashboardPresetsSummary.innerHTML = `
      <article class="preset-card">
        <div class="preset-header">
          <div>
            <div class="preset-title">Schengen 90 / 180 Rolling</div>
            <div class="country-rule-sub">${escapeHtml(schengenSub)}</div>
          </div>
          ${renderStatusBadgeHtml(schengen.status)}
        </div>
        <div class="exposure-metrics tabular-nums">
          <div class="days-fraction">${schengen.used} <span>/ 90 days</span></div>
          <div class="days-left-label">${schengen.status === 'breached' ? `<span class="text-danger">Over by ${schengen.excess}d</span>` : `${schengen.remaining}d left`}</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${schengen.status}" style="width: ${schengen.barPct.toFixed(1)}%"></div>
        </div>
      </article>

      <article class="preset-card">
        <div class="preset-header">
          <div>
            <div class="preset-title">US Substantial Presence (SPT)</div>
            <div class="country-rule-sub">${spt.y0}: ${spt.d0}d · ${spt.y1}: ${spt.d1}d (÷3) · ${spt.y2}: ${spt.d2}d (÷6)</div>
          </div>
          ${renderStatusBadgeHtml(spt.status, sptBadgeLabel)}
        </div>
        <div class="exposure-metrics tabular-nums">
          <div class="days-fraction">${spt.weightedDisplay} <span>/ 183 weighted</span></div>
          <div class="days-left-label">${spt.breached ? '<span class="text-danger">Resident threshold met</span>' : `${spt.remainingCurrentYear}d margin`}</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${spt.status}" style="width: ${spt.barPct.toFixed(1)}%"></div>
        </div>
      </article>
    `;
  }

  function renderTrips() {
    const overlaps = analyzeOverlaps(state.trips);

    // Populate Year & Country filter selects cleanly
    const years = getAvailableYears();
    const prevYearVal = state.filters.year;
    els.filterYear.innerHTML =
      `<option value="ALL">All Years</option>` +
      years.map((y) => `<option value="${y}"${String(y) === String(prevYearVal) ? ' selected' : ''}>${y}</option>`).join('');

    const trackedCodes = Array.from(new Set(state.trips.map((t) => t.countryCode)))
      .sort((a, b) => getCountryInfo(a).name.localeCompare(getCountryInfo(b).name));
    const prevCountryVal = state.filters.country;
    els.filterCountry.innerHTML =
      `<option value="ALL">All Countries</option>` +
      trackedCodes
        .map((code) => `<option value="${code}"${code === prevCountryVal ? ' selected' : ''}>${code} — ${escapeHtml(getCountryInfo(code).name)}</option>`)
        .join('');

    if (prevCountryVal !== 'ALL' && !trackedCodes.includes(prevCountryVal)) {
      state.filters.country = 'ALL';
      els.filterCountry.value = 'ALL';
    }

    els.filterPurpose.value = state.filters.purpose;
    els.filterSearch.value = state.filters.search;

    const hasActiveFilters =
      state.filters.year !== 'ALL' ||
      state.filters.country !== 'ALL' ||
      state.filters.purpose !== 'ALL' ||
      state.filters.search.trim() !== '';
    els.btnClearFilters.classList.toggle('hidden', !hasActiveFilters);

    // Filter trips
    const q = state.filters.search.trim().toLowerCase();
    const filtered = state.trips
      .filter((t) => {
        if (state.filters.country !== 'ALL' && t.countryCode !== state.filters.country) return false;
        if (state.filters.purpose !== 'ALL' && t.purpose !== state.filters.purpose) return false;
        if (state.filters.year !== 'ALL') {
          const fy = Number(state.filters.year);
          const { start, end } = yearRangeDays(fy);
          const aDay = parseDateToDay(t.arrival);
          const dDay = parseDateToDay(t.departure);
          if (dDay < start || aDay > end) return false;
        }
        if (q) {
          const info = getCountryInfo(t.countryCode);
          const hay = `${t.countryCode} ${info.name} ${t.purpose} ${t.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.arrival.localeCompare(a.arrival) || b.departure.localeCompare(a.departure));

    els.tripsCountSubtitle.textContent = `${filtered.length} of ${state.trips.length} trip${state.trips.length === 1 ? '' : 's'}`;

    if (overlaps.strictPairs.length > 0) {
      els.tripsOverlapBanner.classList.remove('hidden');
      els.tripsOverlapText.textContent = `${overlaps.strictPairs.length} overlapping date conflict${overlaps.strictPairs.length > 1 ? 's' : ''} detected. Highlighted trips below have overlapping dates.`;
    } else {
      els.tripsOverlapBanner.classList.add('hidden');
    }

    if (filtered.length === 0) {
      els.tripsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">${state.trips.length === 0 ? 'No trips logged yet' : 'No trips match your filters'}</div>
          <p class="empty-desc">${state.trips.length === 0 ? 'Tap Add Trip to record arrivals, departures, and day-counting modes.' : 'Try clearing or adjusting your year, country, or search filters.'}</p>
          <div class="empty-actions">
            ${state.trips.length === 0
              ? '<button type="button" class="btn btn-primary btn-sm" id="btn-trips-empty-add">Add Trip</button>'
              : '<button type="button" class="btn btn-secondary btn-sm" id="btn-trips-empty-clear">Clear Filters</button>'}
          </div>
        </div>
      `;
      const addB = document.getElementById('btn-trips-empty-add');
      const clrB = document.getElementById('btn-trips-empty-clear');
      if (addB) addB.addEventListener('click', () => openTripModal());
      if (clrB) clrB.addEventListener('click', clearTripFilters);
      return;
    }

    els.tripsList.innerHTML = filtered.map((trip) => {
      const info = getCountryInfo(trip.countryCode);
      const totalDays = getTripTotalDays(trip);
      const unitLabel = trip.countingMode === 'nights' ? (totalDays === 1 ? 'night' : 'nights') : (totalDays === 1 ? 'day' : 'days');
      const splits = splitTripByCalendarYears(trip);
      const crossesYears = splits.length > 1;
      const tripOverlaps = overlaps.byTripId.get(trip.id) || { strict: [], transit: [] };
      const hasStrictOverlap = tripOverlaps.strict.length > 0;

      const splitHtml = crossesYears
        ? `<span class="mini-tag blue tabular-nums">Split: ${splits.map((s) => `${s.year} (${s.days}d)`).join(' · ')}</span>`
        : '';

      const overlapWarningHtml = tripOverlaps.strict.map((ov) =>
        `<div class="trip-overlap-note">Overlaps ${ov.overlapDays}d with ${escapeHtml(ov.otherTrip.countryCode)} (${escapeHtml(formatShortDate(ov.overlapStart))}${ov.overlapStart !== ov.overlapEnd ? ' – ' + escapeHtml(formatShortDate(ov.overlapEnd)) : ''})</div>`
      ).join('');

      const transitNoteHtml = tripOverlaps.transit.map((tr) =>
        `<div class="trip-overlap-note transit">Same-day transition with ${escapeHtml(tr.otherTrip.countryCode)} on ${escapeHtml(formatShortDate(tr.overlapStart))} (inclusive mode counts transit day in both jurisdictions).</div>`
      ).join('');

      return `
        <article class="trip-card ${hasStrictOverlap ? 'has-overlap' : ''}">
          <div class="trip-header">
            <div class="country-identity">
              <span class="iso-badge ${hasStrictOverlap ? 'red' : 'blue'}">${escapeHtml(trip.countryCode)}</span>
              <div class="country-meta">
                <div class="country-name-row">
                  <span class="country-name">${escapeHtml(info.name)}</span>
                  ${info.schengen ? '<span class="mini-tag blue">Schengen</span>' : ''}
                </div>
                <div class="trip-dates tabular-nums">${escapeHtml(formatShortDate(trip.arrival))} → ${escapeHtml(formatShortDate(trip.departure))}</div>
              </div>
            </div>
            <div class="trip-right tabular-nums">
              <span class="trip-days-pill">${totalDays} ${unitLabel}</span>
              <span class="mini-tag">${trip.countingMode === 'nights' ? 'Nights' : 'Inclusive'}</span>
            </div>
          </div>

          <div class="trip-tags">
            <span class="mini-tag">${escapeHtml(trip.purpose)}</span>
            ${splitHtml}
            ${hasStrictOverlap ? '<span class="mini-tag red">Overlap Conflict</span>' : ''}
          </div>

          ${trip.notes ? `<div class="trip-notes">${escapeHtml(trip.notes)}</div>` : ''}
          ${overlapWarningHtml}
          ${transitNoteHtml}

          <div class="trip-footer">
            <span class="section-subtitle tabular-nums">${escapeHtml(trip.arrival)} to ${escapeHtml(trip.departure)}</span>
            <div class="trip-actions">
              <button type="button" class="btn btn-ghost btn-xs" data-edit-trip="${escapeHtml(trip.id)}">Edit</button>
              <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-trip="${escapeHtml(trip.id)}">Delete</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderRules() {
    const year = state.activeYear;
    const schengen = evaluateSchengen90180(year);
    const spt = evaluateUsSpt(year);
    const exposures = evaluateCountryExposures(year);

    els.rulesRefSubtitle.textContent = `Active Year: ${year} · Rolling Reference: ${formatShortDate(state.settings.referenceDate)}`;

    // 1. Standard 183-Day Preset Summary
    const standardExposures = exposures.filter((e) => !e.isCustom);
    const topStd = standardExposures[0] || null;
    const stdUsed = topStd ? topStd.used : 0;
    const stdStats = evaluateThresholdStatus(stdUsed, state.settings.defaultThreshold, state.settings.warningPct);

    const stdDesc = topStd
      ? `Highest standard exposure: ${topStd.country.name} (${topStd.countryCode}) at ${topStd.used} / ${state.settings.defaultThreshold} days in ${year}.`
      : `Applies automatically to every country without a custom rule (${state.settings.defaultThreshold}-day calendar year limit).`;

    const sptBadgeLabel = spt.breached
      ? 'Triggered'
      : spt.meets183Weighted && !spt.meets31Day
        ? '< 31d Rule'
        : spt.status === 'warning'
          ? 'Near 183'
          : 'Safe';

    els.presetRulesList.innerHTML = `
      <!-- Standard 183-Day Preset -->
      <article class="preset-card">
        <div class="preset-header">
          <div>
            <div class="preset-title">Standard ${state.settings.defaultThreshold}-Day Residency Test</div>
            <p class="preset-desc">${escapeHtml(stdDesc)}</p>
          </div>
          ${renderStatusBadgeHtml(stdStats.status)}
        </div>
        <div class="exposure-metrics tabular-nums">
          <div class="days-fraction">${stdStats.used} <span>/ ${state.settings.defaultThreshold} days (${Math.round(stdStats.pct)}%)</span></div>
          <div class="days-left-label">${stdStats.status === 'breached' ? `<span class="text-danger">Exceeded by ${stdStats.excess}d</span>` : `${stdStats.remaining}d remaining`}</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${stdStats.status}" style="width: ${stdStats.barPct.toFixed(1)}%"></div>
        </div>
      </article>

      <!-- Schengen 90/180 Rolling Window Preset -->
      <article class="preset-card">
        <div class="preset-header">
          <div>
            <div class="preset-title">Schengen 90 / 180 Rolling Window</div>
            <p class="preset-desc">Aggregates all 29 Schengen Area states using inclusive entry/exit days across the 180-day window ending ${escapeHtml(schengen.winEndLabel)}.</p>
          </div>
          ${renderStatusBadgeHtml(schengen.status)}
        </div>
        <div class="exposure-metrics tabular-nums">
          <div class="days-fraction">${schengen.used} <span>/ 90 days (${Math.round(schengen.pct)}%)</span></div>
          <div class="days-left-label">${schengen.status === 'breached' ? `<span class="text-danger">Overstay risk (+${schengen.excess}d)</span>` : `${schengen.remaining} days remaining`}</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${schengen.status}" style="width: ${schengen.barPct.toFixed(1)}%"></div>
        </div>
        <div class="trip-tags">
          <span class="mini-tag tabular-nums">Window: ${escapeHtml(schengen.winStartLabel)} – ${escapeHtml(schengen.winEndLabel)}</span>
          ${schengen.peakDateLabel ? `<span class="mini-tag ${schengen.peakStatus === 'breached' ? 'red' : 'blue'} tabular-nums">Peak ${year}: ${schengen.peakUsed}/90d on ${escapeHtml(schengen.peakDateLabel)}</span>` : ''}
        </div>
      </article>

      <!-- US Substantial Presence Test (SPT) Weighted Calculator -->
      <article class="preset-card">
        <div class="preset-header">
          <div>
            <div class="preset-title">US Substantial Presence Test (IRS Weighted)</div>
            <p class="preset-desc">Requires at least 31 days in ${spt.y0} AND a 3-year weighted sum ≥ 183 days using inclusive US presence days.</p>
          </div>
          ${renderStatusBadgeHtml(spt.status, sptBadgeLabel)}
        </div>

        <div class="spt-breakdown tabular-nums">
          <div class="spt-cell">
            <span class="spt-cell-year">${spt.y0} (× 1)</span>
            <span class="spt-cell-val">${spt.d0}d</span>
            <span class="spt-cell-weight">= ${spt.w0} pts</span>
          </div>
          <div class="spt-cell">
            <span class="spt-cell-year">${spt.y1} (× 1/3)</span>
            <span class="spt-cell-val">${spt.d1}d</span>
            <span class="spt-cell-weight">= ${spt.w1Display} pts</span>
          </div>
          <div class="spt-cell">
            <span class="spt-cell-year">${spt.y2} (× 1/6)</span>
            <span class="spt-cell-val">${spt.d2}d</span>
            <span class="spt-cell-weight">= ${spt.w2Display} pts</span>
          </div>
        </div>

        <div class="exposure-metrics tabular-nums">
          <div class="days-fraction">${spt.weightedDisplay} <span>/ 183 weighted days</span></div>
          <div class="days-left-label">${spt.breached ? '<span class="text-danger">Both 31d &amp; 183 criteria met</span>' : `31d test: ${spt.d0 >= 31 ? 'Met' : `${31 - spt.d0}d below`}`}</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${spt.status}" style="width: ${spt.barPct.toFixed(1)}%"></div>
        </div>
      </article>
    `;

    // Custom Country Rules
    const customExposures = exposures.filter((e) => e.isCustom);
    if (customExposures.length === 0) {
      els.customRulesList.innerHTML = `
        <div class="empty-state">
          <div class="empty-title">No custom rules yet</div>
          <p class="empty-desc">Use a quick template above (like UK Apr 6 fiscal year or Portugal rolling 12 months) or create your own country threshold.</p>
        </div>
      `;
    } else {
      els.customRulesList.innerHTML = customExposures.map((item) => {
        const cardState = item.status === 'breached' ? 'is-breached' : item.status === 'warning' ? 'is-warning' : '';
        const modeText = item.rule.countingMode === 'trip'
          ? 'Trip mode'
          : item.rule.countingMode === 'nights'
            ? 'Nights only'
            : 'Inclusive';

        return `
          <article class="exposure-card ${cardState}">
            <div class="exposure-top">
              <div class="country-identity">
                <span class="iso-badge ${item.status === 'breached' ? 'red' : 'blue'}">${escapeHtml(item.countryCode)}</span>
                <div class="country-meta">
                  <div class="country-name-row">
                    <span class="country-name">${escapeHtml(item.ruleName)}</span>
                  </div>
                  <div class="country-rule-sub">${escapeHtml(item.country.name)} · ${escapeHtml(item.windowLabel)} · ${modeText}</div>
                </div>
              </div>
              ${renderStatusBadgeHtml(item.status)}
            </div>
            <div class="exposure-metrics tabular-nums">
              <div class="days-fraction">${item.used} <span>/ ${item.threshold} days (${Math.round(item.pct)}%)</span></div>
              <div class="days-left-label">${item.status === 'breached' ? `<span class="text-danger">Exceeded by ${item.excess}d</span>` : `${item.remaining}d remaining`}</div>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${item.status}" style="width: ${item.barPct.toFixed(1)}%"></div>
            </div>
            <div class="trip-footer">
              <span class="section-subtitle">Warn at ${item.rule.warningPct}%</span>
              <div class="rule-card-actions">
                <button type="button" class="btn btn-ghost btn-xs" data-edit-rule="${escapeHtml(item.rule.id)}">Edit</button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-delete-rule="${escapeHtml(item.rule.id)}">Delete</button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }
  }

  function renderSettings() {
    const mode = state.settings.defaultCountingMode;
    els.settingModeBtns.forEach((btn) => {
      const isActive = btn.dataset.settingMode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-checked', String(isActive));
    });
    els.settingsModeHint.textContent = mode === 'nights'
      ? 'Counts overnight stays / midnights only (e.g., Jan 1 → Jan 3 = 2 nights). Common for UK midnight test.'
      : 'Counts both arrival and departure dates (e.g., Jan 1 → Jan 3 = 3 days). Standard for IRS SPT & Schengen.';

    els.settingDefaultThreshold.value = String(state.settings.defaultThreshold);
    els.settingWarningPct.value = String(state.settings.warningPct);
    els.settingRefDate.value = state.settings.referenceDate;
  }

  /* ==========================================================================
     TRIP MODAL LOGIC & LIVE PREVIEW
     ========================================================================== */

  let currentTripModalMode = 'inclusive';

  function openTripModal(tripToEdit = null) {
    els.tripFormError.classList.add('hidden');
    els.tripCountrySearch.value = '';

    if (tripToEdit) {
      els.tripModalTitle.textContent = 'Edit Trip';
      els.tripId.value = tripToEdit.id;
      populateCountrySelect(els.tripCountry, '', tripToEdit.countryCode);
      els.tripArrival.value = tripToEdit.arrival;
      els.tripDeparture.value = tripToEdit.departure;
      setTripModalMode(tripToEdit.countingMode);
      setTripPurpose(tripToEdit.purpose);
      els.tripNotes.value = tripToEdit.notes || '';
    } else {
      els.tripModalTitle.textContent = 'Log Trip';
      els.tripId.value = '';
      populateCountrySelect(els.tripCountry, '', 'PT');
      const today = todayIso();
      els.tripArrival.value = today;
      els.tripDeparture.value = today;
      setTripModalMode(state.settings.defaultCountingMode);
      setTripPurpose('Work');
      els.tripNotes.value = '';
    }

    updateTripLivePreview();
    openModal(els.tripModal);
  }

  function setTripModalMode(mode) {
    currentTripModalMode = mode === 'nights' ? 'nights' : 'inclusive';
    els.tripModeBtns.forEach((btn) => {
      const active = btn.dataset.tripMode === currentTripModalMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    updateTripLivePreview();
  }

  function setTripPurpose(purpose) {
    els.tripPurpose.value = purpose;
    els.tripPurposeChips.querySelectorAll('.chip-btn').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.purpose === purpose);
    });
  }

  function updateTripLivePreview() {
    const arrival = els.tripArrival.value;
    const departure = els.tripDeparture.value;
    const countryCode = els.tripCountry.value;
    const editingId = els.tripId.value;

    els.tripFormError.classList.add('hidden');
    els.tripOverlapPreview.classList.add('hidden');

    const aDay = parseDateToDay(arrival);
    const dDay = parseDateToDay(departure);

    if (Number.isNaN(aDay) || Number.isNaN(dDay)) {
      els.tripLivePreview.classList.add('hidden');
      return;
    }

    if (dDay < aDay) {
      els.tripLivePreview.classList.add('hidden');
      els.tripFormError.textContent = 'Departure date cannot be earlier than arrival date.';
      els.tripFormError.classList.remove('hidden');
      return;
    }

    const draft = {
      id: editingId || '__draft__',
      countryCode,
      arrival,
      departure,
      countingMode: currentTripModalMode
    };

    const total = getTripTotalDays(draft);
    const unit = currentTripModalMode === 'nights' ? (total === 1 ? 'night' : 'nights') : (total === 1 ? 'day' : 'days');
    const splits = splitTripByCalendarYears(draft);

    let splitLine = '';
    if (splits.length > 1) {
      splitLine = `<div>Crosses year boundary → <strong>${splits.map((s) => `${s.year}: ${s.days}d`).join(' · ')}</strong></div>`;
    }

    els.tripLivePreview.innerHTML = `
      <div class="tabular-nums">Calculated stay: <strong>${total} ${unit}</strong> (${currentTripModalMode === 'nights' ? 'Overnight / Nights' : 'Inclusive Arr + Dep'})</div>
      ${splitLine}
    `;
    els.tripLivePreview.classList.remove('hidden');

    // Check overlaps against existing trips
    const testTrips = state.trips.filter((t) => t.id !== editingId).concat([draft]);
    const analysis = analyzeOverlaps(testTrips);
    const mine = analysis.byTripId.get(draft.id);

    if (mine && mine.strict.length > 0) {
      const ov = mine.strict[0];
      els.tripOverlapPreview.className = 'alert-card alert-danger';
      els.tripOverlapPreview.innerHTML = `
        <div class="alert-body">
          <div class="alert-title">Overlap Detected (${ov.overlapDays}d)</div>
          <p class="alert-desc">Conflicts with ${escapeHtml(getCountryInfo(ov.otherTrip.countryCode).name)} (${escapeHtml(formatShortDate(ov.otherTrip.arrival))} – ${escapeHtml(formatShortDate(ov.otherTrip.departure))}). You can still save if intentional.</p>
        </div>
      `;
    } else if (mine && mine.transit.length > 0) {
      const tr = mine.transit[0];
      els.tripOverlapPreview.className = 'alert-card alert-info';
      els.tripOverlapPreview.innerHTML = `
        <div class="alert-body">
          <div class="alert-title">Same-Day Transit (${escapeHtml(formatShortDate(tr.overlapStart))})</div>
          <p class="alert-desc">Connects with ${escapeHtml(getCountryInfo(tr.otherTrip.countryCode).name)}. In Inclusive mode, transit day counts in both countries.</p>
        </div>
      `;
    }
  }

  function handleTripSubmit(e) {
    e.preventDefault();
    const countryCode = els.tripCountry.value;
    const arrival = els.tripArrival.value;
    const departure = els.tripDeparture.value;
    const aDay = parseDateToDay(arrival);
    const dDay = parseDateToDay(departure);

    if (!countryCode) {
      els.tripFormError.textContent = 'Please select a country.';
      els.tripFormError.classList.remove('hidden');
      return;
    }
    if (Number.isNaN(aDay) || Number.isNaN(dDay) || dDay < aDay) {
      els.tripFormError.textContent = 'Please enter a valid arrival and departure date range.';
      els.tripFormError.classList.remove('hidden');
      return;
    }

    const editingId = els.tripId.value;
    const tripObj = {
      id: editingId || generateId('trip'),
      countryCode,
      arrival,
      departure,
      countingMode: currentTripModalMode,
      purpose: els.tripPurpose.value || 'Work',
      notes: els.tripNotes.value.trim()
    };

    if (editingId) {
      const idx = state.trips.findIndex((t) => t.id === editingId);
      if (idx !== -1) state.trips[idx] = tripObj;
      showToast('Trip updated');
    } else {
      state.trips.push(tripObj);
      showToast(`${getCountryInfo(countryCode).name} trip logged`);
    }

    saveState();
    closeModal(els.tripModal);
    renderAll();
  }

  /* ==========================================================================
     CUSTOM RULE MODAL LOGIC
     ========================================================================== */

  function syncRuleWindowFields() {
    const wt = els.ruleWindowType.value;
    els.ruleRollingFields.classList.toggle('hidden', wt !== 'rolling');
    els.ruleFiscalFields.classList.toggle('hidden', wt !== 'fiscal');
  }

  function openRuleModal(ruleToEdit = null, templateData = null) {
    els.ruleFormError.classList.add('hidden');
    const source = ruleToEdit || templateData;

    els.ruleModalTitle.textContent = ruleToEdit ? 'Edit Custom Rule' : 'Add Custom Rule';
    els.ruleId.value = ruleToEdit ? ruleToEdit.id : '';
    populateCountrySelect(els.ruleCountry, '', source ? source.countryCode : 'GB');
    els.ruleName.value = source ? source.name : '';
    els.ruleThreshold.value = String(source ? source.threshold : 183);
    els.ruleWarningPct.value = String(source ? source.warningPct : 80);
    els.ruleWindowType.value = source ? source.windowType : 'calendar';
    els.ruleRollingDays.value = String(source ? source.rollingDays : 365);
    els.ruleFiscalMonth.value = String(source ? source.fiscalStartMonth : 4);
    els.ruleFiscalDay.value = String(source ? source.fiscalStartDay : 6);
    els.ruleCountMode.value = source ? source.countingMode : 'trip';

    syncRuleWindowFields();
    openModal(els.ruleModal);
  }

  function handleRuleSubmit(e) {
    e.preventDefault();
    const countryCode = els.ruleCountry.value;
    const name = els.ruleName.value.trim() || `${getCountryInfo(countryCode).name} Tax Rule`;
    const threshold = Number(els.ruleThreshold.value);
    const warningPct = Number(els.ruleWarningPct.value);
    const windowType = els.ruleWindowType.value;
    const rollingDays = Number(els.ruleRollingDays.value);
    const fiscalStartMonth = Number(els.ruleFiscalMonth.value);
    const fiscalStartDay = Number(els.ruleFiscalDay.value);
    const countingMode = els.ruleCountMode.value;

    if (!countryCode || !Number.isFinite(threshold) || threshold < 1 || threshold > 366) {
      els.ruleFormError.textContent = 'Enter a valid threshold between 1 and 366 days.';
      els.ruleFormError.classList.remove('hidden');
      return;
    }

    const editingId = els.ruleId.value;
    const ruleObj = normalizeRule({
      id: editingId || generateId('rule'),
      countryCode,
      name,
      threshold,
      warningPct,
      windowType,
      rollingDays,
      fiscalStartMonth,
      fiscalStartDay,
      countingMode
    });

    if (editingId) {
      const idx = state.customRules.findIndex((r) => r.id === editingId);
      if (idx !== -1) state.customRules[idx] = ruleObj;
      showToast('Custom rule updated');
    } else {
      state.customRules.push(ruleObj);
      showToast('Custom rule added');
    }

    saveState();
    closeModal(els.ruleModal);
    renderAll();
  }

  /* ==========================================================================
     AUDIT EXPORT (CSV & JSON), IMPORT & DEMO DATA
     ========================================================================== */

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function csvCell(val) {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function exportCsv() {
    const headers = [
      'ID', 'CountryCode', 'CountryName', 'Schengen',
      'ArrivalDate', 'DepartureDate', 'CountingMode',
      'TotalDays', 'YearSplits', 'Purpose', 'Notes'
    ];
    const sorted = [...state.trips].sort((a, b) => a.arrival.localeCompare(b.arrival));
    const rows = [headers.join(',')];

    for (const t of sorted) {
      const info = getCountryInfo(t.countryCode);
      const total = getTripTotalDays(t);
      const splits = splitTripByCalendarYears(t).map((s) => `${s.year}:${s.days}`).join('; ');
      rows.push([
        t.id,
        t.countryCode,
        info.name,
        info.schengen ? 'Yes' : 'No',
        t.arrival,
        t.departure,
        t.countingMode,
        total,
        splits,
        t.purpose,
        t.notes
      ].map(csvCell).join(','));
    }

    downloadFile(rows.join('\r\n'), `taxdays-audit-${todayIso()}.csv`, 'text/csv;charset=utf-8');
    showToast(`Exported ${sorted.length} trip${sorted.length === 1 ? '' : 's'} to CSV`);
  }

  function exportJson() {
    const payload = {
      app: 'TaxDays Travel Taxation Tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      activeYear: state.activeYear,
      settings: state.settings,
      customRules: state.customRules,
      trips: state.trips
    };
    downloadFile(JSON.stringify(payload, null, 2), `taxdays-backup-${todayIso()}.json`, 'application/json');
    showToast('JSON backup exported');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.trips)) {
          throw new Error('Invalid backup format');
        }
        const importedTrips = parsed.trips.map(normalizeTrip).filter(Boolean);
        const importedRules = Array.isArray(parsed.customRules)
          ? parsed.customRules.map(normalizeRule).filter(Boolean)
          : [];

        openConfirm({
          title: 'Import JSON Backup',
          message: `Restore ${importedTrips.length} trip${importedTrips.length === 1 ? '' : 's'} and ${importedRules.length} custom rule${importedRules.length === 1 ? '' : 's'}? This will replace your current local data.`,
          confirmText: 'Import Backup',
          danger: false,
          onConfirm: () => {
            state.trips = importedTrips;
            state.customRules = importedRules;
            if (parsed.settings && typeof parsed.settings === 'object') {
              state.settings.defaultCountingMode = parsed.settings.defaultCountingMode === 'nights' ? 'nights' : 'inclusive';
              const thr = Number(parsed.settings.defaultThreshold);
              if (Number.isFinite(thr) && thr >= 1 && thr <= 366) state.settings.defaultThreshold = Math.round(thr);
              const wp = Number(parsed.settings.warningPct);
              if (Number.isFinite(wp) && wp >= 50 && wp <= 99) state.settings.warningPct = Math.round(wp);
              if (typeof parsed.settings.referenceDate === 'string' && !Number.isNaN(parseDateToDay(parsed.settings.referenceDate))) {
                state.settings.referenceDate = parsed.settings.referenceDate;
              }
            }
            if (Number.isInteger(parsed.activeYear)) state.activeYear = parsed.activeYear;
            saveState();
            renderAll();
            showToast(`Imported ${importedTrips.length} trips`);
          }
        });
      } catch {
        showToast('Invalid JSON backup file', 'red');
      }
    };
    reader.onerror = () => showToast('Failed to read file', 'red');
    reader.readAsText(file);
  }

  function loadDemoData() {
    const y = state.activeYear;
    const demoTrips = [
      {
        id: generateId('trip'),
        countryCode: 'PT',
        arrival: `${y - 1}-12-20`,
        departure: `${y}-01-15`,
        countingMode: 'inclusive',
        purpose: 'Work',
        notes: 'Lisbon winter remote sprint (crosses calendar year boundary)'
      },
      {
        id: generateId('trip'),
        countryCode: 'US',
        arrival: `${y}-02-01`,
        departure: `${y}-05-15`,
        countingMode: 'inclusive',
        purpose: 'Work',
        notes: 'Q1–Q2 client engagements in New York & Austin'
      },
      {
        id: generateId('trip'),
        countryCode: 'US',
        arrival: `${y - 1}-06-01`,
        departure: `${y - 1}-09-20`,
        countingMode: 'inclusive',
        purpose: 'Work',
        notes: 'Prior-year US presence for IRS SPT calculation'
      },
      {
        id: generateId('trip'),
        countryCode: 'ES',
        arrival: `${y}-07-10`,
        departure: `${y}-09-25`,
        countingMode: 'inclusive',
        purpose: 'Vacation',
        notes: 'Summer stay in Barcelona (counts toward Schengen 90/180)'
      },
      {
        id: generateId('trip'),
        countryCode: 'GB',
        arrival: `${y}-10-05`,
        departure: `${y}-11-28`,
        countingMode: 'nights',
        purpose: 'Work',
        notes: 'London advisory stint (tracked as overnight stays)'
      }
    ];

    state.trips = demoTrips;
    if (!state.customRules.some((r) => r.countryCode === 'GB')) {
      state.customRules.push(normalizeRule({ id: generateId('rule'), ...RULE_TEMPLATES.uk }));
    }
    saveState();
    renderAll();
    showToast('Demo travel data loaded');
  }

  function clearTripFilters() {
    state.filters = { year: 'ALL', country: 'ALL', purpose: 'ALL', search: '' };
    renderTrips();
  }

  /* ==========================================================================
     EVENT BINDINGS
     ========================================================================== */

  function bindEvents() {
    // Navigation tabs (Desktop & Mobile)
    els.navPills.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    els.bottomTabs.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

    // Jump links
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    // Active Year controls
    els.headerYearSelect.addEventListener('change', (e) => {
      state.activeYear = Number(e.target.value);
      saveState();
      renderAll();
    });
    els.btnYearPrev.addEventListener('click', () => {
      state.activeYear -= 1;
      saveState();
      renderAll();
    });
    els.btnYearNext.addEventListener('click', () => {
      state.activeYear += 1;
      saveState();
      renderAll();
    });

    // Add Trip buttons
    els.btnAddTripTop.addEventListener('click', () => openTripModal());
    els.btnAddTripList.addEventListener('click', () => openTripModal());
    els.btnInspectOverlaps.addEventListener('click', () => {
      clearTripFilters();
      switchTab('trips');
    });

    // Add Rule & Quick Templates
    els.btnAddRule.addEventListener('click', () => openRuleModal());
    document.querySelectorAll('[data-rule-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = RULE_TEMPLATES[btn.dataset.ruleTemplate];
        if (tpl) openRuleModal(null, tpl);
      });
    });

    // Trip Modal interactions
    els.tripCountrySearch.addEventListener('input', (e) => {
      populateCountrySelect(els.tripCountry, e.target.value, els.tripCountry.value);
      updateTripLivePreview();
    });
    els.tripCountry.addEventListener('change', updateTripLivePreview);
    els.tripArrival.addEventListener('change', () => {
      if (els.tripDeparture.value && els.tripDeparture.value < els.tripArrival.value) {
        els.tripDeparture.value = els.tripArrival.value;
      }
      updateTripLivePreview();
    });
    els.tripDeparture.addEventListener('change', updateTripLivePreview);
    els.tripModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => setTripModalMode(btn.dataset.tripMode));
    });
    els.tripPurposeChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-purpose]');
      if (chip) setTripPurpose(chip.dataset.purpose);
    });
    els.tripForm.addEventListener('submit', handleTripSubmit);

    // Rule Modal interactions
    els.ruleWindowType.addEventListener('change', syncRuleWindowFields);
    els.ruleForm.addEventListener('submit', handleRuleSubmit);

    // Delegated Edit / Delete on Trips list
    els.tripsList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-trip]');
      if (editBtn) {
        const trip = state.trips.find((t) => t.id === editBtn.dataset.editTrip);
        if (trip) openTripModal(trip);
        return;
      }
      const delBtn = e.target.closest('[data-delete-trip]');
      if (delBtn) {
        const trip = state.trips.find((t) => t.id === delBtn.dataset.deleteTrip);
        if (!trip) return;
        openConfirm({
          title: 'Delete Trip',
          message: `Remove ${getCountryInfo(trip.countryCode).name} (${formatShortDate(trip.arrival)} → ${formatShortDate(trip.departure)})?`,
          confirmText: 'Delete',
          danger: true,
          onConfirm: () => {
            state.trips = state.trips.filter((t) => t.id !== trip.id);
            saveState();
            renderAll();
            showToast('Trip deleted', 'red');
          }
        });
      }
    });

    // Delegated Edit / Delete on Custom Rules list
    els.customRulesList.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-rule]');
      if (editBtn) {
        const rule = state.customRules.find((r) => r.id === editBtn.dataset.editRule);
        if (rule) openRuleModal(rule);
        return;
      }
      const delBtn = e.target.closest('[data-delete-rule]');
      if (delBtn) {
        const rule = state.customRules.find((r) => r.id === delBtn.dataset.deleteRule);
        if (!rule) return;
        openConfirm({
          title: 'Delete Custom Rule',
          message: `Delete "${rule.name}"? ${getCountryInfo(rule.countryCode).name} will revert to the default ${state.settings.defaultThreshold}-day rule.`,
          confirmText: 'Delete Rule',
          danger: true,
          onConfirm: () => {
            state.customRules = state.customRules.filter((r) => r.id !== rule.id);
            saveState();
            renderAll();
            showToast('Custom rule deleted', 'red');
          }
        });
      }
    });

    // Trips Filters
    els.filterYear.addEventListener('change', (e) => {
      state.filters.year = e.target.value;
      renderTrips();
    });
    els.filterCountry.addEventListener('change', (e) => {
      state.filters.country = e.target.value;
      renderTrips();
    });
    els.filterPurpose.addEventListener('change', (e) => {
      state.filters.purpose = e.target.value;
      renderTrips();
    });
    els.filterSearch.addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderTrips();
    });
    els.btnClearFilters.addEventListener('click', clearTripFilters);

    // Settings controls
    els.settingModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.settings.defaultCountingMode = btn.dataset.settingMode === 'nights' ? 'nights' : 'inclusive';
        saveState();
        renderAll();
        showToast(`Default mode set to ${state.settings.defaultCountingMode === 'nights' ? 'Overnight (Nights)' : 'Inclusive'}`);
      });
    });

    els.settingDefaultThreshold.addEventListener('change', (e) => {
      const val = Math.min(366, Math.max(1, Math.round(Number(e.target.value) || 183)));
      state.settings.defaultThreshold = val;
      saveState();
      renderAll();
      showToast(`Default threshold updated to ${val} days`);
    });

    els.settingWarningPct.addEventListener('change', (e) => {
      const val = Math.min(99, Math.max(50, Math.round(Number(e.target.value) || 80)));
      state.settings.warningPct = val;
      saveState();
      renderAll();
      showToast(`Warning alert set to ${val}%`);
    });

    els.settingRefDate.addEventListener('change', (e) => {
      if (!Number.isNaN(parseDateToDay(e.target.value))) {
        state.settings.referenceDate = e.target.value;
        saveState();
        renderAll();
        showToast(`Reference date set to ${formatShortDate(e.target.value)}`);
      }
    });

    els.btnRefToday.addEventListener('click', () => {
      state.settings.referenceDate = todayIso();
      saveState();
      renderAll();
      showToast('Reference date reset to Today');
    });

    // Export / Import / Demo / Reset
    els.btnExportCsv.addEventListener('click', exportCsv);
    els.btnExportJson.addEventListener('click', exportJson);
    els.btnImportJson.addEventListener('click', () => {
      els.importFileInput.value = '';
      els.importFileInput.click();
    });
    els.importFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportFile(file);
    });
    els.btnLoadSample.addEventListener('click', loadDemoData);

    els.btnResetAll.addEventListener('click', () => {
      openConfirm({
        title: 'Reset All Data',
        message: 'This will permanently erase all logged trips, custom rules, and preferences stored on this device. This action cannot be undone.',
        confirmText: 'Reset Everything',
        danger: true,
        onConfirm: () => {
          state = createDefaultState();
          try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
          renderAll();
          showToast('All local data cleared', 'red');
        }
      });
    });

    // Modal close handlers
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [els.tripModal, els.ruleModal, els.confirmModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    els.btnConfirmProceed.addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeModal(els.confirmModal);
      if (typeof cb === 'function') cb();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [els.confirmModal, els.tripModal, els.ruleModal].forEach((m) => {
          if (!m.classList.contains('hidden')) closeModal(m);
        });
      }
    });
  }

  function registerServiceWorker() {
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.protocol === 'http:')
    ) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Silently ignore SW registration errors in restricted previews
        });
      });
    }
  }

  /* ==========================================================================
     BOOTSTRAP
     ========================================================================== */

  populateCountrySelect(els.tripCountry, '', 'PT');
  populateCountrySelect(els.ruleCountry, '', 'GB');
  bindEvents();
  renderAll();
  registerServiceWorker();
})();
