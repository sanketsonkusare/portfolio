// Shake the phone, or the browser window, and the whole page falls down in a heap. Then it climbs back.
import { running } from "../letters.js";
import { letLoose } from "./flock.js";
import { EGGS, found } from "./nest.js";

const GRAVITY = 2500; // px/s²
const LIE = 2.5; // seconds before it starts to climb back
const BIN = 14; // px, the width of the columns the heap is made of

export function fall() {
  if (running.finish || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const flock = letLoose("holding", true, true);
  const heap = new Float32Array(Math.ceil(flock.w / BIN) + 1);
  const chance = (i, n) => (i * n) % 1;
  /** Which way is down from a column: -1, 1, or 0 when both sides are about as high. */
  const lower = (at) => {
    const drop = (to) => heap[at] - (heap[to] ?? Infinity);
    const way = drop(at - 1) > drop(at + 1) ? -1 : 1;
    return drop(at + way) > 7 ? way : 0;
  };
  let time = 0;
  let home = false;
  flock.letters.forEach((l, i) => {
    l.rolls = 0;
    l.wait = chance(i, 0.618034) * 0.3 + (1 - l.home.y / flock.h) * 0.25;
    l.v = { x: (chance(i, 0.754878) - 0.5) * 420, y: -chance(i, 0.56984) * 260 };
    l.spin = (chance(i, 0.32472) - 0.5) * 14;
    l.high = l.kind === "letter" ? 9 : l.kind === "line" ? 1.4 : Math.min(30, (l.print.h ?? 20) * 0.5);
    l.climb = LIE + chance(i, 0.381966) * 0.5 + (l.home.x / flock.w) * 0.5;
  });
  flock.tick = (dt) => {
    time += dt;
    if (time > LIE + 1.1 && !home) {
      home = true;
      flock.home();
    }
  };
  flock.move = (l, dt) => {
    if (time < l.wait) return true;
    if (time > l.climb) {
      if (!l.up) {
        l.up = true;
        l.tilt = Math.atan2(Math.sin(l.tilt), Math.cos(l.tilt));
        l.to.tilt = 0;
        l.v = { x: 0, y: 0 };
      }
      return false; // the spring brings it home
    }
    if (l.lies) return true;
    l.v.y += GRAVITY * dt;
    const next = l.x + l.v.x * dt;
    // A column that is much higher is a wall; it does not get lifted on top.
    if (l.y > flock.h - (heap[Math.round(next / BIN)] ?? 0) - l.high * 0.6 + 7) l.v.x *= -0.3;
    else l.x = next;
    l.y += l.v.y * dt;
    l.tilt += l.spin * dt;
    if (l.x < 6 || l.x > flock.w - 6) {
      l.x = Math.min(flock.w - 6, Math.max(6, l.x));
      l.v.x *= -0.5;
    }
    const at = Math.round(l.x / BIN);
    const floor = flock.h - heap[at] - l.high * 0.6;
    if (l.y > floor) {
      l.y = floor;
      if (l.v.y > 260) {
        l.v.y *= -0.28;
        l.v.x = l.v.x * 0.6 + (chance(at, 0.7) - 0.5) * 90;
        l.spin *= 0.5;
      } else if (l.rolls < 14 && lower(at)) {
        // No towers: it rolls off to the lower side.
        l.rolls++;
        l.v = { x: lower(at) * 170, y: -30 };
      } else {
        l.lies = true;
        heap[at] += l.high * 0.8;
      }
    }
    l.to.tilt = l.tilt;
    return true;
  };
  found("shake");
}

/** Counts turns back and forth; enough of them in a short time is a shake. */
function counter(enough, within) {
  let turns = [];
  let last = 0;
  return (push) => {
    const way = Math.sign(push);
    if (!way || way === last) return false;
    last = way;
    const now = performance.now();
    turns = [...turns.filter((t) => now - t < within), now];
    if (turns.length < enough) return false;
    turns = [];
    return true;
  };
}

export function listenToShaking() {
  const sideways = counter(5, 1300);
  const upwards = counter(5, 1300);
  const feel = (e) => {
    const a = e.acceleration;
    if (!a) return;
    const strong = (v) => (Math.abs(v) > 11 ? v : 0);
    if (sideways(strong(a.x)) || upwards(strong(a.y))) fall();
  };
  addEventListener("devicemotion", feel);
  // An iPhone tells nothing until the visitor agrees, so it only asks when an egg with this hint is pressed.
  const ask = window.DeviceMotionEvent?.requestPermission;
  if (ask)
    EGGS.shake.ask = () =>
      ask
        .call(window.DeviceMotionEvent)
        .then(() => {
          removeEventListener("devicemotion", feel);
          addEventListener("devicemotion", feel);
        })
        .catch(() => {});

  // On a computer: the window itself.
  if (matchMedia("(pointer: coarse)").matches) return;
  const window_ = counter(5, 1500);
  let was = window.screenX;
  setInterval(() => {
    const moved = window.screenX - was;
    was = window.screenX;
    if (window_(Math.abs(moved) > 18 ? moved : 0)) fall();
  }, 50);
}
