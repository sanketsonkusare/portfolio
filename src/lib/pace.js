// Keeps the big animations in step with the clock on any computer, and decides how finely they are drawn.
// A good computer never notices any of this: it starts at the finest and stays there.
import { clamp } from "./letters.js";

const HICCUP = 34; // ms. One frame that takes longer is a hiccup: the animation waits instead of jumping ahead.
const HOPELESS = 80; // ms. Frames that take longer than this at a coarse picture will not get better.
const COARSE = 1.3e6; // pixels a canvas has at most on a computer that has trouble enough

let beat = 1000 / 60; // ms between two pictures of this screen, at most 34: a phone saving power shows 30 a second
let known = 0; // where the next animation starts, learned from the last one

/** Few cores or little memory. Safari does not tell, so there only what is measured counts. */
const weak = () => navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 2;

/** Looks how fast the screen is, over a few empty frames. Call it while little happens. */
export function feelBeat() {
  let last = 0;
  let left = 10;
  let least = HICCUP;
  const look = (now) => {
    if (last) least = Math.min(least, now - last);
    last = now;
    if (left--) requestAnimationFrame(look);
    else beat = Math.max(1000 / 60, least);
  };
  requestAnimationFrame(look);
}

/**
 * The time an animation goes on by with each frame, in ms. After a hiccup it goes on from where it was. When every
 * frame takes long, it keeps up with the clock, so that it ends when it should.
 */
export function clock(first = 0) {
  let last = 0;
  const tick = (now) => {
    const passed = last ? now - last : first;
    last = now;
    const step = Math.min(passed, Math.max(HICCUP, tick.usual * 1.5));
    if (passed) tick.usual += (Math.min(passed, 150) - tick.usual) * 0.25;
    return step;
  };
  tick.usual = 1000 / 60; // ms a frame takes lately
  return tick;
}

/** Canvas pixels per screen pixel for a level: 0 is as sharp as the screen, 1 half as sharp on a fine screen, 2 and 3 less if the canvas is huge. */
export const sharpness = (level, dpr, area) => (!level ? dpr : level === 1 ? Math.min(dpr, 1) : Math.min(dpr, 1, Math.max(0.6, Math.sqrt(COARSE / area))));

/** Counts late frames. Returns whether there were too many lately; then it starts over. */
export function lateness(usual = beat) {
  let score = 0;
  let last = 0;
  let seen = 0;
  return (now) => {
    const passed = last ? now - last : 0;
    last = now;
    if (seen++ < 3) return false; // lifting the page off is not drawing it
    const over = passed / (usual * 1.45);
    score = score * 0.97 + (over > 1 ? Math.min(2, over) : 0);
    if (score < 3.6) return false;
    score = -1; // changing takes a moment too
    return true;
  };
}

/**
 * Looks after one animation on a canvas of `w` x `h` px.
 * @returns `step(now)`, the ms to go on by; `level`, from 0, the finest, to 3, where nothing helps any more;
 *   `sharp`, canvas pixels per screen pixel; `cover()`, for a smaller canvas while little of it is needed; and `over()`, for the end.
 */
export function pacer(canvas, w, h, first = 0) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const tick = clock(first);
  const late = lateness();
  const pace = {
    level: Math.max(known, weak() && w * h * dpr * dpr > 5e6 ? 1 : 0),
    sharp: 0,
    part: null, // the part of the area the canvas covers now
    cover(part = { x: 0, y: 0, w, h }) {
      const sharp = sharpness(pace.level, dpr, w * h);
      if (sharp === pace.sharp && part === pace.part) return;
      Object.assign(pace, { sharp, part });
      canvas.width = part.w * sharp;
      canvas.height = part.h * sharp;
    },
    step(now) {
      if (late(now) && (pace.level < 2 || (pace.level === 2 && tick.usual > HOPELESS))) {
        pace.level++;
        pace.cover(pace.part);
      }
      return tick(now);
    },
    /** The next one may start a little finer: this may have been a bad moment. */
    over() {
      known = clamp(pace.level - 1, 0, 2);
      canvas.remove();
      canvas.width = canvas.height = 0; // Safari keeps the memory of a canvas for long
    },
  };
  pace.cover();
  return pace;
}
