// Hold the logo, and it spins faster and faster until it draws the whole page in. Let go, and
// everything springs back.
import { clamp, mix } from "../letters.js";
import { markPainter } from "../paintMark.js";
import { letLoose } from "./flock.js";

const FULL = 1.9; // seconds to full speed
const TOP = 76; // radians a second, about twelve turns
const FIRM = 13;

/** Starts it. Returns what to call when the logo is let go. */
export function holdLogo() {
  const logo = document.querySelector(".logo");
  const spot = logo.getBoundingClientRect();
  const [cx, cy] = [spot.left + spot.width / 2, spot.top + spot.height / 2];
  const color = getComputedStyle(logo).color;
  const flock = letLoose("holding");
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
  // The nearest letters go first, and no two at quite the same time.
  flock.letters.forEach((l, i) => {
    l.late = Math.hypot(l.home.x - cx, l.home.y - cy) / 1500 + ((i * 0.618034) % 1) * 0.55;
  });
  flock.move = (l, dt) => {
    if (released) return false;
    const pull = clamp((held - 0.25 - l.late) / 1.2) ** 1.8;
    if (l.caught) {
      Object.assign(l, { x: cx, y: cy, v: { x: 0, y: 0 } });
      return true;
    }
    const [dx, dy] = [cx - l.x, cy - l.y];
    const far = Math.hypot(dx, dy) || 1;
    if (far < 18 && pull > 0.12) {
      l.caught = true;
      eaten++;
      l.alpha = 0;
      l.to.alpha = 0;
      return true;
    }
    // Its own place still holds it, less and less; the logo draws it in and round.
    const grip = FIRM * FIRM * (1 - pull) ** 2;
    const force = pull * pull * 5200;
    const drag = mix(2 * FIRM, 1.6, pull);
    const round = 0.55 * clamp(far / 160);
    l.v.x += (grip * (l.home.x - l.x) + (force * (dx + dy * round)) / far - drag * l.v.x) * dt;
    l.v.y += (grip * (l.home.y - l.y) + (force * (dy - dx * round)) / far - drag * l.v.y) * dt;
    l.x += l.v.x * dt;
    l.y += l.v.y * dt;
    l.to.size = mix(1, mix(0.35, 1, clamp(far / 220)), pull);
    l.to.tilt = (l.v.x / 900) * pull;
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
