import test from "node:test";
import assert from "node:assert/strict";
import { dubAfter, forerunner, PASSED, pressure, promising, spike, tempoOf, zoneOf } from "./heartbeatMath.js";

/** Tap times for a row of gaps in ms. */
const after = (...gaps) => gaps.reduce((times, gap) => [...times, times.at(-1) + gap], [1000]);
const near = (a, b, within = 0.5) => assert.ok(Math.abs(a - b) <= within, `${a} is not about ${b}`);

test("four steady taps make a tempo, three do not", () => {
  assert.equal(tempoOf([]), null);
  assert.equal(tempoOf(after(500, 500)), null);
  near(tempoOf(after(500, 500, 500)), 120);
  near(tempoOf(after(480, 530, 490)), 120);
});
test("three even taps are promising, fewer or uneven ones are not", () => {
  assert.ok(promising(after(500, 520)));
  assert.ok(!promising(after(500, 700)));
  assert.ok(!promising(after(500)));
});
test("an uneven, too slow or too fast rhythm is none", () => {
  assert.equal(tempoOf(after(500, 700, 480)), null);
  assert.equal(tempoOf(after(1600, 1600, 1600)), null);
  assert.equal(tempoOf(after(200, 200, 200)), null);
});
test("a new tempo is taken over after four taps, without the old one in it", () => {
  near(tempoOf(after(600, 600, 600, 600, 400, 400, 400)), 150);
});
test("every tempo has its zone", () => {
  const names = [60, 94, 95, 114, 133, 152, 171, 220].map((bpm) => zoneOf(bpm).name);
  assert.deepEqual(names, ["Resting", "Resting", "Warming up", "Easy", "Steady", "Hard", "All out", "All out"]);
  assert.equal(zoneOf(128).zone, 2);
});
test("the ECG starts and ends on its resting line and peaks at one", () => {
  for (const period of [0.3, 0.5, 1]) {
    const line = Array.from({ length: 1000 }, (_, i) => spike(i / 1000, period));
    near(Math.max(...line), 1, 0.12);
    near(line[0], 0, 0.02);
    near(line.at(-1), 0, 0.01);
    assert.ok(Math.min(...line) < -0.15);
    near(forerunner(0, period), 0, 0.02);
  }
});
test("a beat pushes twice, the second time less, and leaves nothing behind", () => {
  const dub = dubAfter(0.6);
  assert.equal(pressure(0, dub), 0);
  assert.equal(pressure(PASSED + 0.01, dub), 0);
  near(pressure(PASSED, dub), 0, 0.01);
  near(pressure(0.07, dub), 1, 0.01);
  assert.ok(pressure(dub + 0.07, dub) < 0.7);
  assert.ok(dubAfter(0.3) < dubAfter(1));
});
