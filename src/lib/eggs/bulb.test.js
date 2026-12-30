import test from "node:test";
import assert from "node:assert/strict";
import { strain } from "./bulb.js";
import { beam } from "./bulbTorch.js";

test("five flips in a row blow the bulb, slower ones never do", () => {
  const fast = strain(5, 2500);
  assert.deepEqual([0, 400, 800, 1200, 1600].map(fast), [false, false, false, false, true]);
  const slow = strain(5, 2500);
  for (let t = 0; t < 60000; t += 700) assert.equal(slow(t), false);
});
test("the beam is bright in the middle, dark at its end, and falls off without a step", () => {
  assert.ok(beam(0) > 0.9 && beam(0) <= 1);
  assert.ok(beam(2.4) < 0.001);
  for (let r = 0; r < 2.4; r += 0.01) assert.ok(Math.abs(beam(r) - beam(r + 0.01)) < 0.03, `at ${r}`);
});
