// Hold the logo, and it spins faster and faster until it draws the whole page in: letters, objects,
// icons and lines, the nearest first and the farthest last. Let go, and everything springs back.
import { clamp, mix } from "../letters.js";
import { markPainter } from "../paintMark.js";
import { letLoose } from "./flock.js";
import { found } from "./nest.js";

const FULL = 1.9; // seconds to full speed
const TOP = 113; // radians a second, about eighteen turns
const REACH = 1.7; // seconds between the nearest thing starting to give way and the farthest
const FIRM = 13;

/** Starts it. Returns what to call when the logo is let go. */
export function holdLogo() {
  const logo = document.querySelector(".logo");
  const spot = logo.getBoundingClientRect();
  const [cx, cy] = [spot.left + spot.width / 2, spot.top + spot.height / 2];
  const color = getComputedStyle(logo).color;
  const flock = letLoose("holding", true);
  const paint = markPainter(spot, color, 2.6);
  const away = { x: Math.sign(flock.w / 2 - cx) || 1, y: 1 };

  let held = 0; // seconds
  let released = false;
  let turn = 0;
  let speed = 0;
  let rest = 0; // the turn it stops at
  let size = 1;
  let eaten = 0;

  flock.tick = (dt) => {
    if (!released) {
      held += dt;
      speed += (TOP * clamp(held / FULL) ** 2 - speed) * dt * 6;
      turn += speed * dt;
    } else {
      // Runs down to the next upright position; the mark looks the same upside down.
      speed += (36 * (rest - turn) - 12 * speed) * dt;
      turn += speed * dt;
    }
    size += ((released ? 1 : 1 + 1.6 * (eaten / flock.letters.length)) - size) * dt * 7;
  };
  // The nearest go first, the farthest last.
  const distance = (l) => Math.hypot(l.home.x - cx, l.home.y - cy);
  const farthest = Math.max(...flock.letters.map(distance));
  flock.letters.forEach((l, i) => {
    l.late = (distance(l) / farthest) * REACH + ((i * 0.618034) % 1) * 0.12;
  });
  flock.move = (l, dt) => {
    if (released) return false;
    const pull = clamp((held - 0.2 - l.late) / 0.8) ** 1.8;
    if (l.caught) {
      Object.assign(l, { x: cx, y: cy, v: { x: 0, y: 0 } });
      return true;
    }
    const [dx, dy] = [cx - l.x, cy - l.y];
    const far = Math.hypot(dx, dy) || 1;
    if (far < 20 && pull > 0.12) {
      l.caught = true;
      eaten++;
      if (eaten > flock.letters.length * 0.5) found("hold");
      l.alpha = 0;
      l.to.alpha = 0;
      return true;
    }
    // Its own place holds it less and less. Then it is steered inwards on a spiral, faster as it comes
    // closer, so that nothing swings past.
    const grip = FIRM * FIRM * (1 - pull) ** 2;
    const inwards = 520 + 1500 * clamp(1 - far / 1100);
    const round = 0.34 * clamp(far / 260);
    const steer = 9 * pull;
    const drag = 2 * FIRM * (1 - pull);
    l.v.x += (grip * (l.home.x - l.x) + ((dx + dy * round) / far) * inwards * steer - (drag + steer) * l.v.x) * dt;
    l.v.y += (grip * (l.home.y - l.y) + ((dy - dx * round) / far) * inwards * steer - (drag + steer) * l.v.y) * dt;
    l.x += l.v.x * dt;
    l.y += l.v.y * dt;
    l.to.size = mix(1, mix(0.35, 1, clamp(far / 220)), pull);
    // The closer it comes, the faster it tumbles.
    l.tilt += pull * pull * (3 + 2600 / (far + 60)) * dt;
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
    released = true;
    rest = Math.ceil((turn + speed / 6) / Math.PI) * Math.PI;
    flock.letters.forEach((l, i) => {
      l.tilt = Math.atan2(Math.sin(l.tilt), Math.cos(l.tilt)); // the short way back to upright
      if (!l.caught) return;
      // What it had swallowed is thrown back into the page.
      const angle = ((i * 0.618034) % 1) * (Math.PI / 2);
      const force = 500 + ((i * 0.754878) % 1) * 1100;
      l.v = { x: Math.cos(angle) * force * away.x, y: Math.sin(angle) * force * away.y };
      l.caught = false;
    });
    flock.home();
  };
}
