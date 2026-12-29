import test from "node:test";
import assert from "node:assert/strict";
import { letter, stories } from "../../data/letter.js";
import { KEYS, NAMES, pitch } from "./flute.js";
import { SECRETS } from "./words.js";

test("every secret word does something, and can be typed", () => {
  for (const [word, does] of Object.entries(SECRETS)) {
    assert.match(word, /^[a-z ]{1,22}$/, word);
    assert.ok(does.run || does.say || does.rise, word);
  }
});
test("the medal has a story but is not in the letter: it has to be earned", () => {
  const phrases = letter.flat().filter((part) => typeof part !== "string").map((part) => part.id);
  assert.ok(stories.medal.text && !phrases.includes("medal"));
});
test("the flute plays one octave, a name for every key", () => {
  assert.equal(KEYS.length, NAMES.length);
  assert.ok(Math.abs(pitch(7) / pitch(0) - 2) < 1e-9);
  for (let i = 1; i < KEYS.length; i++) assert.ok(pitch(i) > pitch(i - 1));
});
