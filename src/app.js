import { MEANINGS } from "./meanings.js";
import { STOTRAS } from "./stotras.js";
import { slokaCite, slokaFor, toTelugu } from "./slokas.js";
import { PLACES, TYPES, WEEKDAYS } from "./words.js";
import {
  prepare, speech, fullText, moonPhase, formatDate, formatClock, loadYear,
  teluguGreg, civilWindow, todayIso, addDays, getDay, tithiEndMs, brahmaMuhurta, istIso
} from "./engine.js";

const TODAY = todayIso();
const WINDOW = civilWindow(TODAY);
const SUN = {
  rise: ["सूर्योदय", "సూర్యోదయం"],
  set: ["सूर्यास्त", "సూర్యాస్తమయం"],
  brahma: ["ब्रह्ममुहूर्त", "బ్రహ్మముహూర్తం"]
};

const state = {
  place: "gurugram",
  iso: TODAY,
  lipi: "deva",
  theme: "dark",
  view: "day",
  yearOffset: 0,
  stotra: "aditya",
  stotraSize: 0
};

let menuOpen = false;
let bannerDue = false;
let updateWaiting = false;
let updateCheck = null;

const UPDATE_KEY = "panchangam-update-pending";
const UPDATE_TIP = "An update is waiting.";
const UPDATE_FAIL = "Could not load the latest copy.";

let dayToken = 0;
let yearToken = 0;
let shown = null;
let meaningOpen = false;
let meaningIndex = -1;

const $ = (id) => document.getElementById(id);

function readStore() {
  try {
    const theme = localStorage.getItem("panchangam-theme");
    const lipi = localStorage.getItem("panchangam-lipi");
    const size = localStorage.getItem("panchangam-stotra-size");
    if (theme === "light" || theme === "dark") state.theme = theme;
    if (lipi === "te" || lipi === "deva") state.lipi = lipi;
    if (["-2", "-1", "0", "1", "2"].includes(size)) state.stotraSize = Number(size);
  } catch {
    /* The page still works when storage is blocked. */
  }
}

function writeStore() {
  try {
    localStorage.setItem("panchangam-theme", state.theme);
    localStorage.setItem("panchangam-lipi", state.lipi);
    localStorage.setItem("panchangam-stotra-size", String(state.stotraSize));
  } catch {
    /* Ignore a blocked store. The reading itself does not depend on it. */
  }
}

function lipiIndex() {
  return state.lipi === "te" ? 1 : 0;
}

function baseGreg() {
  return teluguGreg(state.place, TODAY);
}

function doubledNow() {
  const greg = teluguGreg(state.place, state.iso);
  if (shown && shown.place === state.place && shown.greg === greg) return shown.bundle.doubled;
  return new Set();
}

function applyChrome() {
  document.body.classList.toggle("light", state.theme === "light");
  $("theme-color").setAttribute("content", state.theme === "light" ? "#F7F1E6" : "#1B1410");
  $("theme-value").textContent = state.theme === "light" ? "Light" : "Dark";
  $("theme").setAttribute("aria-label", state.theme === "light" ? "Theme, light. Switch to dark." : "Theme, dark. Switch to light.");
  $("lipi-value").textContent = state.lipi === "deva" ? "Devanagari" : "Telugu";
  $("lipi").setAttribute("aria-label", state.lipi === "deva" ? "Lipi, Devanagari. Switch to Telugu." : "Lipi, Telugu. Switch to Devanagari.");
  $("place").value = state.place;
  applyStotraSize();
  applyPanes();
}

function applyPanes() {
  $("menu-panel").hidden = !menuOpen;
  $("menu").setAttribute("aria-expanded", menuOpen ? "true" : "false");
  const reading = state.view === "stotras" || state.view === "stotra";
  $("back").hidden = menuOpen || state.view === "day";
  $("date-nav").hidden = menuOpen || state.view === "year" || state.view === "developer" || state.view === "numbers" || reading;
  $("day").hidden = menuOpen || state.view !== "day";
  $("sankalp").hidden = menuOpen || state.view !== "sankalp";
  $("year").hidden = menuOpen || state.view !== "year";
  $("stotras").hidden = menuOpen || state.view !== "stotras";
  $("stotra").hidden = menuOpen || state.view !== "stotra";
  $("developer").hidden = menuOpen || state.view !== "developer";
  $("numbers").hidden = menuOpen || state.view !== "numbers";
  document.body.classList.toggle("stotra-open", !menuOpen && state.view === "stotra");
  paintUpdate();
}

function setMenu(open) {
  menuOpen = open;
  applyPanes();
}

function show(view) {
  if (state.view === view) {
    setMenu(false);
    return;
  }
  closeMeaning();
  state.view = view;
  history.pushState({ view, stotra: state.stotra }, "");
  setMenu(false);
  render();
}

function showStotra(id) {
  closeMeaning();
  state.stotra = id;
  state.view = "stotra";
  history.pushState({ view: "stotra", stotra: id }, "");
  setMenu(false);
  render();
}

function applyStotraSize() {
  $("stotra").dataset.size = String(state.stotraSize);
  $("stotra-smaller").disabled = state.stotraSize <= -2;
  $("stotra-larger").disabled = state.stotraSize >= 2;
}

function authorLine(stotra) {
  const i = lipiIndex();
  const note = stotra.note?.[i] || "";
  const script = stotra.authorScript?.[i] || "";
  const main = [stotra.author, script].filter(Boolean).join(" — ");
  return [main, note].filter(Boolean).join(" ");
}

function paintStotraList() {
  const i = lipiIndex();
  const list = $("stotra-list");
  list.replaceChildren();
  for (const stotra of STOTRAS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stotra-name";
    button.textContent = stotra.name[i];
    button.addEventListener("click", () => showStotra(stotra.id));
    list.append(button);
  }
}

function paintStotra() {
  const stotra = STOTRAS.find((item) => item.id === state.stotra);
  if (!stotra) {
    state.view = "stotras";
    paintStotraList();
    return;
  }
  const i = lipiIndex();
  $("stotra-name").textContent = stotra.name[i];
  const author = $("stotra-author");
  const line = authorLine(stotra);
  author.textContent = line;
  author.hidden = !line;
  const body = $("stotra-body");
  body.replaceChildren();
  stotra.verses[i].forEach((verse, index) => {
    const para = document.createElement("p");
    para.className = "stotra-verse";
    para.append(verse);
    if (MEANINGS[stotra.id]?.[index]) para.append(meaningMark(index));
    body.append(para);
  });
  if (meaningOpen && MEANINGS[stotra.id]?.[meaningIndex]) fillMeaning(meaningIndex);
  else closeMeaning();
  body.scrollTop = 0;
}

function meaningMark(index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "meaning-mark";
  button.setAttribute("aria-label", "Meaning");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const d of [
    "M4 5.5h6.2A2.3 2.3 0 0 1 12.5 7.8V19H6.3A2.3 2.3 0 0 0 4 21.3z",
    "M20 5.5h-6.2A2.3 2.3 0 0 0 11.5 7.8V19h6.2A2.3 2.3 0 0 1 20 21.3z"
  ]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.7");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
  }
  button.append(svg);
  button.addEventListener("click", () => openMeaning(index));
  return button;
}

function fillMeaning(index) {
  const stotra = STOTRAS.find((item) => item.id === state.stotra);
  const entry = MEANINGS[stotra?.id]?.[index];
  if (!stotra || !entry) {
    closeMeaning();
    return;
  }
  meaningIndex = index;
  meaningOpen = true;
  $("meaning").hidden = false;
  $("meaning-verse").textContent = stotra.verses[lipiIndex()][index];
  const rows = $("meaning-words");
  rows.replaceChildren();
  for (const [word, sense] of entry.words) {
    const row = document.createElement("tr");
    const wordCell = document.createElement("td");
    const senseCell = document.createElement("td");
    wordCell.lang = "te";
    senseCell.lang = "te";
    wordCell.textContent = word;
    senseCell.textContent = sense;
    row.append(wordCell, senseCell);
    rows.append(row);
  }
  $("meaning-bhavam").textContent = entry.bhavam;
  const note = $("meaning-note");
  note.textContent = entry.note || "";
  note.hidden = !entry.note;
}

function openMeaning(index) {
  fillMeaning(index);
  $("meaning-body").scrollTop = 0;
}

function closeMeaning() {
  meaningOpen = false;
  meaningIndex = -1;
  $("meaning").hidden = true;
}

const TILL_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function tithiNote(endMs) {
  const endIso = istIso(new Date(endMs));
  const [, month, date] = endIso.split("-");
  return `(${date}-${TILL_MONTH[Number(month) - 1]}, ${formatClock(endMs)})`;
}

function paintSpeech() {
  const day = prepare(state.place, state.iso);
  const doubled = doubledNow();
  const lines = speech(day, state.lipi, doubled);
  const list = $("short");
  list.replaceChildren();
  lines.forEach((line, index) => {
    const item = document.createElement("li");
    if (index === 5) {
      const name = line.replace(/ (తిథౌ|तिथौ)$/, "");
      const note = document.createElement("span");
      note.className = "tithi-note";
      note.textContent = tithiNote(tithiEndMs(state.place, day));
      item.append(name, " ", note);
    } else {
      item.textContent = line;
    }
    list.append(item);
  });
  $("full").textContent = fullText(day, state.lipi, doubled, state.place);
}

function paintDay() {
  const day = prepare(state.place, state.iso);
  const i = lipiIndex();
  $("date").textContent = formatDate(state.iso);
  $("weekday").textContent = WEEKDAYS[day.vara];
  $("date-input").setAttribute("aria-label", `Choose a date, ${formatDate(state.iso)}`);
  $("date-input").value = state.iso;
  $("date-input").min = WINDOW.min;
  $("date-input").max = WINDOW.max;
  $("prev").disabled = state.iso <= WINDOW.min;
  $("next").disabled = state.iso >= WINDOW.max;
  $("moon").className = `moon ${moonPhase(day)}`;
  $("rise-label").textContent = SUN.rise[i];
  $("set-label").textContent = SUN.set[i];
  $("brahma-label").textContent = SUN.brahma[i];
  $("rise").textContent = formatClock(day.sunrise);
  $("set").textContent = formatClock(day.sunset);
  const brahma = brahmaMuhurta(day.sunrise, getDay(state.place, addDays(state.iso, -1)).sunset);
  $("brahma").textContent = `${formatClock(brahma.start)} – ${formatClock(brahma.end)}`;
  paintSpeech();
  paintSloka();
  $("obs").replaceChildren();
  $("day-status").textContent = state.view === "day" ? "Reading this year…" : "";
}

function paintSloka() {
  const sloka = slokaFor(state.iso);
  $("sloka-line").textContent = state.lipi === "te" ? toTelugu(sloka.verse) : sloka.verse;
  $("sloka-gloss").textContent = sloka.source;
  $("sloka-source").lang = state.lipi === "te" ? "te" : "sa";
  $("sloka-source").textContent = `- ${slokaCite(sloka.ref, state.lipi)}`;
}

function paintRows(target, rows, withWhen) {
  target.replaceChildren();
  const i = lipiIndex();
  for (const row of rows) {
    const node = document.createElement(withWhen ? "button" : "article");
    node.className = `card ${row.type}`;
    if (withWhen) {
      node.type = "button";
      node.dataset.iso = row.iso;
    }
    const grid = document.createElement("div");
    grid.className = "card-grid";
    const kind = document.createElement("div");
    kind.className = "kind";
    kind.textContent = TYPES[row.type][i];
    const facts = document.createElement("div");
    facts.className = "facts";
    const name = document.createElement("p");
    name.className = "name";
    name.textContent = row.name[i];
    facts.append(name);
    const bits = [];
    if (withWhen) {
      const when = prepare(state.place, row.iso);
      bits.push(`${formatDate(row.iso)} · ${WEEKDAYS[when.vara]}`);
    }
    if (row.detail) bits.push(row.detail[i]);
    if (bits.length) {
      const detail = document.createElement("p");
      detail.className = "detail";
      detail.textContent = bits.join(" · ");
      facts.append(detail);
    }
    grid.append(kind, facts);
    node.append(grid);
    if (withWhen) {
      node.addEventListener("click", () => {
        state.iso = row.iso;
        show("day");
      });
    }
    target.append(node);
  }
}

async function fillDay() {
  const token = ++dayToken;
  const place = state.place;
  const iso = state.iso;
  paintDay();
  const greg = teluguGreg(place, iso);
  try {
    const bundle = await loadYear(place, greg, TODAY, (done, total) => {
      if (token !== dayToken) return;
      $("day-status").textContent = `Reading this year… ${done} / ${total}`;
    });
    if (token !== dayToken || state.view !== "day" || state.place !== place || state.iso !== iso) return;
    shown = { place, greg, bundle };
    paintSpeech();
    paintRows($("obs"), bundle.rows.filter((row) => row.iso === iso), false);
    $("day-status").textContent = "";
  } catch (error) {
    if (token !== dayToken) return;
    $("day-status").textContent = "This morning could not be read.";
    console.error(error);
  }
}

async function fillYear() {
  const token = ++yearToken;
  const place = state.place;
  const offset = state.yearOffset;
  const greg = baseGreg() + offset;
  $("year-prev").disabled = offset <= -5;
  $("year-next").disabled = offset >= 5;
  $("year-name").textContent = "…";
  $("year-range").textContent = "";
  $("list").replaceChildren();
  $("list").scrollTop = 0;
  $("year-status").textContent = "Reading this year…";
  try {
    const bundle = await loadYear(place, greg, TODAY, (done, total) => {
      if (token !== yearToken) return;
      $("year-status").textContent = `Reading this year… ${done} / ${total}`;
    });
    if (token !== yearToken || state.view !== "year" || state.place !== place || state.yearOffset !== offset) return;
    $("year-name").textContent = bundle.meta.name[lipiIndex()];
    $("year-range").textContent = `${formatDate(bundle.meta.start)} – ${formatDate(addDays(bundle.meta.end, -1))}`;
    paintRows($("list"), bundle.rows, true);
    scrollYearToToday();
    $("year-status").textContent = "";
  } catch (error) {
    if (token !== yearToken) return;
    $("year-status").textContent = "This year could not be read.";
    console.error(error);
  }
}

function scrollYearToToday() {
  const list = $("list");
  if (state.yearOffset !== 0) return;
  const rows = [...list.children];
  const target = rows.find((row) => row.dataset.iso >= TODAY) || rows.at(-1);
  if (target) list.scrollTop = target.offsetTop;
}

function render() {
  applyChrome();
  if (state.view === "year") fillYear();
  else if (state.view === "sankalp") paintDay();
  else if (state.view === "stotras") paintStotraList();
  else if (state.view === "stotra") paintStotra();
  else if (state.view === "day") fillDay();
}

function stepStotraSize(delta) {
  const next = state.stotraSize + delta;
  if (next < -2 || next > 2) return;
  state.stotraSize = next;
  writeStore();
  applyStotraSize();
}

function readUpdatePending() {
  try {
    return localStorage.getItem(UPDATE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeUpdatePending(pending) {
  try {
    if (pending) localStorage.setItem(UPDATE_KEY, "1");
    else localStorage.removeItem(UPDATE_KEY);
  } catch {
    /* The reading still works when storage is blocked. */
  }
}

function paintUpdate() {
  $("update-dot").hidden = !updateWaiting;
  $("menu").setAttribute("aria-label", updateWaiting ? "Menu. An update is waiting." : "Menu");
  const status = $("reload-status");
  if (status.textContent !== UPDATE_FAIL) status.textContent = updateWaiting ? UPDATE_TIP : "";
  $("update-banner").hidden = !(bannerDue && updateWaiting && !menuOpen && state.view === "day");
}

function noteUpdate(waiting) {
  updateWaiting = waiting;
  writeUpdatePending(waiting);
  if (!waiting) bannerDue = false;
  paintUpdate();
}

function checkForUpdate() {
  if (updateCheck) return updateCheck;
  updateCheck = (async () => {
    try {
      // A new query is not the saved copy. The check only looks.
      const probe = new URL("build.txt", location.href);
      probe.searchParams.set("fresh", String(Date.now()));
      const response = await fetch(probe.href, { cache: "reload" });
      if (!response.ok) return;
      const remote = (await response.text()).trim();
      if (!/^[a-f0-9]{16}$/.test(remote)) return;
      noteUpdate(remote !== BUILD_ID);
    } catch {
      /* Offline keeps a notice that was already saved. */
    }
  })().finally(() => {
    updateCheck = null;
  });
  return updateCheck;
}

function dropFreshQuery() {
  const url = new URL(location.href);
  if (!url.searchParams.has("fresh")) return;
  url.searchParams.delete("fresh");
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}

async function reloadLatest() {
  const button = $("reload-latest");
  if (button.disabled) return;
  button.disabled = true;
  $("reload-status").textContent = "";
  const probe = new URL(location.href);
  probe.searchParams.set("fresh", String(Date.now()));
  try {
    // A new query is not the saved copy. A plain reload is served from that copy.
    const response = await fetch(probe.href, { cache: "reload" });
    const html = await response.text();
    if (!response.ok || !html.includes("<title>Panchangam</title>")) throw new Error("stale");
  } catch {
    button.disabled = false;
    $("reload-status").textContent = UPDATE_FAIL;
    return;
  }
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    await Promise.all(["app.js", "css/app.css"].map(async (path) => {
      const asset = await fetch(new URL(path, location.href), { cache: "reload" });
      if (asset.ok) await asset.arrayBuffer();
    }));
  } catch {
    // The latest page was already reached. Reload onto it even if a cache delete fails.
  }
  writeUpdatePending(false);
  const next = new URL(location.href);
  next.searchParams.set("fresh", String(Date.now()));
  location.replace(next.href);
}

function bind() {
  $("place").addEventListener("change", () => {
    if (!PLACES[$("place").value]) return;
    state.place = $("place").value;
    state.yearOffset = 0;
    render();
  });
  $("menu").addEventListener("click", () => setMenu(!menuOpen));
  $("back").addEventListener("click", () => history.back());
  $("go-sankalp").addEventListener("click", () => show("sankalp"));
  $("go-stotras").addEventListener("click", () => show("stotras"));
  $("go-numbers").addEventListener("click", () => show("numbers"));
  $("go-year").addEventListener("click", () => show("year"));
  $("go-developer").addEventListener("click", () => show("developer"));
  $("stotra-smaller").addEventListener("click", () => stepStotraSize(-1));
  $("stotra-larger").addEventListener("click", () => stepStotraSize(1));
  $("lipi").addEventListener("click", () => {
    state.lipi = state.lipi === "deva" ? "te" : "deva";
    writeStore();
    render();
  });
  $("theme").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    writeStore();
    applyChrome();
  });
  $("reload-latest").addEventListener("click", () => { reloadLatest(); });
  $("meaning-close").addEventListener("click", closeMeaning);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (meaningOpen) {
      closeMeaning();
      return;
    }
    setMenu(false);
  });
  $("prev").addEventListener("click", () => {
    if (state.iso <= WINDOW.min) return;
    state.iso = addDays(state.iso, -1);
    render();
  });
  $("next").addEventListener("click", () => {
    if (state.iso >= WINDOW.max) return;
    state.iso = addDays(state.iso, 1);
    render();
  });
  $("date-input").addEventListener("click", () => {
    const input = $("date-input");
    if (typeof input.showPicker !== "function") return;
    try { input.showPicker(); } catch { /* a tap on the field opens it */ }
  });
  $("date-input").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (typeof $("date-input").showPicker !== "function") return;
    event.preventDefault();
    try { $("date-input").showPicker(); } catch { /* a tap on the field opens it */ }
  });
  $("date-input").addEventListener("change", () => {
    const value = $("date-input").value;
    if (!value) return;
    state.iso = value < WINDOW.min ? WINDOW.min : value > WINDOW.max ? WINDOW.max : value;
    render();
  });
  $("year-prev").addEventListener("click", () => {
    if (state.yearOffset <= -5) return;
    state.yearOffset -= 1;
    fillYear();
  });
  $("year-next").addEventListener("click", () => {
    if (state.yearOffset >= 5) return;
    state.yearOffset += 1;
    fillYear();
  });
}

readStore();
bannerDue = readUpdatePending();
updateWaiting = bannerDue;
dropFreshQuery();
history.replaceState({ view: "day", stotra: state.stotra }, "");
window.addEventListener("popstate", (event) => {
  closeMeaning();
  state.view = event.state?.view || "day";
  if (event.state?.stotra) state.stotra = event.state.stotra;
  setMenu(false);
  render();
});
bind();
render();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

checkForUpdate();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") checkForUpdate();
});
