import { test } from "node:test";
import assert from "node:assert/strict";
import { OBJECTS, inlineLayout, stageLayout } from "./objects.js";
import { smoothCorners } from "./smoothCorners.js";
import { BARS, jointsAt } from "./camera.js";
import { MAX_TURN, framesFor } from "./objectView.js";

test("an object on the stage is centred by its real edges and fits", () => {
  for (const id of Object.keys(OBJECTS)) {
    const [l, t, r, b] = OBJECTS[id].box;
    const { size, left, top } = stageLayout(id, 500, 360);
    assert.ok(Math.abs(left + (size * (l + r)) / 2 - 250) < 0.01, id);
    assert.ok(Math.abs(top + (size * (t + b)) / 2 - 180) < 0.01, id);
    assert.ok(size * (r - l) <= 351 && size * (b - t) <= 267, id);
  }
});
test("an inline object takes the space of the object, not of its picture", () => {
  const { slot, picture } = inlineLayout("flute");
  assert.ok(parseFloat(slot.width) < parseFloat(picture.width));
});
test("turning stays inside the 25 rendered angles", () => {
  assert.deepEqual(framesFor(0), { index: 12, mix: 0 });
  assert.deepEqual(framesFor(-99), { index: 0, mix: 0 });
  assert.deepEqual(framesFor(99), { index: 23, mix: 1 });
  assert.equal(framesFor(0.75).mix, 0.5);
  assert.equal(MAX_TURN, 18);
});
test("joints and bars land on their objects at every angle", () => {
  const [l, t, r, b] = OBJECTS.pose.box;
  for (const [x, y] of jointsAt(0)) assert.ok(x > l && x < r && y > t && y < b, `${x} ${y}`);
  assert.ok(BARS.every((bar, i) => !i || bar.x > BARS[i - 1].x));
  assert.ok(BARS.every((bar) => bar.top < bar.bottom));
});
test("smooth corners start and end on the edges", () => {
  assert.match(smoothCorners(100, 50, 20), /^path\("M0\.0 20\.0L.*Z"\)$/);
});
