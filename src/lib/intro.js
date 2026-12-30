// The opening, as one movement. The logo appears in the middle (index.css does that part, before any
// script has run) and starts to turn from rest, barely at first, then faster and faster. It is a little out of
// balance, so the speed makes it shake, and as it shakes the whole page flies off it, letters, objects,
// icons and lines, and curves to its place. Then it runs down and glides to its own place while the last letters land.
// Zero on the clock is the moment the first letter flies off, at full speed.
// Everything is drawn on one canvas, so nothing can fall out of step.
import { clamp, HANDOVER, mix, pen, running, stamp } from "./letters.js";
import { pacer } from "./pace.js";
import { markPainter } from "./paintMark.js";
import { piecesOf } from "./pieces.js";

const PICK_UP = 1800; // ms the logo takes from rest to full speed
const GATHER = 900; // ms, only when it plays again: the page is drawn back into the logo, the nearest first
const AGAIN = 1900; // ms it takes to full speed then
const FULL = 420; // ms it stays at full speed after the first letter
const RELEASE = 560; // ms between the first and the last letter to leave the logo
const FLIGHT = 860; // ms each letter takes to its place
const GATHERED = GATHER + 80; // ms after which the last thing is in the logo
const ROOM = 240; // px around the logo, for its shaking
const HOME = [480, 1500]; // ms, when the logo leaves the middle and when it is in the header
const TURNS = 9900; // degrees in all, whole half turns: about eighteen turns a second at full speed
const LANDED = RELEASE + FLIGHT;

/** Starts and stops without a jerk. */
export const ease = (t) => t * t * t * (10 + t * (6 * t - 15));
/** The way covered while speed falls from 1 to 0 without a jerk, looking back from the end. From 0 to 1/2. */
const falling = (t) => t ** 3 - t ** 4 / 2;
/** How far the spin has come at `t`, from 0 to 1: from rest, slowly gaining speed for `up` ms, steady until `full`, at rest at `end`. */
export function spun(t, up, full, end) {
  const way = up / 3 + full + (end - full) / 2;
  if (t < 0) return ((up / 3) * clamp(1 + t / up) ** 3) / way;
  if (t < full) return (up / 3 + t) / way;
  return 1 - ((end - full) * falling(clamp((end - t) / (end - full)))) / way;
}

// The logo as an unbalanced wheel on a springy mount. Its heavy side pulls outwards with the square of
// the speed, so it hardly moves while it turns slowly and shakes hard near the pace the mount swings at.
const HEAVY = 3.8; // px the weight is off centre: more shakes harder
const SWING = [19.5, 21.4]; // swings a second of the mount, sideways and up and down
const DAMPING = 0.16; // how soon a swing dies out

/** The whole ride of the logo, a step for each ms from `-lead`: its turn in degrees and its shaking in px. */
export function ride(lead) {
  const steps = Math.ceil(lead + HOME[1]) + 1;
  const turn = new Float64Array(steps);
  const x = new Float64Array(steps);
  const y = new Float64Array(steps);
  const [wx, wy] = SWING.map((f) => (f * 2 * Math.PI) / 1000);
  let [vx, vy] = [0, 0];
  for (let i = 0; i < steps; i++) turn[i] = TURNS * spun(i - lead, lead, FULL, HOME[1]);
  for (let i = 1; i < steps; i++) {
    const angle = (turn[i] * Math.PI) / 180;
    const speed = ((turn[i] - turn[i - 1]) * Math.PI) / 180;
    const pull = HEAVY * speed * speed;
    vx += pull * Math.cos(angle) - 2 * DAMPING * wx * vx - wx * wx * x[i - 1];
    vy += pull * Math.sin(angle) - 2 * DAMPING * wy * vy - wy * wy * y[i - 1];
    x[i] = x[i - 1] + vx;
    y[i] = y[i - 1] + vy;
  }
  /** At any moment `t`, also between two steps. */
  return (t) => {
    const at = Math.min(steps - 1, Math.max(0, t + lead));
    const i = Math.min(steps - 2, Math.floor(at));
    const between = (list) => mix(list[i], list[i + 1], at - i);
    return { turn: between(turn), x: between(x), y: between(y) };
  };
}

/** A path from `p` that sets off with a push `m` and comes to rest at `q`. */
export const curve = (p, m, q, t) => p + (q - p) * ease(t) + m * t * (1 - t) ** 3 * (1 + 3 * t);

/**
 * Plays the opening.
 * @param {{ again?: boolean, onDone?: () => void }} options  `again` starts from the finished page
 */
export function playIntro({ again = false, onDone } = {}) {
  running.finish?.();
  const root = document.documentElement;
  const page = document.querySelector(".page");
  const logo = document.querySelector(".logo");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onDone?.();
  if (scrollY) scrollTo(0, 0);

  const [w, h] = [root.clientWidth, innerHeight];
  const middleOf = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const shown = logo.getBoundingClientRect();
  root.classList.remove("intro", "arriving");
  const spot = logo.getBoundingClientRect(); // its place in the header
  const [hx, hy] = middleOf(spot);
  const [cx, cy] = again ? [w / 2, h / 2] : middleOf(shown);
  const big = again ? 3.6 : shown.width / spot.width;
  const ink = getComputedStyle(logo).color;

  // ---- the logo at any moment
  const lead = again ? AGAIN : PICK_UP;
  const wheel = ride(lead);
  const awayAt = (t) => (t < 0 ? (again ? ease(clamp((t + lead) / 520)) : 1) : 1 - ease(clamp((t - HOME[0]) / (HOME[1] - HOME[0]))));
  const logoAt = (t) => {
    const away = awayAt(t);
    const now = wheel(t);
    const reach = mix(0.3, 1, away); // the small logo in the header shakes less
    return { x: mix(hx, cx, away) + now.x * reach, y: mix(hy, cy, away) + now.y * reach, scale: mix(1, big, away), turn: (now.turn * Math.PI) / 180 };
  };

  // ---- the letters. Each leaves along one of the mark's two arms, wherever that points just then.
  const push = Math.min(Math.max(w, h), 1500) * 0.95;
  const found = piecesOf(page).sort((a, b) => a.y - b.y || a.x - b.x);
  const farthest = Math.max(...found.map((l) => Math.hypot(l.x - cx, l.y - cy)));
  const letters = found.map((l, i) => {
    const chance = (n) => (i * n) % 1; // even, but never regular
    const leaves = RELEASE * ((i + chance(0.754878) * 12) / (found.length + 12)) ** 1.25; // most of them early
    const source = logoAt(leaves);
    const angle = source.turn + (i % 2) * Math.PI + (chance(0.56984) - 0.5) * 1.1;
    const rim = 9 * source.scale;
    const force = push * mix(0.55, 1, chance(0.32472));
    return {
      ...l,
      leaves,
      fromX: source.x + Math.cos(angle) * rim,
      fromY: source.y + Math.sin(angle) * rim,
      // What flies off a wheel leaves along its rim more than straight outwards.
      pushX: (Math.cos(angle) * 0.6 - Math.sin(angle) * 0.8) * force,
      pushY: (Math.sin(angle) * 0.6 + Math.cos(angle) * 0.8) * force,
      tilt: (chance(0.6823) - 0.5) * 4,
      near: chance(0.45) * 0.55,
      far: Math.hypot(l.x - cx, l.y - cy) / farthest,
    };
  });

  const context = pen();
  const { canvas } = context;
  const pace = pacer(canvas, w, h);
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  // While the logo is alone, the canvas is only as large as that takes: on a large screen a hundredth of the work.
  const all = { x: 0, y: 0, w, h };
  const middle = Math.min(w, h) > ROOM + 40 ? { x: Math.round((cx - ROOM / 2) / 20) * 20, y: Math.round((cy - ROOM / 2) / 20) * 20, w: ROOM, h: ROOM } : all;
  const cover = (part) => {
    if (part === pace.part) return;
    pace.cover(part);
    Object.assign(canvas.style, { width: `${part.w}px`, height: `${part.h}px`, left: `${part.x}px`, top: `${part.y}px` });
  };
  cover(again ? all : middle);
  document.body.append(canvas);
  page.classList.add("morphing");
  root.classList.add("waiting", "opening");

  // ---- drawing
  const paintLogo = markPainter(spot, ink, big);
  const placed = (t) => {
    const at = logoAt(t);
    return { ...at, x: at.x - pace.part.x, y: at.y - pace.part.y };
  };
  const drawLogo = (t, strength) => paintLogo(context, placed, t, pace, strength);
  const put = ({ picture }, x, y, size, tilt, alpha) => {
    if (alpha < 0.01) return;
    const { sharp, part } = pace;
    context.globalAlpha = alpha;
    const [c, s] = [Math.cos(tilt) * size * sharp, Math.sin(tilt) * size * sharp];
    context.setTransform(c, s, -s, c, (x - part.x) * sharp, (y - part.y) * sharp);
    stamp(context, picture);
  };

  let frame = 0;
  let time = 0;
  let landed = false;
  const land = () => {
    landed = true;
    page.classList.add("landing");
    page.classList.remove("morphing");
    root.classList.remove("waiting", "opening");
    root.classList.add("handing"); // the real things take over at once, without fading in
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        page.classList.remove("landing");
        root.classList.remove("handing");
      }),
    );
  };
  // Anything the visitor does ends it: nobody should have to wait for an animation.
  const skips = ["pointerdown", "keydown", "wheel", "touchmove"];
  const skip = () => running.finish?.();
  const finish = (fade = 0) => {
    cancelAnimationFrame(frame);
    skips.forEach((type) => removeEventListener(type, skip));
    if (!landed) land();
    if (fade) canvas.animate({ opacity: [1, 0] }, { duration: fade, fill: "forwards" }).finished.then(pace.over);
    else pace.over();
    running.finish = null;
    onDone?.();
  };
  running.finish = () => finish();
  skips.forEach((type) => addEventListener(type, skip, { passive: true }));

  const draw = (now) => {
    // A device that can't keep up gets a coarser picture, which is hard to notice in motion.
    time += pace.step(now);
    if (pace.level > 2 && !again) return finish(180); // and if that is no help, the page at once instead of a few jerky pictures
    const t = time - lead;
    if (t >= LANDED && !landed) land();
    const strength = 1 - clamp((t - LANDED) / HANDOVER);
    cover(t < 0 && (!again || t + lead > GATHERED) ? middle : all);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const l of letters) {
      if (t < l.leaves) {
        if (!again) continue;
        // Drawn in: from its place on the page to the logo.
        // The nearest go first, the farthest last.
        const u = clamp((t + lead - 120 - l.far * (GATHER - 420)) / 380) ** 2.2;
        const to = logoAt(t);
        put(l, mix(l.x, to.x, u), mix(l.y, to.y, u), mix(1, 0.35, u), l.tilt * u * 2, clamp((1 - u) * 5));
        continue;
      }
      const u = clamp((t - l.leaves) / FLIGHT);
      const rest = 1 - ease(u);
      const size = mix(0.4, 1, ease(clamp(u * 2.4))) * (1 + l.near * Math.sin(Math.PI * u) ** 2);
      put(l, curve(l.fromX, l.pushX, l.x, u), curve(l.fromY, l.pushY, l.y, u), size, l.tilt * rest, clamp(u * 9) * strength);
    }
    drawLogo(t, strength);

    if (strength > 0) frame = requestAnimationFrame(draw);
    else finish();
  };
  // The first frame stands in for what is on screen now; the clock starts with the next one.
  draw(0);
}
