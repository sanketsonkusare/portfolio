import test from "node:test";
import assert from "node:assert/strict";
import { fly, landed, launch } from "./planeFlight.js";
import { directions, foldPoint, LENGTH } from "./planePaper.js";

const PAGES = [
  { size: { w: 1440, h: 900 }, home: { x: 699, y: 478 }, text: { left: 434, right: 1006, top: 165, bottom: 450 }, off: 230 },
  { size: { w: 390, h: 664 }, home: { x: 296, y: 549 }, text: { left: 24, right: 366, top: 120, bottom: 510 }, off: 70 },
];

test("however it is thrown, the plane stays near the page and comes home soon", () => {
  for (const { size, home, text, off } of PAGES)
    for (let i = 0; i < 48; i++) {
      const way = (i / 48) * 2 * Math.PI;
      const speed = 400 + ((i * 0.618) % 1) * 3000;
      const from = { x: home.x + Math.cos(way) * 60, y: home.y + Math.sin(way) * 60, z: 46, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed };
      const plane = launch(from, home, size, text, (i * 0.7548) % 1);
      let time = 0;
      while (!landed(plane) && time < 8) {
        fly(plane, 1 / 120);
        time += 1 / 120;
        const over = Math.max(-plane.x, -plane.y, plane.x - size.w, plane.y - size.h);
        assert.ok(over < off, `throw ${i} on ${size.w}: ${Math.round(over)} px away`);
        assert.ok(plane.z > -20 && plane.z < 330, `throw ${i} on ${size.w}: ${Math.round(plane.z)} px high`);
      }
      assert.ok(time > 1.4 && time < 4.8, `throw ${i} on ${size.w}: ${time.toFixed(1)} s`);
    }
});
test("folding never stretches the paper", () => {
  const facet = { wing: true, first: true, second: true };
  for (let fold = 0; fold <= 1; fold += 0.1) {
    const p = foldPoint({ x: 0.5, y: -0.3 }, facet, fold);
    assert.ok(Math.abs(Math.hypot(...p) - Math.hypot(0.5, 0.3)) < 1e-9);
  }
  assert.deepEqual(foldPoint({ x: 0, y: -LENGTH }, {}, 1).map((n) => +n.toFixed(9) + 0), [0, +(-LENGTH).toFixed(9), 0]);
});
test("both corners meet on the middle line after the first fold", () => {
  const [x] = foldPoint({ x: 0.5, y: 0 }, { first: true }, 0.5);
  assert.ok(Math.abs(x) < 1e-9);
});
test("upright and facing the reader, the sheet's directions are the page's", () => {
  const { right, front, up } = directions({ heading: Math.PI / 2, lean: { x: 0, y: 0 } });
  for (const [got, want] of [[right, [1, 0, 0]], [front, [0, 1, 0]], [up, [0, 0, 1]]]) got.forEach((n, i) => assert.ok(Math.abs(n - want[i]) < 1e-9));
});
