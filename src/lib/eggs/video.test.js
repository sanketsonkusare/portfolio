import test from "node:test";
import assert from "node:assert/strict";
import { letter } from "../../data/letter.js";
import { clockFace, cuesFor, DIM, light, SPOKEN, wordAt } from "./videoCues.js";

const paragraphs = letter.map((parts) =>
  parts
    .map((p) => (typeof p === "string" ? p : p.text + (p.end ?? "")))
    .join("")
    .split(/\s+/)
    .filter(Boolean),
);
const words = paragraphs.flat();

test("the letter is read in 12 to 16 seconds, one word after the other", () => {
  const { cues, total } = cuesFor(paragraphs);
  assert.equal(cues.length, words.length);
  assert.ok(total > 12 && total < 16, String(total));
  cues.forEach((c, i) => assert.ok(c.end > c.start && (!i || c.start >= cues[i - 1].end), words[i]));
});
test("long words take longer, and the voice breathes at commas and more at full stops and new paragraphs", () => {
  const { cues } = cuesFor([["a", "website", "a,", "a.", "a."], ["a"]]);
  const gap = (i) => cues[i + 1].start - cues[i].end;
  assert.ok(cues[1].end - cues[1].start > cues[0].end - cues[0].start);
  assert.equal(gap(0), 0);
  assert.ok(gap(2) > 0 && gap(3) > gap(2) && gap(4) > gap(3));
});
test("finds the word at any moment", () => {
  const { cues, total } = cuesFor(paragraphs);
  cues.forEach((c, i) => assert.equal(wordAt(cues, c.start + 1e-6), i));
  assert.equal(wordAt(cues, -1), 0);
  assert.equal(wordAt(cues, total + 1), cues.length - 1);
});
test("a word swells from dim to full, then rests between the two", () => {
  const cue = { start: 1, end: 1.2 };
  assert.equal(light(0, cue), DIM);
  assert.ok(light(1.15, cue) > 0.98);
  assert.ok(Math.abs(light(9, cue) - SPOKEN) < 1e-6);
  for (let t = 0.9; t < 4; t += 1 / 60) assert.ok(Math.abs(light(t + 1 / 60, cue) - light(t, cue)) < 0.13, String(t));
});
test("the player's clock", () => {
  assert.deepEqual([-0.6, 0, 7.9, 61].map(clockFace), ["0:00", "0:00", "0:07", "1:01"]);
});
