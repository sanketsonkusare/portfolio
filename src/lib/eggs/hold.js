// Hold the logo, and it spins faster and faster until the whole page circles around it: letters, objects,
// icons and lines, the nearest first and the farthest last. Let go, and they go home in the same order.
import { clamp, mix } from "../letters.js";
import { ease } from "../intro.js";
import { markPainter } from "../paintMark.js";
import { letLoose } from "./flock.js";
import { found } from "./nest.js";

const FULL = 1.9; // seconds to full speed
const TOP = 113; // radians a second, about eighteen turns
const REACH = 1.7; // seconds between the nearest thing starting to give way and the farthest
const BACK = 1.3; // seconds between the nearest thing going home and the farthest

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

  flock.tick = (dt) => {
    held += dt;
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
  // Everything gets an orbit of its own: an ellipse that swings close around the logo and far out into
  // the page. What was far away on the page gets the wide ones, and goes round faster.
  const distance = (l) => Math.hypot(l.home.x - cx, l.home.y - cy);
  const farthest = Math.max(...flock.letters.map(distance));
  const middle = Math.atan2(flock.h / 2 - cy, flock.w / 2 - cx);
  flock.letters.forEach((l, i) => {
    const chance = (n) => (i * n) % 1; // even, but never regular
    l.far = distance(l) / farthest;
    l.late = l.far * REACH + chance(0.618034) * 0.12;
    l.lean = Math.min(1.45, Math.max(0.12, middle + (chance(0.754878) - 0.5) * 1.1));
    const edge = Math.min((flock.w - cx) / Math.cos(l.lean), (flock.h - cy) / Math.sin(l.lean));
    const near = 46 + chance(0.56984) * 60;
    const out = Math.max(near + 60, edge * mix(0.3, 0.98, clamp(l.far * 0.75 + chance(0.32472) * 0.25)));
    l.long = (out + near) / 2;
    l.off = (out - near) / 2; // how far the middle of the ellipse is from the logo
    l.wide = l.long * mix(0.24, 0.62, chance(0.819173));
    l.pace = mix(2.1, 3.5, l.far) * mix(0.85, 1.15, chance(0.671044));
    l.tumble = (chance(0.45) < 0.5 ? -1 : 1) * mix(1.5, 6, l.far);
    l.around = chance(0.6823) * 2 * Math.PI; // spread all along, or they would travel as a crowd
    l.joined = 0;
  });
  flock.move = (l, dt) => {
    if (released && held - released >= l.late) {
      if (!l.homing) {
        l.homing = true;
        l.tilt = Math.atan2(Math.sin(l.tilt), Math.cos(l.tilt)); // the short way back to upright
        l.to = { ...l.home, size: 1, alpha: 1, tilt: 0, large: 0 };
      }
      return false; // the spring takes it from here, with the speed it has
    }
    if (!released) {
      const joined = clamp((held - 0.2 - l.late) / 1.1);
      if (joined > 0.5 && l.joined <= 0.5 && ++caught > flock.letters.length / 2) found("hold");
      l.joined = joined;
    }
    if (!l.joined) return true;
    const pull = ease(l.joined);
    l.around += l.pace * pull * dt;
    const lean = l.lean + 0.12 * Math.sin(l.around * 0.31 + l.off);
    const [along, across] = [l.off + l.long * Math.cos(l.around), l.wide * Math.sin(l.around)];
    const x = mix(l.home.x, cx + along * Math.cos(lean) - across * Math.sin(lean), pull);
    const y = mix(l.home.y, cy + along * Math.sin(lean) + across * Math.cos(lean), pull);
    l.v = { x: (x - l.x) / dt, y: (y - l.y) / dt };
    l.x = x;
    l.y = y;
    // One side of the ellipse is nearer to the eye than the other.
    l.to.size = mix(1, 1 + 0.4 * Math.sin(l.around), pull);
    l.tilt += l.tumble * pull * dt;
    l.to.tilt = l.tilt;
    return true;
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
    for (const l of flock.letters) l.late = l.joined ? l.far * spread : 0;
    flock.home();
  };
}
