import test from "node:test";
import assert from "node:assert/strict";
import { writeTheme, otherTheme } from "./theme.js";
import { turned, uprightTurn } from "./intro.js";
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

test("in the opening the logo ends upright and at rest, whatever way it was turned", () => {
  for (const from of [0, 37, 200, 359]) assert.equal((from + uprightTurn(from)) % 180, 0);
  assert.equal(turned(0, 0.4, 1440), 0);
  assert.ok(Math.abs(turned(1, 0.4, 1440) - 1440) < 1e-9);
  assert.ok(Math.abs(turned(1, 0.4, 1440) - turned(0.999, 0.4, 1440)) < 0.01);
});
