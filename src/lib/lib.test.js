import test from "node:test";
import assert from "node:assert/strict";
import { writeTheme, otherTheme } from "./theme.js";
import { curve, ease, ride, spun } from "./intro.js";
import { borrow, pairLetters } from "./morph.js";
import { asleep } from "./night.js";
import { readFileSync } from "node:fs";
import { work } from "../data/work.js";
import { isWork, nextWork, pathFor, titleFor, viewFor } from "./paths.js";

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
test("each work page has its own address and title, and leads to the next until the last", () => {
  const ids = Object.keys(work);
  assert.deepEqual(ids, ["devrev", "scrobits", "manastik"]);
  for (const id of ids) {
    assert.ok(isWork(id));
    assert.equal(viewFor(pathFor(id)), id);
    assert.equal(viewFor(`/work/${id}/`), id);
    assert.ok(titleFor(id).startsWith(work[id].company));
  }
  assert.deepEqual(ids.map(nextWork), ["scrobits", "manastik", undefined]);
  for (const p of ["/work", "/work/", "/work/rubixe", "/work/toString", "/work/devrev/x"]) assert.equal(viewFor(p), "short", p);
  assert.ok(readFileSync("index.html", "utf8").includes(`work\\/(${ids.join("|")})`), "index.html knows the same pages");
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
test("the logo eases out of standing still, gains speed all the way, and ends its turns exactly and at rest", () => {
  const at = (t) => spun(t, 1800, 420, 1500);
  const speed = (t) => (at(t + 1) - at(t - 1)) / 2;
  assert.equal(at(-1800), 0);
  assert.ok(speed(-1500) < speed(0) * 0.03, "barely turning at first");
  for (let t = -1790; t < -10; t += 10) assert.ok(speed(t + 10) > speed(t), `faster at ${t}`);
  assert.ok(Math.abs(at(1500) - 1) < 1e-9 && speed(1499) < speed(0) * 1e-3);
});
test("the logo shakes because of its speed: not at first, hard while the letters fly off, not at the end", () => {
  const wheel = ride(1800);
  const furthest = (from, to) => {
    let most = 0;
    for (let t = from; t <= to; t++) most = Math.max(most, Math.hypot(wheel(t).x, wheel(t).y));
    return most;
  };
  assert.ok(furthest(-1800, -900) < 0.8);
  assert.ok(furthest(0, 420) > 6 && furthest(0, 420) < 14, String(furthest(0, 420)));
  assert.ok(furthest(1350, 1500) < 0.5);
  assert.ok(Math.abs(wheel(1500).turn % 180) < 1e-6);
});

test("Bengaluru sleeps from midnight to six, wherever the visitor is", () => {
  const at = (utc) => asleep(new Date(`2026-12-29T${utc}:00Z`), "Asia/Kolkata");
  assert.equal(at("18:29"), false); // 23:59 there
  assert.equal(at("18:30"), true);
  assert.equal(at("00:29"), true);
  assert.equal(at("00:30"), false);
});
