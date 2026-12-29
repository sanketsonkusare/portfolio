// How the paper plane flies. The page is a table seen from above and a little from the front: x to the
// right, y down the page, z up from it. Weight, lift, drag and banked turns move the plane; a light hand
// on the rudder keeps it over the page and brings it home. Units are px and seconds.
import { clamp } from "../letters.js";

const STEEP = 1.13; // radians, the most it banks
const TILT = 0.34; // how much of its weight pulls it down the page
const EDGE = 34; // px it likes to keep from the edge of the window
const SETTLE = 4.6; // 1/s, how firmly home pulls once it is near
const LONGEST = 3.3; // seconds of flying before home pulls anyway

/** The speed at which it flies level, and what follows from it, for a window of this size. */
export function trim(w, h) {
  const cruise = Math.min(900, Math.max(320, w * 0.63));
  const radius = Math.min(w * 0.17, h * 0.2, 172);
  return { cruise, radius, gravity: cruise ** 2 / (radius * Math.tan(STEEP * 0.92)) };
}

const turnTo = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** How far the edge of the window is in this direction. */
function room({ x, y }, heading, { w, h }) {
  const along = (at, way, size) => (Math.abs(way) < 1e-6 ? Infinity : ((way > 0 ? size - EDGE : EDGE) - at) / way);
  return Math.max(0, Math.min(along(x, Math.cos(heading), w), along(y, Math.sin(heading), h)));
}

/** Which way around it stays over the page: 1 is clockwise. */
function bestSide(p, heading, radius, { w, h }, home) {
  const cost = (side) => {
    const [x, y] = [p.x - Math.sin(heading) * radius * side, p.y + Math.cos(heading) * radius * side];
    const over = (at, size) => Math.max(0, radius + EDGE - at) + Math.max(0, at + radius + EDGE - size);
    // Home inside the circle cannot be reached by turning, so that side is worse.
    return over(x, w) + over(y, h) + Math.max(0, radius * 1.3 - Math.hypot(home.x - x, home.y - y)) * 0.6;
  };
  return cost(1) <= cost(-1) ? 1 : -1;
}

/**
 * A plane just thrown.
 * @param {{ x, y, z, vx, vy }} from  @param {{ x, y }} home  @param {{ w, h }} size  the window
 * @param {{ left, right, top, bottom }} text  where the letters are. Thrown away from them, it turns and
 *   crosses them on its way back.
 * @param {number} [chance]  0 to 1, so that two equal throws still differ
 */
export function launch(from, home, size, text, chance = Math.random()) {
  const air = trim(size.w, size.h);
  const thrown = Math.hypot(from.vx, from.vy);
  const heading = Math.atan2(from.vy, from.vx);
  const soon = { x: from.x + Math.cos(heading) * air.radius * 1.3, y: from.y + Math.sin(heading) * air.radius * 1.3 };
  const over = soon.x > text.left && soon.x < text.right && soon.y > text.top && soon.y < text.bottom - (text.bottom - text.top) * 0.2;
  const wide = text.right - text.left;
  const across = { x: from.vx > 0 ? text.left + wide * 0.16 : text.right - wide * 0.16, y: text.top + (text.bottom - text.top) * (0.35 + 0.4 * chance) };
  // Close to the edge it is thrown towards, it has to turn hard.
  const tight = clamp(1.4 - room(from, heading, size) / (air.radius * 1.9));
  return {
    ...air,
    x: from.x,
    y: from.y,
    z: from.z,
    speed: Math.min(air.cruise * (1.6 - 0.8 * tight), Math.max(air.cruise * 0.95, thrown)),
    heading,
    climb: 0.12 + 0.1 * chance,
    bank: 0,
    high: air.radius * (0.55 + 0.35 * chance), // px above the page it is trimmed for
    straight: 0.2 + 0.28 * chance, // seconds before it may turn
    wander: (chance - 0.5) * 0.9, // radians a second the first leg curves
    side: 0,
    time: 0,
    settling: 0,
    tight,
    via: over ? null : across,
    home,
    size,
  };
}

/** One small step in time. When `settling` starts it goes home on a spring, still moving as it was. */
export function fly(p, dt) {
  p.time += dt;
  if (p.settling) return settle(p, dt);
  const goal = p.via ?? p.home;
  const way = Math.atan2(goal.y - p.y, goal.x - p.x);
  const far = Math.hypot(goal.x - p.x, goal.y - p.y);
  let turn = p.wander;
  if (!p.side) {
    const ahead = room(p, p.heading, p.size);
    const soon = ahead < p.radius * 1.1 + p.speed * 0.17;
    if (soon || (p.time > p.straight && far > p.radius * 2.2)) p.side = bestSide(p, p.heading, p.radius, p.size, goal);
  }
  if (p.side) {
    let off = turnTo(way - p.heading);
    // Around the chosen way, until home is ahead.
    if (!p.found && Math.abs(off) > 1.3 && Math.sign(off) !== p.side) off += p.side * 2 * Math.PI;
    else if (Math.abs(off) < 1.3) p.found = true;
    turn = off * 5;
    if (p.via && (far < p.radius * 0.7 || (p.found && Math.abs(off) > 1.2 && far < p.radius * 2))) {
      p.via = null;
      p.found = false;
      p.side = bestSide(p, p.heading, p.radius, p.size, p.home);
    } else if (!p.via && p.found) p.tight *= Math.exp(-3 * dt);
    if (!p.via && ((p.found && Math.abs(off) < 0.9 && far < (p.speed / SETTLE) * 1.15) || p.time > LONGEST)) return begin(p, dt);
  }

  const lift = p.gravity * (p.speed / p.cruise) ** 2;
  const bank = Math.max(-STEEP, Math.min(STEEP, Math.atan2(turn * p.speed, p.gravity)));
  p.bank += (bank - p.bank) * (1 - Math.exp(-(7 + 9 * p.tight) * dt)); // it takes a moment to lean over
  const pull = Math.min(2.4, 1 / Math.cos(p.bank)) * (1 + 0.7 * p.tight); // in a bank it needs more lift
  const trimmed = pull * (1 + 0.45 * Math.max(-1, Math.min(1, (p.high - p.z) / p.high))); // which also looks after its height
  p.heading += ((lift * pull * Math.sin(p.bank) + TILT * p.gravity * 0.5 * Math.cos(p.heading)) / p.speed) * dt;
  p.climb += ((lift * trimmed * Math.cos(p.bank) - p.gravity * Math.cos(p.climb)) / p.speed - p.climb * 2.2) * dt;
  p.climb = Math.max(-0.6, Math.min(0.6, p.climb));
  const weight = p.gravity * (TILT * Math.sin(p.heading) - Math.sin(p.climb) * 0.6);
  p.speed += (weight + p.cruise * 2.4 * (1 - (p.speed / p.cruise) ** 2)) * dt;
  p.speed = Math.max(p.cruise * 0.6, p.speed);
  p.x += Math.cos(p.heading) * Math.cos(p.climb) * p.speed * dt;
  p.y += Math.sin(p.heading) * Math.cos(p.climb) * p.speed * dt;
  p.z = Math.max(12, p.z + Math.sin(p.climb) * p.speed * dt);
  return p;
}

function begin(p, dt) {
  const level = Math.cos(p.climb) * p.speed;
  p.v = { x: Math.cos(p.heading) * level, y: Math.sin(p.heading) * level, z: Math.sin(p.climb) * p.speed };
  p.settling = 1e-6;
  return settle(p, dt);
}

function settle(p, dt) {
  p.settling += dt;
  const firm = clamp(p.settling / 0.3); // the pull comes on gently
  const pull = SETTLE + 6 * p.settling;
  for (const axis of ["x", "y", "z"]) {
    p.v[axis] += (pull * pull * ((p.home[axis] ?? 0) - p[axis]) - 2 * pull * p.v[axis]) * firm * dt;
    p[axis] += p.v[axis] * dt;
  }
  p.speed = Math.hypot(p.v.x, p.v.y);
  if (p.speed > p.cruise * 0.12) {
    const before = p.heading;
    p.heading += turnTo(Math.atan2(p.v.y, p.v.x) - p.heading) * (1 - Math.exp(-9 * dt));
    p.bank += (Math.max(-1, Math.min(1, ((p.heading - before) / dt) * 0.12)) - p.bank) * (1 - Math.exp(-7 * dt));
  } else p.bank *= Math.exp(-7 * dt);
  // It rears up to brake, as a bird does.
  p.climb += (0.55 * clamp(p.speed / p.cruise / 0.6) - p.climb) * (1 - Math.exp(-5 * dt));
  return p;
}

/** Whether it lies still in its place. */
export const landed = (p) => p.settling > 0 && Math.hypot(p.home.x - p.x, p.home.y - p.y) < 0.25 && p.speed < 6;
