import test from "node:test";
import assert from "node:assert/strict";
import { writeTheme, otherTheme } from "./theme.js";
import { charged, curve, ease, spun } from "./intro.js";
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
test("the logo starts slowly, is fastest when it lets go, and ends its turns exactly", () => {
  const at = (t) => spun(t, 850, 1340);
  const speed = (t) => (at(t + 1) - at(t - 1)) / 2;
  assert.equal(at(-850), 0);
  assert.ok(Math.abs(at(1340) - 1) < 1e-9);
  assert.ok(speed(-600) < speed(-200) && speed(-200) < speed(0) && speed(400) < speed(0) && speed(1339) < 1e-6);
  assert.ok(Math.abs(speed(-2) - speed(2)) < speed(0) * 0.02, "no jump in speed at the turning point");
  assert.equal(charged(-850, 850), 0);
  assert.equal(charged(0, 850), 1);
  assert.equal(charged(200, 850), 0);
});
