// Hold the logo, and it spins faster and faster until it pulls the whole page into orbit: letters,
// objects, icons and lines, the nearest first and the farthest last, closer and
// faster all the time. Let go, and each climbs an orbit back out to its place, the nearest first.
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
const STAGGER = 0.5; // seconds between the nearest thing leaving for home and the farthest
const CLIMB = [0.85, 2]; // seconds the way home takes, for the nearest and the farthest
const FOLLOW = [14, 5]; // 1/s, how soon the speed it had is lost in the climb, close to the wheel and far out

const SMEAR = [
  [0.005, 0.42],
  [0.01, 0.2],
]; // seconds back, and how strong that still shows

/** From 0 to 1 over the last bit of a climb: it comes to rest there, and does not just stop. */
const landing = (left, soft) => (left < soft ? Math.sin((Math.PI / 2) * (left / soft)) ** (2 / 3) : 1);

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
  let wheel = null; // how it runs down, once let go
  let size = 1;
  let caught = 0;
  let gravity = 1; // how many times as strong as at first

  flock.tick = (dt) => {
    held += dt;
    if (!released) {
      gravity = 1 + (GROWS - 1) * clamp((held - 1) / GROWN) ** 1.5;
      speed += (TOP * clamp(held / FULL) ** 2 - speed) * dt * 6;
      turn += speed * dt;
    } else if (wheel.power) {
      // Its spin goes into the things that climb away from it, and is used up as the last one is home.
      const left = 1 - clamp((held - released) / wheel.time);
      turn = wheel.rest - wheel.way * left ** wheel.power;
      speed = ((wheel.way * wheel.power) / wheel.time) * left ** (wheel.power - 1);
    } else {
      // Hardly turning yet: on to the next upright position; the mark looks the same upside down.
      speed += (36 * (wheel.rest - turn) - 12 * speed) * dt;
      turn += speed * dt;
    }
    const full = 1 + 1.6 * (caught / flock.letters.length);
    size += ((released ? 1 + ((full - 1) * speed) / wheel.speed : full) - size) * dt * 7;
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
  /**
   * The way home: the fall, backwards. Home is the far end of an orbit that passes through where the thing is
   * now, so it leaves the wheel fast, loses speed as it climbs, and has next to none when it arrives.
   */
  const leave = (l) => {
    const [dx, dy] = [l.x - cx, l.y - cy];
    const r = Math.min(l.start * 0.9999, Math.hypot(dx, dy));
    const near = Math.min(l.close, r * 0.98);
    const oval = (l.start - near) / (l.start + near);
    const width = (2 * l.start * near) / (l.start + near);
    const from = Math.acos(Math.min(1, Math.max(-1, (width / r - 1) / oval)));
    const time = mix(CLIMB[0], CLIMB[1], l.far) * mix(0.75, 1, clamp(held / 4));
    // It goes on around the wheel the way it was going. What is slow and far out takes the short way.
    const [there, now] = [Math.atan2(l.home.y - cy, l.home.x - cx), Math.atan2(dy, dx)];
    const round = Math.max(0, (dx * l.v.y - dy * l.v.x) / (r * r + 1)); // radians a second
    const back = mix(Math.PI, 0.5, clamp((round * time - 2) / 6));
    const sweep = ((((there - now + back) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - back;
    const soft = 0.4 * Math.sqrt(near / l.start);
    // How long it takes by the laws of orbits, up to the strength of the pull, which is then chosen to fit.
    const steps = 60;
    let law = 0;
    for (let i = 0; i < steps; i++) {
      const left = (Math.PI - from) * ((i + 0.5) / steps) ** 3;
      const part = (Math.PI - from) * (((i + 1) / steps) ** 3 - (i / steps) ** 3);
      law += part / ((1 + oval * Math.cos(Math.PI - left)) ** 2 * landing(left, soft));
    }
    const spin = l.tumble + l.pace * 0.4;
    const upright = 2 * Math.PI * Math.round((l.tilt + (spin * time) / 3) / (2 * Math.PI));
    l.climb = { oval, width, from, around: from, now, sweep, soft, time, follow: mix(...FOLLOW, clamp((r - 80) / 320)), pull: law / time, age: 0, upright, lean: upright - l.tilt, size: l.size };
    // The speed it has does not fit that orbit at once. The difference dies away on the first stretch.
    const [x, y] = [l.x, l.y];
    const [vx, vy] = [l.v.x, l.v.y];
    const dt = 0.001;
    const a = climbTo(l.climb, l.climb.around, {});
    const b = climbTo(l.climb, from + dt * climbPace(l.climb), {});
    Object.assign(l.climb, { ox: x - a.x, oy: y - a.y, ux: vx - (b.x - a.x) / dt, uy: vy - (b.y - a.y) / dt });
  };
  const climbPace = (c) => c.pull * (1 + c.oval * Math.cos(c.around)) ** 2 * landing(Math.PI - c.around, c.soft);
  const climbTo = (c, around, to) => {
    const r = c.width / (1 + c.oval * Math.cos(around));
    const angle = c.now + (c.sweep * (around - c.from)) / (Math.PI - c.from);
    to.x = cx + r * Math.cos(angle);
    to.y = cy + r * Math.sin(angle);
    return to;
  };
  const climb = (l, dt) => {
    const c = l.climb;
    if (c.done) return;
    c.age += dt;
    c.around = Math.min(Math.PI, c.around + climbPace(c) * dt);
    const left = 1 - clamp(c.age / c.time);
    const fades = Math.exp(-c.follow * c.age) * left;
    climbTo(c, c.around, at);
    const x = at.x + (c.ox + (c.ux + c.follow * c.ox) * c.age) * fades;
    const y = at.y + (c.oy + (c.uy + c.follow * c.oy) * c.age) * fades;
    l.v.x = (x - l.x) / dt;
    l.v.y = (y - l.y) / dt;
    l.x = x;
    l.y = y;
    l.tilt = l.to.tilt = c.upright - c.lean * left ** 3;
    l.to.size = mix(1, c.size, left * left);
    if (left || Math.hypot(x - l.home.x, y - l.home.y) > 0.3) return;
    c.done = true;
    Object.assign(l, { x: l.home.x, y: l.home.y, tilt: 0, v: { x: 0, y: 0 } });
    l.to.tilt = 0;
    l.to.size = 1;
  };
  const at = {};
  flock.move = (l, dt) => {
    if (released && l.fell && held - released >= l.late) {
      if (!l.climb) leave(l);
      climb(l, dt);
      return true;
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
    l.v.x = (at.x - l.x) / dt;
    l.v.y = (at.y - l.y) / dt;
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
    const smears = SMEAR.slice(0, Math.max(0, SMEAR.length - flock.level)); // fewer, or none, on a device that has trouble enough
    if (!smears.length) return;
    for (const l of flock.letters) {
      if (!l.fell || l.climb?.done || l.kind === "line") continue;
      const blur = clamp((Math.hypot(l.v.x, l.v.y) - 550) / 900) * l.alpha;
      if (!blur) continue;
      ghost.tilt = l.tilt;
      ghost.size = l.size;
      for (const [back, strength] of smears) {
        if (l.climb) Object.assign(ghost, { x: l.x - l.v.x * back, y: l.y - l.v.y * back });
        else place(l, l.around - l.pace * back, ghost);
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
      { sharp, level: flock.level },
      strength,
    );
  };
  flock.still = () => flock.letters.every((l) => !l.fell || l.climb?.done) && Math.abs(speed) < 0.02 && Math.abs(wheel.rest - turn) < 0.003 && Math.abs(size - 1) < 0.004;

  return () => {
    if (released || flock.over) return;
    released = held;
    // The nearest are home first, the farthest last; sooner after a short hold.
    const spread = STAGGER * clamp(held / 3);
    let last = 0;
    for (const l of flock.letters) {
      l.late = l.fell ? l.far * spread : 0;
      if (l.fell) last = Math.max(last, l.late + mix(CLIMB[0], CLIMB[1], l.far) * mix(0.75, 1, clamp(held / 4)));
    }
    const rest = Math.ceil((turn + (speed * last) / 3) / Math.PI) * Math.PI;
    const power = (speed * last) / (rest - turn);
    wheel = { rest, way: rest - turn, time: last, speed: speed || 1, power: power > 2 ? power : 0 };
    flock.home();
  };
}
