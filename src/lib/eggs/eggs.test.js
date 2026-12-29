import test from "node:test";
import assert from "node:assert/strict";
import { rgbOf } from "../letters.js";
import { letter, stories } from "../../data/letter.js";
import { KEYS, NAMES, pitch } from "./flute.js";
import { EGGS } from "./nest.js";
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
test("every egg has a name, a hint that does not give the name away, and an object that exists", () => {
  for (const [id, { name, hint, object }] of Object.entries(EGGS)) {
    assert.ok(name && hint && !hint.includes(name), id);
    if (object) assert.ok(stories[object], id);
  }
});

test("colours are read as the browser writes them, plain or mixed", () => {
  assert.deepEqual(rgbOf("rgb(165, 163, 157)"), [165, 163, 157]);
  assert.deepEqual(rgbOf("color(srgb 0.537255 0.53098 0.511373)"), [137, 135, 130]);
});
