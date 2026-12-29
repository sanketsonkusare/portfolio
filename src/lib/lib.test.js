import test from "node:test";
import assert from "node:assert/strict";
import { writeTheme, otherTheme } from "./theme.js";
import { curve, ease, ride, spun } from "./intro.js";
import { borrow, pairLetters } from "./morph.js";
import { pathFor, viewFor } from "./paths.js";

const memory = (initial = {}) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }, data };
};

test("writeTheme persists and never throws", () => {
  const m = memory();
  writeTheme(m, "light");
  assert.equal(m.data.theme, "light");
  assert.doesNotThrow(() => writeTheme({ setItem() { throw new Error("full"); } }, "dark"));
});
test("otherTheme flips", () => {
  assert.equal(otherTheme("dark"), "light");
  assert.equal(otherTheme("light"), "dark");
});

test("/long and the old page links open the Long view", () => {
  for (const v of ["short", "long"]) assert.equal(viewFor(pathFor(v)), v);
  for (const p of ["/experience", "/projects", "/projects/"]) assert.equal(viewFor(p), "long", p);
  for (const p of ["/", "/blogs", "/experience/x"]) assert.equal(viewFor(p), "short", p);
});

test("letters pair up in reading order; spares split from or merge into one that has a partner", () => {
  const word = (text) => [...text].map((char, i) => ({ char, i }));
  const show = (pairs) => pairs.map((p) => `${p.from?.i ?? "-"}>${p.to?.i ?? "-"}${p.extra ? "+" : ""}`).sort();
  assert.deepEqual(show(pairLetters(word("ab"), word("ba"))), ["0>1", "1>0"]);
  assert.deepEqual(show(pairLetters(word("a"), word("aaa"))), ["0>0", "0>1+", "0>2+"]);
  assert.deepEqual(show(pairLetters(word("aaa"), word("a"))), ["0>0", "1>0+", "2>0+"]);
  assert.deepEqual(show(pairLetters(word("x"), word("y"))), ["->0", "0>-"]);
});

test("a story borrows its letters from the pressed phrase first, then from the lines around it", () => {
  const word = (text, at) => [...text].map((char, i) => ({ char, at: at + i }));
  const twins = borrow(word("Aabz", 0), word("a", 10), word("bab", 20)).map((p) => p.twin?.at ?? null);
  assert.deepEqual(twins, [10, 10, 20, null]);
});

test("in the opening everything comes to rest without a jerk", () => {
  const step = 1e-4;
  for (const f of [ease, (t) => curve(10, 900, 300, t) / 290 - 10 / 290]) {
    assert.ok(Math.abs(f(0)) < 1e-9 && Math.abs(f(1) - 1) < 1e-9);
    assert.ok(Math.abs(f(1) - f(1 - step)) / step < 1e-3, "it ends at rest");
  }
  // A letter leaves at once, in the direction it is pushed.
  assert.ok((curve(0, 900, 0, step) - 0) / step > 890);
});
test("the logo gains speed at a constant rate, holds it, and ends its turns exactly and at rest", () => {
  const at = (t) => spun(t, 1400, 420, 1500);
  const speed = (t) => (at(t + 1) - at(t - 1)) / 2;
  assert.equal(at(-1400), 0);
  assert.ok(Math.abs(at(1500) - 1) < 1e-9 && speed(1499) < speed(0) * 1e-3);
  const gain = speed(-690) - speed(-700);
  for (let t = -1390; t < -10; t += 10) assert.ok(Math.abs(speed(t + 10) - speed(t) - gain) < gain * 1e-3, `an even gain at ${t}`);
  for (let t = -1390; t < 1480; t += 10) assert.ok(Math.abs(speed(t + 10) - speed(t)) < speed(0) * 0.02, `no jerk at ${t}`);
});
test("the logo shakes because of its speed: not at first, hard while the letters fly off, not at the end", () => {
  const wheel = ride(1400);
  const furthest = (from, to) => {
    let most = 0;
    for (let t = from; t <= to; t++) most = Math.max(most, Math.hypot(wheel(t).x, wheel(t).y));
    return most;
  };
  assert.ok(furthest(-1400, -900) < 0.8);
  assert.ok(furthest(0, 420) > 6 && furthest(0, 420) < 14, String(furthest(0, 420)));
  assert.ok(furthest(1350, 1500) < 0.5);
  assert.ok(Math.abs(wheel(1500).turn % 180) < 1e-6);
  // It never jumps: only a few pixels from one picture to the next.
  for (let t = -1400; t < 1480; t += 16.7) assert.ok(Math.hypot(wheel(t + 16.7).x - wheel(t).x, wheel(t + 16.7).y - wheel(t).y) < 13);
});
