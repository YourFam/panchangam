/** Sunrise panchang and observance dating for the four places. */

import { getPanchangam } from "@ishubhamx/panchangam-js/dist/core/panchangam.js";
import { findSankrantisInRange } from "@ishubhamx/panchangam-js/dist/core/sankranti.js";
// The library's sunrise math uses this same astronomy build. A second copy rejects the observer.
import { Observer } from "../node_modules/astronomy-engine/astronomy.js";
import {
  SAMVATSARA, MONTHS, RITU, AYANA, PAKSHA, PAKSHA_SHORT, TITHI_LOC, TITHI_SHORT,
  VASARA, NAKSHATRA, YOGA, KARANA, KARANA_KEY, PLACES, AREA,
  FULL_BEFORE, FULL_MID, FULL_AFTER, FULL_TAIL, FULL_END
} from "./words.js";
import { GENERAL, ENGLISH, TITHI_DAYS, AVATARA } from "./lists.js";

const TZ = 330;
const RASHI_INDEX = { Dhanus: 8, Makara: 9 };

const observers = new Map();
const rawCache = new Map();
const dayCache = new Map();
const chaitraCache = new Map();
const ugadiCache = new Map();
const sankCache = new Map();
const yearCache = new Map();
const yearInflight = new Map();

function observer(placeId) {
  let found = observers.get(placeId);
  if (!found) {
    const place = PLACES[placeId];
    found = new Observer(place.lat, place.lon, place.elev);
    observers.set(placeId, found);
  }
  return found;
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

export function addYears(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  return addDays(`${y + n}-${String(m).padStart(2, "0")}-01`, Math.min(d, last) - 1);
}

export function istIso(date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const bag = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${bag.year}-${bag.month}-${bag.day}`;
}

export function todayIso() {
  return istIso(new Date());
}

export function civilWindow(today) {
  return { min: addYears(today, -5), max: addYears(today, 5) };
}

export function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${d} ${months[m - 1]} ${y}`;
}

export function formatClock(ms) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).formatToParts(new Date(ms));
  const bag = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${bag.hour}:${bag.minute} ${bag.dayPeriod.toUpperCase()}`;
}

function noon(iso) {
  return new Date(`${iso}T12:00:00+05:30`);
}

function raw(placeId, iso) {
  const key = `${placeId}|${iso}`;
  let found = rawCache.get(key);
  if (!found) {
    found = getPanchangam(noon(iso), observer(placeId), {
      timezoneOffset: TZ,
      calendarType: "amanta"
    });
    rawCache.set(key, found);
  }
  return found;
}

function labelSpans(panchang) {
  let month = panchang.masa.index;
  let adhika = !!panchang.masa.isAdhika;
  const list = panchang.tithis.length
    ? panchang.tithis
    : [{ index: panchang.tithi, startTime: panchang.sunrise, endTime: panchang.sunset }];
  const spans = [];
  let prev = null;
  for (const item of list) {
    const index = item.index;
    if (prev !== null && prev >= 15 && index < 15) {
      if (adhika) adhika = false;
      else month = (month + 1) % 12;
    }
    spans.push({
      index,
      month,
      adhika,
      start: item.startTime.getTime(),
      end: item.endTime.getTime()
    });
    prev = index;
  }
  return spans;
}

export function getDay(placeId, iso) {
  const key = `${placeId}|${iso}`;
  const cached = dayCache.get(key);
  if (cached) return cached;
  const panchang = raw(placeId, iso);
  const next = raw(placeId, addDays(iso, 1));
  if (!panchang.sunrise || !panchang.sunset || !next.sunrise) {
    throw new Error(`Missing sunrise or sunset for ${placeId} ${iso}`);
  }
  const tithi = panchang.tithi;
  const day = {
    iso,
    vara: panchang.vara,
    tithiIndex: tithi,
    paksha: tithi < 15 ? "shukla" : "krishna",
    n: (tithi % 15) + 1,
    month: panchang.masa.index,
    adhika: !!panchang.masa.isAdhika,
    nakshatra: panchang.nakshatra,
    yoga: panchang.yoga,
    karana: String(panchang.karana),
    sunRashi: panchang.sunRashi.index,
    sunrise: panchang.sunrise.getTime(),
    sunset: panchang.sunset.getTime(),
    nextSunrise: next.sunrise.getTime(),
    spans: labelSpans(panchang),
    shaka: null,
    samIndex: null
  };
  dayCache.set(key, day);
  return day;
}

export function chaitraSunriseIso(placeId, gregYear) {
  const key = `${placeId}|${gregYear}`;
  const cached = chaitraCache.get(key);
  if (cached) return cached;
  for (let iso = `${gregYear}-03-01`; iso <= `${gregYear}-04-30`; iso = addDays(iso, 1)) {
    const day = getDay(placeId, iso);
    if (day.month === 0 && !day.adhika) {
      chaitraCache.set(key, iso);
      return iso;
    }
  }
  throw new Error(`No Chaitra sunrise in ${gregYear} at ${placeId}`);
}

function shakaOf(iso, chaitraIso) {
  const year = Number(iso.slice(0, 4));
  return iso >= chaitraIso ? year - 78 : year - 79;
}

function samIndexOf(shaka) {
  const remainder = (shaka + 12) % 60;
  return remainder === 0 ? 60 : remainder;
}

export function withSam(placeId, day) {
  if (day.samIndex != null) return day;
  const chaitra = chaitraSunriseIso(placeId, Number(day.iso.slice(0, 4)));
  day.shaka = shakaOf(day.iso, chaitra);
  day.samIndex = samIndexOf(day.shaka);
  return day;
}

export function prepare(placeId, iso) {
  return withSam(placeId, getDay(placeId, iso));
}

function spanAt(day, ms) {
  return day.spans.find((span) => ms >= span.start && ms < span.end)
    || day.spans.find((span) => ms >= span.start - 1000 && ms <= span.end + 1000)
    || null;
}

function classify(span, spec) {
  if (!span || span.month !== spec.month) return null;
  const paksha = span.index < 15 ? "shukla" : "krishna";
  const n = (span.index % 15) + 1;
  if (paksha !== spec.paksha || n !== spec.n) return null;
  return span.adhika ? "adhika" : "nija";
}

function bestOverlap(days, spec, kind) {
  let bestIso = null;
  let bestMs = 0;
  for (const day of days) {
    let ms = 0;
    for (const span of day.spans) {
      if (classify(span, spec) !== kind) continue;
      const start = Math.max(span.start, day.sunrise);
      const end = Math.min(span.end, day.sunset);
      if (end > start) ms += end - start;
    }
    if (ms > 0 && (bestIso === null || ms > bestMs || (ms === bestMs && day.iso > bestIso))) {
      bestMs = ms;
      bestIso = day.iso;
    }
  }
  return bestIso;
}

/** Sunrise inside the tithi, nija first, else the daytime with the greater share. */
export function matchDate(days, spec) {
  const sunrises = [];
  for (const day of days) {
    const kind = classify(spanAt(day, day.sunrise), spec);
    if (kind) sunrises.push({ iso: day.iso, kind });
  }
  const nijaSun = sunrises.filter((hit) => hit.kind === "nija");
  if (nijaSun.length) return nijaSun[0].iso;
  const nijaOverlap = bestOverlap(days, spec, "nija");
  if (nijaOverlap) return nijaOverlap;
  const adhikaSun = sunrises.filter((hit) => hit.kind === "adhika");
  if (adhikaSun.length) return adhikaSun[0].iso;
  return bestOverlap(days, spec, "adhika");
}

function momentAt(day, which) {
  if (which === "nishita") return day.sunset + (day.nextSunrise - day.sunset) / 2;
  return day.sunrise + (day.sunset - day.sunrise) / 2;
}

function laterHit(hits) {
  const nija = hits.filter((hit) => hit.kind === "nija");
  const pool = nija.length ? nija : hits;
  return pool.length ? pool[pool.length - 1].iso : null;
}

/**
 * Nishita or madhyahna.
 * The note is silent when one tithi covers two of these moments, so the later civil date is used.
 * It is also silent when the tithi covers none. Then the night, or the daytime, that the tithi occupies more of is used.
 */
export function momentDate(days, spec, which) {
  const hits = [];
  for (const day of days) {
    const kind = classify(spanAt(day, momentAt(day, which)), spec);
    if (kind) hits.push({ iso: day.iso, kind });
  }
  const direct = laterHit(hits);
  if (direct) return direct;
  for (const kind of ["nija", "adhika"]) {
    let bestIso = null;
    let bestMs = 0;
    for (const day of days) {
      const start = which === "nishita" ? day.sunset : day.sunrise;
      const end = which === "nishita" ? day.nextSunrise : day.sunset;
      let ms = 0;
      for (const span of day.spans) {
        if (classify(span, spec) !== kind) continue;
        const from = Math.max(span.start, start);
        const to = Math.min(span.end, end);
        if (to > from) ms += to - from;
      }
      if (ms > 0 && (bestIso === null || ms > bestMs || (ms === bestMs && day.iso > bestIso))) {
        bestMs = ms;
        bestIso = day.iso;
      }
    }
    if (bestIso) return bestIso;
  }
  return null;
}

function varalakshmi(days) {
  const purnima = matchDate(days, { month: 4, paksha: "shukla", n: 15 });
  if (!purnima) return null;
  const fridays = days.filter((day) => {
    if (day.vara !== 5 || day.iso > purnima) return false;
    const span = spanAt(day, day.sunrise);
    return !!span && span.month === 4 && span.index < 15;
  });
  const nija = fridays.filter((day) => !spanAt(day, day.sunrise).adhika);
  const pool = nija.length ? nija : fridays;
  return pool.length ? pool[pool.length - 1].iso : null;
}

function sankrantisBetween(start, end) {
  const key = `${start}|${end}`;
  let list = sankCache.get(key);
  if (!list) {
    list = findSankrantisInRange(noon(start), noon(end), "Lahiri");
    sankCache.set(key, list);
  }
  return list;
}

function sankrantiIso(rashi, shift, start, end) {
  const want = RASHI_INDEX[rashi];
  for (const hit of sankrantisBetween(addDays(start, -3), addDays(end, 3))) {
    if (hit.rashi !== want) continue;
    const iso = addDays(istIso(hit.exactTime), shift || 0);
    if (iso >= start && iso < end) return iso;
  }
  return null;
}

export function festivalUgadiIso(placeId, gregYear) {
  const key = `${placeId}|${gregYear}`;
  const cached = ugadiCache.get(key);
  if (cached) return cached;
  const chaitra = chaitraSunriseIso(placeId, gregYear);
  const days = [];
  for (let iso = addDays(chaitra, -3); iso <= addDays(chaitra, 1); iso = addDays(iso, 1)) {
    days.push(getDay(placeId, iso));
  }
  const iso = matchDate(days, { month: 0, paksha: "shukla", n: 1 }) || chaitra;
  ugadiCache.set(key, iso);
  return iso;
}

export function teluguGreg(placeId, iso) {
  const year = Number(iso.slice(0, 4));
  return iso >= festivalUgadiIso(placeId, year) ? year : year - 1;
}

export function yearMeta(placeId, gregYear) {
  const chaitra = chaitraSunriseIso(placeId, gregYear);
  const named = withSam(placeId, getDay(placeId, chaitra));
  return {
    gregYear,
    start: festivalUgadiIso(placeId, gregYear),
    end: festivalUgadiIso(placeId, gregYear + 1),
    chaitra,
    samIndex: named.samIndex,
    shaka: named.shaka,
    name: SAMVATSARA[named.samIndex - 1]
  };
}

export function doubledMonths(days) {
  const adhika = new Set();
  const nija = new Set();
  for (const day of days) (day.adhika ? adhika : nija).add(day.month);
  const both = new Set();
  for (const month of adhika) if (nija.has(month)) both.add(month);
  return both;
}

function tithiWords(spec) {
  const key = spec.n === 15 ? (spec.paksha === "shukla" ? "purnima" : "amavasya") : spec.n;
  return [PAKSHA_SHORT[spec.paksha], TITHI_SHORT[key], MONTHS[spec.month]];
}

function pakshaDetail(spec) {
  const [paksha, tithi] = tithiWords(spec);
  return [`${paksha[0]} ${tithi[0]}`, `${paksha[1]} ${tithi[1]}`];
}

function monthDetail(spec, kind) {
  const [paksha, tithi, month] = tithiWords(spec);
  const body = [
    `${month[0]} ${paksha[0]} ${tithi[0]}`,
    `${month[1]} ${paksha[1]} ${tithi[1]}`
  ];
  if (!kind) return body;
  return [`${kind} · ${body[0]}`, `${kind} · ${body[1]}`];
}

function inYear(meta, month, day) {
  const years = [Number(meta.start.slice(0, 4)), Number(addDays(meta.end, -1).slice(0, 4))];
  const found = [];
  for (const year of new Set(years)) {
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const [y, m, d] = iso.split("-").map(Number);
    const check = new Date(Date.UTC(y, m - 1, d));
    const real = check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d;
    if (real && iso >= meta.start && iso < meta.end) found.push(iso);
  }
  return found;
}

export function collectObservances(days, meta, today, showLunar) {
  const rows = [];
  const window = civilWindow(today);
  GENERAL.forEach((item, index) => {
    let iso = null;
    if (item.when === "tithi") iso = matchDate(days, item);
    else if (item.when === "nishita" || item.when === "madhyahna") iso = momentDate(days, item, item.when);
    else if (item.when === "varalakshmi") iso = varalakshmi(days);
    else if (item.when === "sankranti") iso = sankrantiIso(item.rashi, item.shift || 0, meta.start, meta.end);
    if (!iso || iso < meta.start || iso >= meta.end) return;
    let detail = item.detail || null;
    if (item.when === "tithi") detail = pakshaDetail(item);
    if (item.when === "varalakshmi") {
      detail = [
        `${MONTHS[4][0]} ${PAKSHA_SHORT.shukla[0]} Friday`,
        `${MONTHS[4][1]} ${PAKSHA_SHORT.shukla[1]} Friday`
      ];
    }
    rows.push({ type: "general", iso, name: item.name, detail, index });
  });
  ENGLISH.forEach((item) => {
    for (const iso of inYear(meta, item.month, item.day)) {
      if (iso < window.min || iso > window.max) continue;
      rows.push({
        type: "english",
        iso,
        name: item.name,
        detail: [item.kind, item.kind],
        index: item.index
      });
    }
  });
  if (showLunar) {
    for (const item of TITHI_DAYS) {
      const iso = matchDate(days, item);
      if (!iso || iso < meta.start || iso >= meta.end) continue;
      rows.push({
        type: "tithi",
        iso,
        name: item.name,
        detail: monthDetail(item, item.kind),
        index: item.index
      });
    }
    for (const item of AVATARA) {
      const iso = matchDate(days, item);
      if (!iso || iso < meta.start || iso >= meta.end) continue;
      rows.push({
        type: "avatara",
        iso,
        name: item.name,
        detail: monthDetail(item, null),
        index: item.index
      });
    }
  }
  const rank = { general: 0, english: 1, tithi: 2, avatara: 3 };
  rows.sort((a, b) => a.iso.localeCompare(b.iso) || rank[a.type] - rank[b.type] || a.index - b.index);
  return rows;
}

function countDays(start, end) {
  let count = 0;
  for (let iso = start; iso < end; iso = addDays(iso, 1)) count += 1;
  return count;
}

export function loadYear(placeId, gregYear, today, onProgress) {
  const key = `${placeId}|${gregYear}|${today}`;
  if (yearCache.has(key)) return Promise.resolve(yearCache.get(key));
  if (yearInflight.has(key)) return yearInflight.get(key);
  const job = (async () => {
    const meta = yearMeta(placeId, gregYear);
    const total = countDays(meta.start, meta.end);
    const days = [];
    let done = 0;
    for (let iso = meta.start; iso < meta.end;) {
      const slice = addDays(iso, 12);
      for (; iso < meta.end && iso < slice; iso = addDays(iso, 1)) {
        days.push(withSam(placeId, getDay(placeId, iso)));
        done += 1;
      }
      if (onProgress) onProgress(done, total);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const showLunar = Math.abs(gregYear - teluguGreg(placeId, today)) <= 1;
    const bundle = {
      meta,
      days,
      doubled: doubledMonths(days),
      rows: collectObservances(days, meta, today, showLunar)
    };
    yearCache.set(key, bundle);
    return bundle;
  })();
  yearInflight.set(key, job);
  job.finally(() => yearInflight.delete(key));
  return job;
}

function karanaPair(name) {
  const key = String(name).toLowerCase().replace(/[\s_-]/g, "");
  const index = KARANA_KEY[key];
  if (index == null) return [String(name), String(name)];
  return KARANA[index];
}

// The sunrise tithi can end after the next sunrise. The library closes that span at the next sunrise, so the end is read from the later morning.
export function tithiEndMs(placeId, day) {
  const target = day.tithiIndex;
  const month = day.month;
  const adhika = !!day.adhika;
  let cursor = day;
  for (let guard = 0; guard < 4; guard += 1) {
    const span = cursor.spans.find((item) => item.index === target && item.start <= cursor.sunrise && cursor.sunrise < item.end);
    if (!span) return cursor.sunrise;
    const next = getDay(placeId, addDays(cursor.iso, 1));
    const same = next.tithiIndex === target && next.month === month && !!next.adhika === adhika;
    if (!same || span.end < cursor.nextSunrise - 60 * 1000) return span.end;
    cursor = next;
  }
  return cursor.sunrise;
}

// One muhurta is a fifteenth of the night from the previous sunset to this sunrise. Brahma muhurta ends one muhurta before sunrise.
export function brahmaMuhurta(sunrise, previousSunset) {
  const muhurta = (sunrise - previousSunset) / 15;
  return { start: sunrise - 2 * muhurta, end: sunrise - muhurta };
}

export function speech(day, lipi, doubled) {
  const i = lipi === "te" ? 1 : 0;
  const uttara = day.sunRashi <= 2 || day.sunRashi >= 9;
  let masa = MONTHS[day.month][i];
  if (doubled && doubled.has(day.month)) {
    masa = `${day.adhika ? (i ? "అధిక" : "अधिक") : (i ? "నిజ" : "निज")} ${masa}`;
  }
  const tithiKey = day.n === 15 ? (day.paksha === "shukla" ? "purnima" : "amavasya") : day.n;
  const karana = karanaPair(day.karana);
  return [
    `${SAMVATSARA[day.samIndex - 1][i]}${i ? " నామ సంవత్సరే" : " नाम संवत्सरे"}`,
    AYANA[uttara ? "uttara" : "dakshina"][i],
    RITU[day.month][i],
    `${masa}${i ? " మాసే" : " मासे"}`,
    PAKSHA[day.paksha][i],
    `${TITHI_LOC[tithiKey][i]}${i ? " తిథౌ" : " तिथौ"}`,
    VASARA[day.vara][i],
    `${NAKSHATRA[day.nakshatra][i]}${i ? " నక్షత్రే" : " नक्षत्रे"}`,
    `${YOGA[day.yoga][i]}${i ? " యోగే" : " योगे"}`,
    `${karana[i]}${i ? " కరణే" : " करणे"}`
  ];
}

const READING_BLANK = "___________";

export function fullText(day, lipi, doubled, placeId) {
  const i = lipi === "te" ? 1 : 0;
  const clock = speech(day, lipi, doubled).slice(0, 8).join(", ");
  return `${FULL_BEFORE[i]}${AREA[placeId][i]}${FULL_MID[i]}${clock}${FULL_AFTER[i]}${READING_BLANK}${FULL_TAIL[i]}${READING_BLANK}${FULL_END[i]}`;
}

export function moonPhase(day) {
  if (day.paksha === "krishna" && day.n === 15) return "new";
  const shape = day.paksha === "shukla" ? day.n : 15 - day.n;
  const group = shape <= 3 ? "m1" : shape <= 6 ? "m4" : shape <= 9 ? "m7" : shape <= 12 ? "m10" : "m13";
  return day.paksha === "krishna" ? `photo ${group} wan` : `photo ${group}`;
}
