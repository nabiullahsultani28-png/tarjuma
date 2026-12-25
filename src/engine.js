// Checks for English to Pashto ("ps") and Dari ("prs") translations. No page code here.
// The checks find likely mistakes. A person who knows the language decides.

export const LANGS = { ps: "Pashto", prs: "Dari" };
export const LEVELS = ["error", "check", "style"];

export const RULES = {
  empty: { name: "Not translated", level: "error" },
  number: { name: "Numbers", level: "error" },
  negation: { name: "Missing \u201cnot\u201d", level: "error" },
  placeholder: { name: "Codes and links", level: "error" },
  glossary: { name: "Agreed terms", level: "check" },
  english: { name: "Left in English", level: "check" },
  language: { name: "Wrong language", level: "check" },
  consistency: { name: "Same text, two versions", level: "check" },
  length: { name: "Length", level: "check" },
  letters: { name: "Letters", level: "style" },
  digits: { name: "Digits", level: "style" },
  punctuation: { name: "Punctuation", level: "style" },
  spacing: { name: "Spacing", level: "style" },
};

const PLACEHOLDER = /\{\{?[^{}]+\}?\}|%\d*\$?[sd]|<\/?[a-z][^>]*>|https?:\/\/\S*[^\s.,;:!?،؛؟]|[\w.+-]+@[\w-]+\.[\w.]*\w/gi;
const PASHTO_ONLY = /[ټډړږښڼڅځېۍګ]/;
const LETTER = "\\u0620-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FF\\u200C";
const ENGLISH_NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NUMBER_WORDS = {
  ps: { 1: ["یو", "یوه"], 2: ["دوه", "دوې"], 3: ["درې", "دري"], 4: ["څلور"], 5: ["پنځه"], 6: ["شپږ"], 7: ["اووه"], 8: ["اته"], 9: ["نهه"], 10: ["لس"], 11: ["یوولس"], 12: ["دولس"] },
  prs: { 1: ["یک"], 2: ["دو"], 3: ["سه"], 4: ["چهار"], 5: ["پنج"], 6: ["شش"], 7: ["هفت"], 8: ["هشت"], 9: ["نه"], 10: ["ده"], 11: ["یازده"], 12: ["دوازده"] },
};

const stripPlaceholders = (text) => text.replace(PLACEHOLDER, " ");
const words = (text) => text.match(new RegExp(`[${LETTER}]+`, "g")) ?? [];

/** Eastern digits to Western ones, both the Persian (۴) and the Arabic (٤) forms. */
export const westernDigits = (text) =>
  text.replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660);

/** Numbers and times in a text, written one way: "۱٬۲۵۰" and "1,250" both give "1250". */
export function numbersIn(text) {
  const plain = westernDigits(stripPlaceholders(text)).replace(/٬/g, ",").replace(/٫/g, ".");
  return [...plain.matchAll(/\d{1,2}:\d{2}|\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g)].map(([n]) =>
    n.includes(":") ? n.replace(/^0(?=\d)/, "") : String(Number(n.replaceAll(",", ""))));
}

function checkNumbers(source, target, lang) {
  const left = numbersIn(target);
  const said = new Set(words(target));
  const missing = [];
  for (const n of numbersIn(source)) {
    const at = left.indexOf(n);
    if (at >= 0) left.splice(at, 1);
    else if (!NUMBER_WORDS[lang][n]?.some((w) => said.has(w))) missing.push(n);
  }
  const spelled = ENGLISH_NUMBERS.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(source)).map((w) => String(ENGLISH_NUMBERS.indexOf(w)));
  const extra = left.filter((n) => !spelled.includes(n));
  if (missing.length && extra.length) return `The English says ${missing.join(", ")}. The translation says ${extra.join(", ")}.`;
  if (missing.length) return `${missing.join(", ")} is in the English but not in the translation.`;
  if (extra.length) return `${extra.join(", ")} is in the translation but not in the English.`;
  return null;
}

function checkNegation(source, target, lang) {
  if (!/\b(not|never|no|cannot|without|nothing|nobody)\b|n['\u2019]t\b/i.test(source)) return null;
  const said = words(target);
  const found = lang === "ps"
    ? said.some((w) => /^(مه|نه|نۀ|هېڅ|هیڅ|بې|پرته|نشي|نشئ|نشته|ناشوني)$/.test(w) || /^(نه|بې)\u200c/.test(w))
    : said.some((w) => /^(ن|هیچ|بدون$|بی\u200c|بی$)/.test(w));
  return found ? null : "The English says not to. The translation has no word for \u201cnot\u201d, so it may say the opposite.";
}

function checkPlaceholders(source, target) {
  const left = target.match(PLACEHOLDER) ?? [];
  const missing = (source.match(PLACEHOLDER) ?? []).filter((p) => {
    const at = left.indexOf(p);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  if (missing.length) return `${missing.join(", ")} has to stay exactly as it is, and it's missing here.`;
  return left.length ? `${left.join(", ")} isn't in the English.` : null;
}

const same = (text) => text.replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/گ/g, "ګ").replace(/\u200c/g, "").replace(/\s+/g, " ").trim();

function checkGlossary(source, target, lang, glossary) {
  return glossary.filter((g) => {
    const wanted = (g[lang] ?? "").split(/[،,]/).map(same).filter(Boolean);
    const term = g.en.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return term && wanted.length && new RegExp(`\\b${term}(s|es)?\\b`, "i").test(source) && !wanted.some((w) => same(target).includes(w));
  }).map((g) => `\u201c${g.en}\u201d should be \u201c${g[lang].split(/[،,]/)[0].trim()}\u201d in this project.`);
}

/** English words left in the translation. Names in the keep list and short codes like GPS are fine. */
export function englishIn(target, keep = []) {
  const allowed = new Set(keep.map((k) => k.toLowerCase()));
  return (stripPlaceholders(target).match(/[A-Za-z][A-Za-z'\u2019-]+/g) ?? []).filter((w) => !allowed.has(w.toLowerCase()) && !/^[A-Z]{2,5}$/.test(w));
}

/** Pieces of the translation to mark on screen, as [start, end, rule]. */
export function marks(target, lang) {
  const out = [];
  const find = (re, rule) => { for (const m of target.matchAll(re)) out.push([m.index, m.index + m[0].length, rule]); };
  const codes = [...target.matchAll(PLACEHOLDER)].map((m) => [m.index, m.index + m[0].length]);
  find(lang === "ps" ? /[كگ]/g : /[كيى]/g, "letters");
  if (lang === "prs") find(new RegExp(`[${LETTER}]*${PASHTO_ONLY.source}[${LETTER}]*`, "g"), "language");
  find(/[0-9٤٥٦]+(?:[:.,][0-9]+)*/g, "digits");
  find(/[,;?]/g, "punctuation");
  find(/ {2,}| +(?=[،؛؟.!:])/g, "spacing");
  if (lang === "prs") find(new RegExp(`(?<![${LETTER}])(?:ن?می) (?=[${LETTER}])`, "g"), "spacing");
  find(/[A-Za-z][A-Za-z'\u2019-]+/g, "english");
  return out
    .filter(([a, b]) => !codes.some(([c, d]) => a < d && b > c))
    .sort((x, y) => x[0] - y[0] || y[1] - x[1])
    .filter((m, i, all) => !all.slice(0, i).some((p) => p[1] > m[0]));
}

export function checkSegment({ source, target }, lang, { glossary = [], keep = [] } = {}) {
  const issues = [];
  const add = (rule, text) => text && issues.push({ rule, level: RULES[rule].level, text, fixable: false });
  source = source.trim();
  if (!source) return issues;
  if (!target.trim()) { add("empty", "There is no translation yet."); return issues; }
  if (target.trim() === source && /[a-z]{2}/i.test(source)) { add("empty", "The translation is still the English text."); return issues; }

  add("number", checkNumbers(source, target, lang));
  add("negation", checkNegation(source, target, lang));
  add("placeholder", checkPlaceholders(source, target));
  for (const text of checkGlossary(source, target, lang, glossary)) add("glossary", text);
  const english = englishIn(target, keep);
  if (english.length) add("english", `${english.join(", ")} is still in English.`);

  const said = words(stripPlaceholders(target));
  const pashto = said.filter((w) => PASHTO_ONLY.test(w));
  if (lang === "prs" && pashto.length) add("language", `${pashto.join("، ")} has letters that only Pashto uses.`);
  if (lang === "ps" && said.length >= 6 && !pashto.length) add("language", "No Pashto letters here. This may be Dari.");

  const ratio = target.trim().length / source.length;
  if (source.length >= 25 && (ratio < 0.45 || ratio > 2)) add("length", ratio < 1 ? "Much shorter than the English. Something may be left out." : "Much longer than the English. Something may be added.");

  const found = new Set(marks(target, lang).map((m) => m[2]));
  const style = {
    letters: lang === "ps" ? "Use Pashto ک and ګ in place of ك and گ." : "Use ک and ی in place of Arabic ك and ي.",
    digits: "Use ۱۲۳ all through the text.",
    punctuation: "Use ، ؛ ؟ in place of , ; ?",
    spacing: target.match(/(?:^|\s)ن?می [^\s]/) && lang === "prs" ? "Use a half-space after می, and single spaces." : "Extra space.",
  };
  for (const [rule, text] of Object.entries(style)) if (found.has(rule)) issues.push({ rule, level: "style", text, fixable: true });
  if (/\?\s*$/.test(source) && !/[؟?]\s*$/.test(target)) add("punctuation", "The English is a question. The translation doesn't end with ؟");
  return issues;
}

/** Checks a whole document, including text that repeats with two different translations. */
export function checkAll(segments, lang, options) {
  const versions = new Map();
  for (const s of segments) {
    const key = s.source.trim().toLowerCase();
    if (key && s.target.trim()) versions.set(key, (versions.get(key) ?? new Set()).add(same(s.target)));
  }
  return segments.map((s) => {
    const issues = checkSegment(s, lang, options);
    if (s.target.trim() && versions.get(s.source.trim().toLowerCase())?.size > 1)
      issues.push({ rule: "consistency", level: "check", text: "The same English text is translated in another way elsewhere.", fixable: false });
    return issues.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  });
}

/** Repairs only what has one right answer: letters, digits, punctuation or spacing. Codes stay as they are. */
export function fix(target, lang, rule) {
  const repair = {
    letters: (t) => (lang === "ps" ? t.replace(/ك/g, "ک").replace(/گ/g, "ګ") : t.replace(/ك/g, "ک").replace(/[يى]/g, "ی")),
    digits: (t) => westernDigits(t).replace(/(\d),(?=\d{3})/g, "$1٬").replace(/(\d)\.(?=\d)/g, "$1٫").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]),
    punctuation: (t) => t.replace(/([\d۰-۹]),(?=[\d۰-۹]{3})/g, "$1٬").replace(/,/g, "،").replace(/;/g, "؛").replace(/\?/g, "؟"),
    spacing: (t) => (lang === "prs" ? t.replace(new RegExp(`(?<![${LETTER}])(ن?می) +(?=[${LETTER}])`, "g"), "$1\u200c") : t).replace(/ {2,}/g, " ").replace(/ +(?=[،؛؟.!:])/g, ""),
  }[rule];
  if (!repair) return target;
  const codes = target.match(PLACEHOLDER) ?? [];
  return target.split(PLACEHOLDER).map((part, i) => repair(part) + (codes[i] ?? "")).join("");
}

export function score(results) {
  const count = Object.fromEntries(LEVELS.map((l) => [l, results.flat().filter((i) => i.level === l).length]));
  return { ...count, lines: results.length, clean: results.filter((r) => r.length === 0).length };
}

/** Pairs two pasted texts line by line. Empty lines are dropped from both sides. */
export function pair(source, target) {
  const lines = (t) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const a = lines(source);
  const b = lines(target);
  return { segments: a.map((s, i) => ({ source: s, target: b[i] ?? "" })), extra: Math.max(0, b.length - a.length) };
}

const cell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // keeps spreadsheets from running it as a formula
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function reportCSV(segments, results, lang) {
  const rows = segments.flatMap((s, i) => (results[i].length ? results[i] : [null]).map((issue) =>
    [i + 1, s.source, s.target, issue ? RULES[issue.rule].name : "", issue?.level ?? "clean", issue?.text ?? ""]));
  return [["Line", "English", LANGS[lang], "Check", "Level", "Note"], ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
