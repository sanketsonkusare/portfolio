import test from "node:test";
import assert from "node:assert/strict";
import { clock, lateness, sharpness } from "./pace.js";

/** Runs `frames` frames of `ms` each, and adds up what `tick` makes of them. */
const run = (tick, frames, ms, from = 1000) => {
  let sum = 0;
  for (let i = 0; i <= frames; i++) sum += tick(from + i * ms);
  return sum;
};

test("time passes as fast on every screen", () => {
  for (const hz of [30, 60, 75, 90, 120, 144]) assert.ok(Math.abs(run(clock(), hz * 2, 1000 / hz) - 2000) < 1, `${hz} Hz`);
});

test("one hiccup does not make an animation jump ahead, but a slow computer keeps up with the clock", () => {
  const tick = clock();
  run(tick, 30, 16);
  assert.equal(tick(1000 + 30 * 16 + 400), 34);
  const total = run(clock(), 30, 100);
  assert.ok(total > 2600 && total <= 3000, `${total}`);
});

test("late frames count when there are several, and a screen that saves power is not late", () => {
  const strikes = (usual, frames) => {
    const late = lateness(usual);
    let now = 1000;
    return frames.filter((ms) => late((now += ms))).length;
  };
  const even = (n, ms) => Array(n).fill(ms);
  assert.equal(strikes(16.7, even(300, 16.7)), 0);
  assert.equal(strikes(16.7, even(300, 8.3)), 0);
  assert.equal(strikes(33.3, even(300, 33.3)), 0);
  assert.equal(strikes(16.7, [...even(50, 16.7), 200, ...even(50, 16.7), 60, ...even(50, 16.7)]), 0);
  assert.ok(strikes(16.7, even(12, 50)) >= 2);
});

test("only a computer in trouble gets a coarser picture, and a huge canvas gives way most", () => {
  const laptop = 1440 * 900;
  assert.equal(sharpness(0, 2, laptop), 2);
  assert.equal(sharpness(1, 2, laptop), 1);
  assert.equal(sharpness(1, 1.25, laptop), 1);
  assert.equal(sharpness(2, 1, laptop), 1);
  assert.equal(sharpness(2, 2, 2560 * 1440), 0.6);
});
