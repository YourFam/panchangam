import { PLACES, TYPES, WEEKDAYS } from "./words.js";
import {
  prepare, speech, fullText, moonPhase, formatDate, formatClock, loadYear,
  teluguGreg, civilWindow, todayIso, addDays
} from "./engine.js";

const TODAY = todayIso();
const WINDOW = civilWindow(TODAY);
const SUN = {
  rise: ["सूर्योदय", "సూర్యోదయం"],
  set: ["सूर्यास्त", "సూర్యాస్తమయం"]
};

const state = {
  place: "gurugram",
  iso: TODAY,
  lipi: "deva",
  theme: "dark",
  view: "day",
  yearOffset: 0,
  full: false,
  name: "",
  gotra: ""
};

let dayToken = 0;
let yearToken = 0;
let shown = null;

const $ = (id) => document.getElementById(id);

function readStore() {
  try {
    state.name = localStorage.getItem("panchangam-name") || "";
    state.gotra = localStorage.getItem("panchangam-gotra") || "";
    const theme = localStorage.getItem("panchangam-theme");
    const lipi = localStorage.getItem("panchangam-lipi");
    if (theme === "light" || theme === "dark") state.theme = theme;
    if (lipi === "te" || lipi === "deva") state.lipi = lipi;
  } catch {
    /* The page still works when storage is blocked. */
  }
}

function writeStore() {
  try {
    localStorage.setItem("panchangam-name", state.name);
    localStorage.setItem("panchangam-gotra", state.gotra);
    localStorage.setItem("panchangam-theme", state.theme);
    localStorage.setItem("panchangam-lipi", state.lipi);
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
  $("theme").setAttribute("aria-pressed", state.theme === "light" ? "true" : "false");
  $("theme").setAttribute("aria-label", state.theme === "light" ? "Dark theme" : "Light theme");
  $("theme").textContent = state.theme === "light" ? "☾" : "☀";
  $("lipi").textContent = state.lipi === "deva" ? "తె" : "अ";
  $("lipi").setAttribute("aria-label", state.lipi === "deva" ? "Telugu script" : "Devanagari script");
  $("place").value = state.place;
  $("view-toggle").textContent = state.view === "day" ? "Year" : "Day";
  $("day").hidden = state.view !== "day";
  $("year").hidden = state.view !== "year";
}

function paintSpeech() {
  const day = prepare(state.place, state.iso);
  const doubled = doubledNow();
  const list = $("short");
  list.replaceChildren();
  for (const line of speech(day, state.lipi, doubled)) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
  $("full").textContent = fullText(day, state.lipi, doubled, state.place, state.name, state.gotra);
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
  $("rise").textContent = formatClock(day.sunrise);
  $("set").textContent = formatClock(day.sunset);
  paintSpeech();
  $("full").hidden = !state.full;
  $("who").hidden = !state.full;
  $("full-btn").setAttribute("aria-expanded", state.full ? "true" : "false");
  $("full-btn").textContent = state.full ? "Hide reading" : "Full reading";
  $("obs").replaceChildren();
  $("day-status").textContent = "Reading this year…";
}

function paintRows(target, rows, withWhen) {
  target.replaceChildren();
  const i = lipiIndex();
  for (const row of rows) {
    const node = document.createElement(withWhen ? "button" : "article");
    node.className = `card ${row.type}`;
    if (withWhen) node.type = "button";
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
        state.view = "day";
        render();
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
    $("year-status").textContent = "";
  } catch (error) {
    if (token !== yearToken) return;
    $("year-status").textContent = "This year could not be read.";
    console.error(error);
  }
}

function render() {
  applyChrome();
  if (state.view === "day") fillDay();
  else fillYear();
}

function bind() {
  $("place").addEventListener("change", () => {
    if (!PLACES[$("place").value]) return;
    state.place = $("place").value;
    state.yearOffset = 0;
    render();
  });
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
  $("view-toggle").addEventListener("click", () => {
    state.view = state.view === "day" ? "year" : "day";
    render();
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
  $("full-btn").addEventListener("click", () => {
    state.full = !state.full;
    $("full").hidden = !state.full;
    $("who").hidden = !state.full;
    $("full-btn").setAttribute("aria-expanded", state.full ? "true" : "false");
    $("full-btn").textContent = state.full ? "Hide reading" : "Full reading";
  });
  const onWho = () => {
    state.name = $("name").value;
    state.gotra = $("gotra").value;
    writeStore();
    paintSpeech();
  };
  $("name").addEventListener("input", onWho);
  $("gotra").addEventListener("input", onWho);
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
$("name").value = state.name;
$("gotra").value = state.gotra;
bind();
render();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
