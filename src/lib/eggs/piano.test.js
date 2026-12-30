import test from "node:test";
import assert from "node:assert/strict";
import { crossed, dayLine, month, pitch, REST, STEPS, thin, tune, weekNotes } from "./pianoNotes.js";
import { ring } from "./pianoSound.js";

const RATE = 48000;
const steps = (...list) => list.map((step) => ({ step }));
const squares = (a, b) => crossed({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }).map((s) => `${s.col},${s.row}`);

test("busier days play higher, over the whole scale, and empty days rest", () => {
  const counts = [0, 0, 1, 1, 1, 2, 2, 3, 4, 6, 9, 14, 40];
  const stepOf = tune(counts.map((count) => ({ count })));
  const played = counts.map(stepOf);
  assert.deepEqual(played.slice(0, 3), [REST, REST, 0]);
  assert.equal(stepOf(40), STEPS - 1);
  assert.deepEqual(played, [...played].sort((a, b) => a - b));
  assert.equal(stepOf(1), stepOf(1));
});
test("a year without work, or with all days alike, can still be played", () => {
  assert.equal(tune([{ count: 0 }])(0), REST);
  const only = tune([{ count: 3 }, { count: 0 }, { count: 3 }])(3);
  assert.ok(only > 0 && only < STEPS);
});
test("the scale has five notes to the octave and ends on the note of the flute", () => {
  for (let i = 0; i + 5 < STEPS; i++) assert.ok(Math.abs(pitch(i + 5) / pitch(i) - 2) < 1e-9);
  assert.ok(Math.abs(pitch(STEPS - 1) / 329.63 - 4) < 0.001);
});
test("a quick finger skips no square", () => {
  assert.deepEqual(squares([0.5, 0.5], [4.5, 0.5]), ["1,0", "2,0", "3,0", "4,0"]);
  assert.deepEqual(squares([2.5, 0.5], [0.5, 0.5]), ["1,0", "0,0"]);
  assert.deepEqual(squares([0.5, 0.5], [0.7, 0.6]), []);
  assert.deepEqual(squares([0.5, 0.5], [2.5, 2.5]), ["1,1", "2,2"]); // through the corners
  assert.deepEqual(squares([0.5, 0.2], [2.5, 1.2]), ["1,0", "2,0", "2,1"]);
  for (const [x, y] of [[9.3, 5.1], [-3.2, 4.9], [0.4, 6.6]]) {
    let last = { col: 0, row: 0 };
    for (const s of crossed({ x: 0.31, y: 0.77 }, { x, y })) {
      assert.equal(Math.abs(s.col - last.col) + Math.abs(s.row - last.row), 1, "only from neighbour to neighbour");
      last = s;
    }
    assert.deepEqual(last, { col: Math.floor(x), row: Math.floor(y) });
  }
});
test("when there are too many notes, each stretch keeps its best one, in order", () => {
  const few = steps(1, 2);
  assert.equal(thin(few, 2), few);
  assert.deepEqual(thin(steps(REST, 4, 1, 9, REST, 2), 2), steps(4, 9));
  assert.deepEqual(thin(steps(5, 1, 5, 3), 2), steps(5, 3)); // not the same note twice
  assert.deepEqual(thin(steps(REST, REST, REST), 1), steps(REST));
});
test("a week plays its busiest day and its quietest", () => {
  assert.deepEqual(weekNotes(steps(REST, 4, 11, 2, REST)), steps(11, 2));
  assert.deepEqual(weekNotes(steps(REST, 4, REST)), steps(4));
  assert.deepEqual(weekNotes(steps(REST, REST)), steps(REST));
});
test("days are written as everywhere on the site", () => {
  assert.equal(dayLine({ date: "2026-03-14", count: 7 }), "14 mar, 7 contributions");
  assert.equal(dayLine({ date: "2026-09-01", count: 1 }), "1 sep, 1 contribution");
  assert.equal(dayLine({ date: "2025-12-30", count: 0 }), "30 dec, no contributions");
  assert.equal(month("2025-12-30"), "dec 2025");
});
test("every note is in tune, dies away smoothly and has no click", () => {
  for (let step = REST; step < STEPS; step++) {
    const samples = ring(step, RATE);
    assert.ok(samples[0] === 0 && Math.abs(samples.at(-1)) < 1e-6);
    const loudest = samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
    assert.ok(loudest < 1.1, `step ${step} peaks at ${loudest}`);
    if (step === REST) continue;

    // In tune: rising zero crossings, once the overtones have gone.
    let first = 0, end = 0, waves = 0;
    for (let i = Math.floor(RATE * 0.5); i < RATE * 1; i++)
      if (samples[i - 1] < 0 && samples[i] >= 0) {
        end = i - samples[i] / (samples[i] - samples[i - 1]);
        if (first) waves++;
        else first = end;
      }
    const cents = 1200 * Math.log2((waves * RATE) / (end - first) / pitch(step));
    assert.ok(Math.abs(cents) < 4, `step ${step} is ${cents} cents off`);

    const strength = (at) => Math.sqrt(samples.subarray(at * RATE, (at + 0.05) * RATE).reduce((sum, s) => sum + s * s, 0));
    for (let t = 0.05; t + 0.15 < samples.length / RATE; t += 0.05) assert.ok(strength(t + 0.05) < strength(t) * 1.01, `step ${step} swells at ${t}`);
  }
});
