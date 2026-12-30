import { test } from "node:test";
import assert from "node:assert/strict";
import { letter } from "../../data/letter.js";
import { questions, starters } from "../../data/questions.js";
import { about, complete, follow, nearly, understand } from "./answers.js";

const by = (id) => questions.find((q) => q.id === id);
const asks = (text, last) => understand(text, questions, last && by(last))?.id ?? null;

test("every question is understood as it is suggested, and in its other words", () => {
  for (const q of questions) for (const way of [q.ask, ...(q.also ?? [])]) assert.equal(asks(way), q.id, way);
});

test("questions lead to questions that exist, and their topics are in the letter", () => {
  const phrases = letter.flat().map((p) => p.id);
  for (const q of questions) {
    assert.ok(q.does || by(q.next), q.id);
    if (q.topic) assert.ok(phrases.includes(q.topic), q.id);
    const answer = [q.answer].flat().map((p) => p.text ?? p).join("");
    assert.ok(answer.length <= 80, `${q.id} is too long for its place`);
  }
  assert.ok(starters.every(by));
});

test("it gets loose, short and misspelt questions", () => {
  const cases = { "bench?": "bench", "ur deadlift": "best", "whats your best lfit": "best", "how much u squat bro": "squat", "where r u from": "from", "tea or cofee": "coffee", "chai?": "coffee", "what music do you play": "play", "do u know python": "tools", "whats aroven": "building", "are you hiring": "hire", "email": "write", "girlfriend?": "private", "how old r u": "private", "is this chat gpt": "real", "which college": "studies", "what do you do for a living": "now", "flute": "play", "who made this": "made", "did you make this website?": "made", "who desinged this site": "made", "how does a website listen": "voice", "HELLO!!": "hello" };
  for (const [text, id] of Object.entries(cases)) assert.equal(asks(text), id, text);
});

test("it remembers what was spoken of", () => {
  assert.equal(asks("since when?", "best"), "since");
  assert.equal(asks("how much?", "since"), "best");
  assert.equal(asks("with who?", "purpose"), "building");
  assert.equal(asks("why?", "play"), "why");
  assert.equal(asks("why?", "building"), "purpose");
  assert.equal(asks("how accurate?", "pose"), "good");
});

test("it says so when it does not know", () => {
  for (const text of ["what is the capital of france", "asdf", "tell me a joke", "who won the world cup", "???", "banana", "what is the weather", "how tall are you", "what is your favourite food", "do you like dogs", "what do you eat", "what is love"]) assert.equal(asks(text), null, text);
});

test("a begun question is completed", () => {
  assert.equal(complete("how l", questions).ask, "How long have you been lifting?");
  assert.equal(complete("WHERE ARE", questions).id, "from");
  assert.equal(complete("  ", questions), null);
  assert.equal(complete("zebra", questions), null);
});

test("suggestions tell the story, never twice, and end with a letter", () => {
  const seen = new Set();
  const told = [];
  for (let q = by("from"); told.length < 40; q = follow(q, questions, seen)) {
    told.push(q.id);
    seen.add(q.id);
    if (q.does) break;
  }
  assert.deepEqual(told, ["from", "gym", "medal", "best", "squat", "bench", "now", "building", "purpose", "write"]);
  assert.equal(follow(by("coffee"), questions, new Set(questions.map((q) => q.id))).id, "write");
});

test("pressing a phrase asks something new each time", () => {
  const seen = new Set();
  const first = about("lift", questions, seen);
  assert.equal(first.id, "best");
  seen.add(first.id);
  assert.notEqual(about("lift", questions, seen).id, "best");
  assert.equal(about("cv", questions, seen), null);
});

test("a typo is forgiven, another word is not", () => {
  assert.ok(nearly("coffee", "cofee") && nearly("squat", "sqaut") && nearly("bench", "benhc"));
  assert.ok(!nearly("tea", "sea") && !nearly("bench", "beaches"));
});
