import * as e from "./engine.js";
import { demoGlossary, demoSegments } from "./demo.js";

const STORE = "tarjuma-v1";
const DEMO_NOTE = "Demo text, with mistakes put in on purpose. Click a translation to change it.";
const $ = (id) => document.getElementById(id);
const code = () => (state.lang === "prs" ? "prs" : "ps");
let filter = null;
let editing = -1;
let state = restore();

function demo(lang = "ps") {
  return { lang, demo: true, docs: { ps: demoSegments("ps"), prs: demoSegments("prs") }, glossary: demoGlossary() };
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved?.docs?.ps && saved.docs.prs && Array.isArray(saved.glossary)) return saved;
  } catch { /* nothing saved, or storage is blocked */ }
  return demo();
}

function commit(changes, message) {
  state = { ...state, ...changes };
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* the checks still work without saving */ }
  render();
  if (message) toast(message);
}

const segments = () => state.docs[state.lang];
const setSegments = (list, message) => commit({ docs: { ...state.docs, [state.lang]: list } }, message);
const setTarget = (i, target, message) => setSegments(segments().map((s, j) => (j === i ? { ...s, target } : s)), message);

/** Builds elements from data, so pasted text is always text and never markup. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "on") for (const [type, fn] of Object.entries(value)) node.addEventListener(type, fn);
    else if (key in node && key !== "lang") node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

function marked(target) {
  const out = [];
  let at = 0;
  for (const [a, b, rule] of e.marks(target, state.lang)) {
    out.push(target.slice(at, a), el("mark", { className: e.RULES[rule].level, title: e.RULES[rule].name }, target.slice(a, b)));
    at = b;
  }
  return [...out, target.slice(at)];
}

function targetCell(s, i) {
  if (editing === i) {
    const area = el("textarea", { dir: "rtl", lang: code(), value: s.target, rows: 2, ariaLabel: `Translation of line ${i + 1}` });
    const save = () => { if (editing !== i) return; editing = -1; setTarget(i, area.value); };
    area.addEventListener("blur", save);
    area.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { editing = -1; render(); }
      if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); save(); }
    });
    return area;
  }
  return el("button", { type: "button", className: `text${s.target.trim() ? "" : " blank"}`, dir: "rtl", lang: code(), title: "Click to change", on: { click: () => { editing = i; render(); $("lines").querySelector("textarea")?.focus(); } } },
    ...(s.target.trim() ? marked(s.target) : ["…"]));
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function render() {
  const list = segments();
  const results = e.checkAll(list, state.lang, { glossary: state.glossary });
  const all = results.flat();
  const s = e.score(results);

  $("langs").replaceChildren(...Object.entries(e.LANGS).map(([lang, name]) =>
    el("button", { type: "button", ariaPressed: String(lang === state.lang), on: { click: () => { editing = -1; filter = null; commit({ lang }); } } }, name)));

  const count = (level, n, label) => el("button", { type: "button", className: level ?? "", ariaPressed: String(filter === level), on: { click: () => { filter = level; render(); } } }, el("b", {}, String(n)), label);
  $("counts").replaceChildren(count(null, s.lines, s.lines === 1 ? "line" : "lines"), count("error", s.error, s.error === 1 ? "error" : "errors"), count("check", s.check, "to check"), count("style", s.style, "style"));

  const fixable = all.filter((i) => i.fixable).length;
  $("fixall").hidden = !fixable;
  $("fixall").textContent = `Fix ${plural(fixable, "style slip")}`;
  $("note").textContent = state.demo ? DEMO_NOTE : `${s.clean} of ${plural(s.lines, "line")} ${s.clean === 1 ? "has" : "have"} nothing to report. Click a translation to change it.`;

  const rows = list.map((seg, i) => [seg, i]).filter(([, i]) => !filter || results[i].some((x) => x.level === filter));
  $("lines").replaceChildren(...(rows.length ? rows.map(([seg, i]) => el("li", { className: "line" },
    el("span", { className: "num" }, String(i + 1)), el("div", { className: "src" }, seg.source), el("div", { className: "tgt" }, targetCell(seg, i)),
    results[i].length ? el("ul", { className: "issues" }, ...results[i].map((x) => el("li", { className: x.level },
      el("span", { className: "pill" }, e.RULES[x.rule].name), el("span", {}, x.text),
      x.fixable ? el("button", { type: "button", on: { click: () => setTarget(i, e.fix(seg.target, state.lang, x.rule), "Fixed.") } }, "Fix") : null))) : null))
    : [el("li", { className: "empty" }, "Nothing here. That's good.")]));

  const kinds = Object.entries(e.RULES).map(([rule, r]) => [r, all.filter((i) => i.rule === rule).length]).filter(([, n]) => n);
  $("kinds").replaceChildren(...(kinds.length ? kinds.map(([r, n]) => el("li", {}, r.name, el("b", { className: r.level }, String(n)))) : [el("li", {}, "Nothing left to look at.")]));

  $("term-lang").textContent = e.LANGS[state.lang];
  $("term-to").placeholder = state.lang === "ps" ? "پښتو" : "دری";
  $("terms").replaceChildren(...state.glossary.map((g, i) => el("tr", {}, el("td", {}, g.en), el("td", { dir: "rtl", lang: code() }, g[state.lang] || "…"),
    el("td", {}, el("button", { type: "button", ariaLabel: `Remove ${g.en}`, on: { click: () => commit({ glossary: state.glossary.filter((_, j) => j !== i) }) } }, "×")))));
}

let timer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("on");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("on"), 3600);
}

$("fixall").addEventListener("click", () => {
  const before = e.checkAll(segments(), state.lang).flat().filter((i) => i.fixable).length;
  setSegments(segments().map((s) => ({ ...s, target: ["letters", "digits", "punctuation", "spacing"].reduce((t, rule) => e.fix(t, state.lang, rule), s.target) })), `${plural(before, "style slip")} fixed.`);
});
$("term-form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const en = $("term-en").value.trim();
  const to = $("term-to").value.trim();
  if (!en || !to) return;
  const old = state.glossary.find((g) => g.en.toLowerCase() === en.toLowerCase());
  commit({ glossary: old ? state.glossary.map((g) => (g === old ? { ...g, [state.lang]: to } : g)) : [...state.glossary, { en, ps: "", prs: "", [state.lang]: to }] });
  $("term-form").reset();
  $("term-en").focus();
});
$("paste").addEventListener("click", () => {
  $("in-label").firstChild.textContent = e.LANGS[state.lang];
  $("in-target").lang = code();
  $("dialog").showModal();
});
$("cancel").addEventListener("click", () => $("dialog").close());
$("paste-form").addEventListener("submit", () => {
  const { segments: list, extra } = e.pair($("in-source").value, $("in-target").value);
  if (!list.length) return;
  filter = null; editing = -1;
  commit({ demo: false, docs: { ...state.docs, [state.lang]: list } }, extra ? `The translation has ${plural(extra, "line")} more than the English. Check that the lines match.` : `${plural(list.length, "line")} checked.`);
  $("paste-form").reset();
});
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(segments().map((s) => s.target).join("\n")); toast("Translation copied."); } catch { toast("Copying is blocked here."); }
});
$("report").addEventListener("click", () => {
  const list = segments();
  const url = URL.createObjectURL(new Blob(["\ufeff", e.reportCSV(list, e.checkAll(list, state.lang, { glossary: state.glossary }), state.lang)], { type: "text/csv" }));
  el("a", { href: url, download: `translation-check-${state.lang}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("reset").addEventListener("click", () => { filter = null; editing = -1; commit(demo(state.lang), "The demo text is back."); });
render();
