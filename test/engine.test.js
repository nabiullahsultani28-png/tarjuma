import { test } from "node:test";
import assert from "node:assert/strict";
import * as e from "../src/engine.js";
import { demoGlossary, demoSegments } from "../src/demo.js";

const rules = (source, target, lang, options) => e.checkSegment({ source, target }, lang, options).map((i) => i.rule);
const text = (rule, ...args) => e.checkSegment({ source: args[0], target: args[1] }, args[2], args[3]).find((i) => i.rule === rule)?.text;

test("numbers match across Western, Persian and Arabic digits", () => {
  assert.deepEqual(e.numbersIn("۱٬۲۵۰ و 1,250 و ١٢٥٠"), ["1250", "1250", "1250"]);
  assert.deepEqual(e.numbersIn("09:00 تا ۱۴:۳۰، ۲٫۵"), ["9:00", "14:30", "2.5"]);
  assert.deepEqual(e.numbersIn("Call {phone_2} at 5"), ["5"], "digits in codes don't count");
});

test("a changed, missing or added number is an error", () => {
  assert.match(text("number", "Wait 30 minutes.", "۲۰ دقیقه صبر کنید.", "prs"), /English says 30\. The translation says 20/);
  assert.match(text("number", "Room 12 on floor 3.", "اطاق ۱۲", "prs"), /3 is in the English/);
  assert.match(text("number", "Wait here.", "۵ دقیقه همین‌جا صبر کنید.", "prs"), /5 is in the translation/);
});

test("a number may be written as a word on either side", () => {
  assert.ok(!rules("Bring 2 photos.", "دو قطعه عکس بیاورید.", "prs").includes("number"));
  assert.ok(!rules("Bring 3 photos.", "درې عکسونه راوړئ.", "ps").includes("number"));
  assert.ok(!rules("Bring two photos.", "۲ قطعه عکس بیاورید.", "prs").includes("number"));
});

test("a lost \u201cnot\u201d is an error in both languages", () => {
  assert.ok(rules("Do not enter.", "داخل شوید.", "prs").includes("negation"));
  assert.ok(!rules("Do not enter.", "داخل نشوید.", "prs").includes("negation"));
  assert.ok(rules("Don't enter.", "دننه راشئ", "ps").includes("negation"));
  assert.ok(!rules("Do not enter.", "دننه مه ځئ.", "ps").includes("negation"));
});

test("codes, links and addresses have to stay as they are", () => {
  assert.match(text("placeholder", "Hello {name}", "سلام", "prs"), /\{name\}/);
  assert.deepEqual(rules("Hello {name}, see https://example.org/a?b=1.", "سلام {name}، https://example.org/a?b=1 را ببینید.", "prs"), []);
});

test("agreed terms are matched with plurals, and Arabic letters still count", () => {
  const glossary = [{ en: "driver", prs: "راننده، رانندگان", ps: "چلوونکی" }];
  assert.deepEqual(rules("All drivers", "همه رانندگان", "prs", { glossary }), []);
  assert.match(text("glossary", "All drivers", "همه دریورها", "prs", { glossary }), /should be .*راننده/);
  assert.ok(!rules("A screwdriver", "پیچ‌کش", "prs", { glossary }).includes("glossary"));
});

test("Pashto keeps its own ي, and Dari doesn't use it", () => {
  assert.deepEqual(rules("Please", "مهرباني", "ps"), []);
  assert.deepEqual(rules("Thanks", "مهرباني", "prs"), ["letters"]);
  assert.equal(e.fix("پاركينگ", "prs", "letters"), "پارکینگ");
  assert.equal(e.fix("پارکینگ", "ps", "letters"), "پارکینګ");
});

test("Pashto words in Dari and Dari text in Pashto are caught", () => {
  assert.match(text("language", "Read this", "دا ولولئ ښه", "prs"), /ښه/);
  assert.ok(rules("Please wait here for me today", "لطفاً امروز همین جا منتظر من باشید", "ps").includes("language"));
});

test("fixes change style only and never touch codes", () => {
  assert.equal(e.fix("ساعت 9:30، {a,b} 1,250?", "prs", "digits"), "ساعت ۹:۳۰، {a,b} ۱٬۲۵۰?");
  assert.equal(e.fix("خوب, {a,b} چطور?", "prs", "punctuation"), "خوب، {a,b} چطور؟");
  assert.equal(e.fix("او می رود  و نمی آید .", "prs", "spacing"), "او می\u200cرود و نمی\u200cآید.");
  assert.equal(e.fix("same", "ps", "number"), "same");
});

test("after a fix the same check is quiet", () => {
  for (const lang of ["ps", "prs"])
    for (const s of demoSegments(lang))
      for (const issue of e.checkSegment(s, lang).filter((i) => i.fixable))
        assert.ok(!e.checkSegment({ ...s, target: e.fix(s.target, lang, issue.rule) }, lang).some((i) => i.fixable && i.rule === issue.rule), `${lang} ${issue.rule}: ${s.target}`);
});

test("empty, untranslated and half-finished lines are named", () => {
  assert.deepEqual(rules("Stop", " ", "ps"), ["empty"]);
  assert.deepEqual(rules("Stop here", "Stop here", "ps"), ["empty"]);
  assert.ok(rules("Please bring your passport and all of your papers with you.", "لطفاً بیاورید.", "prs").includes("length"));
  assert.deepEqual(e.englishIn("GPS و Google را ببینید", ["google"]), []);
});

test("one English text with two translations is flagged on both lines", () => {
  const results = e.checkAll([{ source: "Open", target: "باز" }, { source: "open", target: "گشوده" }, { source: "Closed", target: "بسته" }], "prs");
  assert.deepEqual(results.map((r) => r.map((i) => i.rule)), [["consistency"], ["consistency"], []]);
});

test("marks never overlap and stay inside the text", () => {
  for (const lang of ["ps", "prs"]) for (const { target } of demoSegments(lang)) {
    let last = 0;
    for (const [a, b] of e.marks(target, lang)) { assert.ok(a >= last && b > a && b <= target.length); last = b; }
  }
});

test("pasted lines are paired, and lines without a partner are reported", () => {
  const { segments, extra } = e.pair("One\n\nTwo\r\nThree", "یک\nدو");
  assert.deepEqual(segments.map((s) => s.target), ["یک", "دو", ""]);
  assert.equal(extra, 0);
  assert.equal(e.pair("One", "یک\nدو").extra, 1);
});

test("the demo shows every planted mistake and nothing else", () => {
  const found = (lang) => e.checkAll(demoSegments(lang), lang, { glossary: demoGlossary() }).map((r) => r.map((i) => i.rule).sort().join(" "));
  assert.deepEqual(found("ps"), ["", "number", "digits", "consistency negation", "letters", "placeholder punctuation", "english glossary", "consistency", ""]);
  assert.deepEqual(found("prs"), ["", "spacing", "", "consistency negation", "letters", "punctuation", "number", "consistency glossary", ""]);
});

test("the report keeps formulas from running", () => {
  const csv = e.reportCSV([{ source: "=1+1", target: "" }], [[{ rule: "empty", level: "error", text: "a, b" }]], "ps");
  assert.equal(csv.split("\r\n")[1], `1,'=1+1,,Not translated,error,"a, b"`);
});
