import { readFileSync } from "node:fs";
import { GENERAL, ENGLISH, TITHI_DAYS, AVATARA } from "./lists.js";
import { parseSlokas, slokaCite } from "./slokas.js";
import {
  addDays, prepare, yearMeta, getDay, withSam, collectObservances, speech, fullText, formatClock,
  tithiEndMs, brahmaMuhurta, istIso
} from "./engine.js";

function fail(message) {
  console.error(message);
  process.exit(1);
}

function assert(cond, message) {
  if (!cond) fail(message);
}

const day = prepare("gurugram", "2026-12-08");
const deva = speech(day, "deva", new Set());
const te = speech(day, "te", new Set());
console.log(deva.join("\n"));
console.log(formatClock(day.sunrise), formatClock(day.sunset), "karana", day.karana, "nakshatra", day.nakshatra, "yoga", day.yoga);

assert(day.samIndex === 40 && day.shaka === 1948, `sam ${day.samIndex} shaka ${day.shaka}`);
assert(day.month === 7 && !day.adhika, `month ${day.month} adhika ${day.adhika}`);
assert(day.paksha === "krishna" && day.n === 15, `paksha ${day.paksha} ${day.n}`);
assert(day.vara === 2, `vara ${day.vara}`);
assert(day.sunRashi >= 3 && day.sunRashi <= 8, `rashi ${day.sunRashi}`);
assert(deva[0] === "पराभव नाम संवत्सरे", deva[0]);
assert(deva[1] === "दक्षिणायने", deva[1]);
assert(deva[2] === "शरद् ऋतौ", deva[2]);
assert(deva[3] === "कार्तिक मासे", deva[3]);
assert(deva[4] === "कृष्ण पक्षे", deva[4]);
assert(deva[5] === "अमावास्यायाम् तिथौ", deva[5]);
assert(deva[6] === "भौमवासरे", deva[6]);
assert(deva[7].endsWith(" नक्षत्रे"), deva[7]);
assert(deva[8].endsWith(" योगे"), deva[8]);
assert(deva[9].endsWith(" करणे"), deva[9]);
assert(te[0] === "పరాభవ నామ సంవత్సరే", te[0]);
assert(te[1] === "దక్షిణాయనే", te[1]);
assert(te[6] === "భౌమవాసరే", te[6]);
assert(formatClock(day.sunrise).endsWith("AM"), formatClock(day.sunrise));

const slokas = parseSlokas(readFileSync(new URL("./slokas.md", import.meta.url), "utf8"));
assert(slokas.length === 11, `slokas ${slokas.length}`);
assert(slokas[0].ref === "Bhagavad Gita 6.5" && slokas[3].ref === "Bhagavad Gita 2.3", slokas.map((s) => s.ref).join(", "));
assert(slokas.every((s) => s.verse.includes("\n") && s.source.length > 80 && !s.meaning), "sloka shape");
assert(slokas[0].source.startsWith("Let a man raise himself"), slokas[0].source.slice(0, 40));
assert(slokas[3].source.includes("Yield not to unmanliness"), "2.3 source");
assert(slokas[10].source.includes("worshipping Him with his proper duty"), "18.46 source");
assert(slokaCite("Bhagavad Gita 6.5", "deva") === "भगवद्गीता 6.5", slokaCite("Bhagavad Gita 6.5", "deva"));
assert(slokaCite("Bhagavad Gita 18.46", "te") === "భగవద్గీత 18.46", slokaCite("Bhagavad Gita 18.46", "te"));
assert(formatClock(day.sunset).endsWith("PM"), formatClock(day.sunset));
const tithiEnd = tithiEndMs("gurugram", day);
assert(formatClock(tithiEnd) === "6:21 AM" && istIso(new Date(tithiEnd)) === "2026-12-09", formatClock(tithiEnd));
const ninth = prepare("gurugram", "2026-12-09");
assert(formatClock(tithiEndMs("gurugram", ninth)) === "8:46 AM", formatClock(tithiEndMs("gurugram", ninth)));
const brahma = brahmaMuhurta(day.sunrise, getDay("gurugram", addDays(day.iso, -1)).sunset);
assert(formatClock(brahma.start) === "5:12 AM" && formatClock(brahma.end) === "6:07 AM", `${formatClock(brahma.start)} ${formatClock(brahma.end)}`);

const full = fullText(day, "deva", new Set(), "gurugram");
assert(full.includes("गुरुग्रामनगरे"), "place");
assert(full.includes("श्रीमान् ___________ सगोत्रः ___________ शर्माभिधेयः"), "blanks");
assert(full.includes("शुभयोगे") && full.includes("धर्मपत्नी समेतोऽहम्"), "ending");
assert(!full.includes(deva[8]), "full reading keeps the fixed yoga");
const hyd = fullText(day, "deva", new Set(), "hyderabad");
assert(hyd.includes("भाग्यनगरे"), hyd.slice(80, 180));

const kshaya = prepare("gurugram", "2026-03-19");
assert(kshaya.month === 11 && kshaya.paksha === "krishna" && kshaya.n === 15, `kshaya month ${kshaya.month} ${kshaya.paksha} ${kshaya.n}`);
assert(kshaya.samIndex === 39, `kshaya sam ${kshaya.samIndex}`);
const meta = yearMeta("gurugram", 2026);
assert(meta.chaitra === "2026-03-20", `chaitra ${meta.chaitra}`);
assert(meta.start === "2026-03-19", `ugadi ${meta.start}`);
assert(meta.samIndex === 40 && meta.name[0] === "पराभव", meta.name[0]);
assert(prepare("gurugram", meta.chaitra).month === 0, "chaitra month");

const started = Date.now();
const days = [];
for (let iso = meta.start; iso < meta.end; iso = addDays(iso, 1)) {
  days.push(withSam("gurugram", getDay("gurugram", iso)));
}
const rows = collectObservances(days, meta, "2026-12-08", true);
console.log(`year days ${days.length} rows ${rows.length} in ${Date.now() - started} ms`);

function missing(type, list) {
  const have = new Set(rows.filter((row) => row.type === type).map((row) => row.index));
  return list.filter((item) => !have.has(item.index)).map((item, index) => item.name?.[0] || item.name?.[1] || GENERAL[index]?.name?.[0] || index);
}

const generalMiss = GENERAL.map((item, index) => ({ ...item, index })).filter((item) => !rows.some((row) => row.type === "general" && row.index === item.index));
assert(generalMiss.length === 0, `general missing ${generalMiss.map((item) => item.name[0]).join(", ")}`);
assert(missing("english", ENGLISH).length === 0, `english missing ${missing("english", ENGLISH).join(", ")}`);
assert(missing("tithi", TITHI_DAYS).length === 0, `tithi missing ${missing("tithi", TITHI_DAYS).join(", ")}`);
assert(missing("avatara", AVATARA).length === 0, `avatara missing ${missing("avatara", AVATARA).join(", ")}`);

const ugadi = rows.find((row) => row.type === "general" && row.name[0] === "उगादि");
assert(ugadi && ugadi.iso === "2026-03-19", JSON.stringify(ugadi));
assert(rows.filter((row) => row.iso === "2026-12-08").length === 0, "8 Dec should be a plain morning");

const janma = rows.find((row) => row.name[0] === "कृष्णाष्टमी");
assert(janma && janma.iso === "2026-09-04", janma && janma.iso);
const doubled = new Set([2]);
const adhikaDay = days.find((item) => item.adhika);
const nijaDay = days.find((item) => item.month === 2 && !item.adhika);
assert(adhikaDay && adhikaDay.month === 2, "2026 has adhika Jyeshtha");
assert(speech(adhikaDay, "deva", doubled)[3] === "अधिक ज्येष्ठ मासे", speech(adhikaDay, "deva", doubled)[3]);
assert(speech(nijaDay, "deva", doubled)[3] === "निज ज्येष्ठ मासे", speech(nijaDay, "deva", doubled)[3]);
const jyeshthaPurnima = rows.find((row) => row.type === "tithi" && row.name[1].includes("పాకలపాటి గురువుగారి") && !row.name[1].includes("శివరాత్రి"));
assert(jyeshthaPurnima && jyeshthaPurnima.iso === "2026-06-29", jyeshthaPurnima && jyeshthaPurnima.iso);

const makara = rows.find((row) => row.name[0] === "मकरसङ्क्रान्ति");
const bhogi = rows.find((row) => row.name[0] === "भोगि");
const kanuma = rows.find((row) => row.name[0] === "कानुमु");
const dhanus = rows.find((row) => row.name[0] === "धनुर्मास आरम्भ");
assert(makara && bhogi && kanuma && dhanus, "sankranti rows");
assert(bhogi.iso === addDays(makara.iso, -1) && kanuma.iso === addDays(makara.iso, 1), `${bhogi.iso} ${makara.iso} ${kanuma.iso}`);
assert(dhanus.iso.startsWith("2026-12") && makara.iso.startsWith("2027-01"), `${dhanus.iso} ${makara.iso}`);

const maha = rows.find((row) => row.name[0] === "महाशिवरात्रि");
const paka = rows.find((row) => row.type === "tithi" && row.name[1].includes("పాకలపాటి") && row.name[1].includes("శివరాత్రి"));
assert(maha && paka && maha.iso !== paka.iso, `shivaratri ${maha && maha.iso} ${paka && paka.iso}`);

const metaHyd = yearMeta("hyderabad", 2026);
const hydDays = [];
for (let iso = metaHyd.start; iso < metaHyd.end; iso = addDays(iso, 1)) {
  hydDays.push(getDay("hyderabad", iso));
}
const hydRows = collectObservances(hydDays, metaHyd, "2026-12-08", true);
const hydMakara = hydRows.find((row) => row.name[0] === "मकरसङ्क्रान्ति");
assert(hydMakara && hydMakara.iso === makara.iso, `makara place ${hydMakara && hydMakara.iso} ${makara.iso}`);

const far = yearMeta("gurugram", 2021);
const farDays = [];
for (let iso = far.start; iso < far.end; iso = addDays(iso, 1)) farDays.push(getDay("gurugram", iso));
const farRows = collectObservances(farDays, far, "2026-12-08", false);
assert(farRows.some((row) => row.type === "general"), "general holidays remain five Telugu years back");
assert(!farRows.some((row) => row.type === "tithi" || row.type === "avatara"), "tithi and avatara stay within one Telugu year");
assert(farRows.some((row) => row.type === "english"), "english dates cover the longer civil window");

console.log("check ok");
console.log("Ugadi", ugadi.iso, "Makara", makara.iso, "Dhanus", dhanus.iso, "Maha Shivaratri", maha.iso, "Pakalapati", paka.iso);
