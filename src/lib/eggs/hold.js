// Hold the logo, and it spins faster and faster until it pulls the whole page into orbit: letters,
// objects, icons and lines, the nearest first and the farthest last, closer and
// faster all the time. Let go, and they go home in the same order.
import { clamp, mix } from "../letters.js";
import { ease } from "../intro.js";
import { markPainter } from "../paintMark.js";
import { letLoose } from "./flock.js";
import { found } from "./nest.js";

const FULL = 1.9; // seconds to full speed
const TOP = 113; // radians a second, about eighteen turns
const REACH = 1.2; // seconds between the nearest thing starting to give way and the farthest
const PULL = 1.4e8; // px³/s², how strongly the wheel attracts at first
const GROWS = 3.4; // how many times stronger that gets
const GROWN = 8; // seconds until it is that strong
const DECAY = 3.6; // seconds of full drag in which an orbit loses most of its height
const BACK = 1.3; // seconds between the nearest thing going home and the farthest

const SMEAR = [
  [0.005, 0.42],
  [0.01, 0.2],
]; // seconds back, and how strong that still shows

/** Starts it. Returns what to call when the logo is let go. */
export function holdLogo() {
  const logo = document.querySelector(".logo");
  const spot = logo.getBoundingClientRect();
  const [cx, cy] = [spot.left + spot.width / 2, spot.top + spot.height / 2];
  const color = getComputedStyle(logo).color;
  const flock = letLoose("holding", true);
  const paint = markPainter(spot, color, 2.6);

  let held = 0; // seconds
  let released = 0; // when it was let go
  let turn = 0;
  let speed = 0;
  let rest = 0; // the turn it stops at
  let size = 1;
  let caught = 0;
  let gravity = 1; // how many times as strong as at first

  flock.tick = (dt) => {
    held += dt;
    if (!released) gravity = 1 + (GROWS - 1) * clamp((held - 1) / GROWN) ** 1.5;
    if (!released) {
      speed += (TOP * clamp(held / FULL) ** 2 - speed) * dt * 6;
      turn += speed * dt;
    } else {
      // Runs down to the next upright position; the mark looks the same upside down.
      speed += (36 * (rest - turn) - 12 * speed) * dt;
      turn += speed * dt;
    }
    size += ((released ? 1 : 1 + 1.6 * (caught / flock.letters.length)) - size) * dt * 7;
  };
  // Everything falls into an orbit of its own, by the laws planets follow. Its place on the page is the
  // far end of the orbit, so it leaves gently and falls faster the closer it comes. Each time around the drag
  // near the wheel takes some speed, so the far end creeps in, until it circles tight and fast.
  const distance = (l) => Math.hypot(l.home.x - cx, l.home.y - cy);
  const farthest = Math.max(...flock.letters.map(distance));
  const ring = Math.min(165, Math.min(flock.w, flock.h) * 0.3); // px, the widest orbit in the end
  flock.letters.forEach((l, i) => {
    const chance = (n) => (i * n) % 1; // even, but never regular
    l.far = distance(l) / farthest;
    l.late = l.far * REACH + chance(0.618034) * 0.7;
    l.near = Math.min(distance(l) * 0.85, mix(54, ring, chance(0.56984) ** 0.7));
    l.start = l.out = distance(l);
    l.lean = Math.atan2(cy - l.home.y, cx - l.home.x); // where on its orbit it comes closest
    l.drift = (chance(0.754878) - 0.5) * 0.7; // an orbit slowly turns itself, no two alike
    l.flat = Math.max(Math.min(1, 34 / l.near), mix(0.42, 1, chance(0.819173))); // its plane is tilted, so we see it narrower
    l.around = Math.PI;
    l.tumble = (chance(0.45) - 0.5) * 5;
    l.fell = 0; // seconds since it gave way
    l.dragged = 0; // seconds of full drag so far
    l.orbits = false;
  });
  /** Where a thing is on its orbit when it has come `around` so far. */
  const place = (l, around, to) => {
    const oval = (l.out - l.close) / (l.out + l.close);
    const r = (2 * l.out * l.close) / (l.out + l.close) / (1 + oval * Math.cos(around));
    const [along, across] = [r * Math.cos(around), r * Math.sin(around) * l.flat];
    to.x = cx + along * Math.cos(l.lean) - across * Math.sin(l.lean);
    to.y = cy + along * Math.sin(l.lean) + across * Math.cos(l.lean);
    return r;
  };
  const at = {};
  flock.move = (l, dt) => {
    if (released && held - released >= l.late) {
      if (!l.homing) {
        l.homing = true;
        l.tilt = Math.atan2(Math.sin(l.tilt), Math.cos(l.tilt)); // the short way back to upright
        l.to = { ...l.home, size: 1, alpha: 1, tilt: 0, large: 0 };
      }
      return false; // the spring takes it from here, with the speed it has
    }
    if (!released && held > 0.2 + l.late) {
      l.fell += dt;
      // The air whirls along with the wheel: thick close to it, thin far out.
      l.dragged += dt * mix(0.16, 1, clamp(ring / Math.hypot(l.x - cx, l.y - cy)) ** 2);
    }
    if (!l.fell) return true;
    // Its closest point stays, its farthest comes in: what drag does to a satellite. And as the wheel gets
    // heavier, every orbit tightens.
    l.close = Math.max(Math.min(l.near, 50), l.near / gravity ** 0.3);
    l.out = l.close + ((l.start - l.close) * Math.exp(-l.dragged / DECAY)) / gravity ** 0.3;
    if (!l.orbits && l.fell > 1.2) {
      l.orbits = true;
      if (++caught > flock.letters.length / 2) found("hold");
    }
    const oval = (l.out - l.close) / (l.out + l.close);
    const width = (2 * l.out * l.close) / (l.out + l.close);
    const reach = 1 + oval * Math.cos(l.around);
    // Equal areas in equal times.
    l.pace = Math.sqrt((PULL * gravity) / width ** 3) * reach * reach * ease(clamp(l.fell / 0.7));
    l.around += l.pace * dt;
    l.lean += l.drift * dt * clamp(l.fell);
    const r = place(l, l.around, at);
    // Let go, it flies off with the speed it has, within reason.
    const [vx, vy] = [(at.x - l.x) / dt, (at.y - l.y) / dt];
    const most = Math.min(1, 2000 / (Math.hypot(vx, vy) + 1));
    l.v = { x: vx * most, y: vy * most };
    l.x = at.x;
    l.y = at.y;
    // One half of a tilted orbit is nearer to the eye. Close to the wheel things are a little smaller.
    const depth = Math.sin(l.around) * Math.sqrt(1 - l.flat * l.flat);
    l.to.size = mix(1, mix(0.62, 1, clamp(r / 420)) * (1 + 0.35 * depth), clamp(l.fell / 0.6));
    l.tilt += (l.tumble + l.pace * 0.4) * clamp(l.fell) * dt;
    l.to.tilt = l.tilt;
    return true;
  };
  // Fast things smear along their orbit, as they would on film.
  const ghost = {};
  flock.under = (context, sharp, put) => {
    if (flock.late > 12) return; // not on a device that has trouble enough
    for (const l of flock.letters) {
      if (l.homing || !l.fell || l.kind === "line") continue;
      const blur = clamp((Math.hypot(l.v.x, l.v.y) - 550) / 900) * l.alpha;
      if (!blur) continue;
      ghost.tilt = l.tilt;
      ghost.size = l.size;
      for (const [back, strength] of SMEAR) {
        place(l, l.around - l.pace * back, ghost);
        put(l.print, ghost, blur * strength);
      }
    }
  };
  flock.paint = (context, sharp, strength) => {
    const shake = (speed / TOP) ** 2 * 2.4;
    paint(
      context,
      (t) => {
        const angle = turn + (speed * t) / 1000;
        return { x: cx + Math.cos(angle) * shake, y: cy + Math.sin(angle) * shake, scale: size, turn: angle };
      },
      0,
      sharp,
      strength,
    );
  };
  flock.still = () => Math.abs(speed) < 0.02 && Math.abs(rest - turn) < 0.003 && Math.abs(size - 1) < 0.004;

  return () => {
    if (released || flock.over) return;
    released = held;
    rest = Math.ceil((turn + speed / 6) / Math.PI) * Math.PI;
    // The nearest are home first, the farthest last; sooner after a short hold.
    const spread = BACK * clamp(held / (REACH + 1));
    for (const l of flock.letters) l.late = l.fell ? l.far * spread : 0;
    flock.home();
  };
}
