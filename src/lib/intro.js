// The opening, as one movement. The logo appears in the middle (index.css does that part, before any
// script has run) and starts to turn from rest, barely at first, then faster and faster. It is a little out of
// balance, so the speed makes it shake, and as it shakes the page's letters fly off it and curve to
// their places. Then it runs down and glides to its own place while the last letters land.
// Zero on the clock is the moment the first letter flies off, at full speed.
// Everything is drawn on one canvas, so nothing can fall out of step.
import { clamp, HANDOVER, lettersIn, mix, pen, running } from "./letters.js";
import { MARK, MARK_BOX, MARK_CENTRE } from "./mark.js";

const PICK_UP = 1800; // ms the logo takes from rest to full speed
const GATHER = 560; // ms, only when it plays again: meanwhile the page is drawn back into the logo
const AGAIN = 1900; // ms it takes to full speed then
const FULL = 420; // ms it stays at full speed after the first letter
const RELEASE = 560; // ms between the first and the last letter to leave the logo
const FLIGHT = 860; // ms each letter takes to its place
const HOME = [480, 1500]; // ms, when the logo leaves the middle and when it is in the header
const OBJECTS = 790; // ms, when the 3D objects start to settle in
const TURNS = 6660; // degrees in all, whole half turns: about twelve turns a second at full speed
// ms of movement each picture holds, as a film camera does. It is longer than one picture lasts, or the
// six sides would seem to slow down and turn backwards, like the wheels of a wagon in a film.
const SHUTTER = 28;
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
const SWING = [13, 14.4]; // swings a second of the mount, sideways and up and down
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

/** How many moments to blend for a turn of `degrees`. Only these divide full white without a remainder. */
const moments = (degrees) => (degrees < 0.3 ? 1 : degrees < 1.5 ? 3 : degrees < 4 ? 5 : degrees < 45 ? 17 : 51);

/** A path from `p` that sets off with a push `m` and comes to rest at `q`. */
export const curve = (p, m, q, t) => p + (q - p) * ease(t) + m * t * (1 - t) ** 3 * (1 + 3 * t);

/** Pictures of the letters, each drawn once: moving pictures is cheap and glides between pixels. */
function printer(dpr) {
  const FINE = 1.5; // drawn larger than shown, so a letter that comes near stays sharp
  const prints = new Map();
  return ({ char, style }) => {
    const key = `${char} ${style.weight} ${style.size} ${style.color}`;
    if (!prints.has(key)) {
      const context = pen();
      const side = Math.ceil(style.size * 2);
      const { canvas } = context;
      canvas.width = canvas.height = side * dpr * FINE;
      context.scale(dpr * FINE, dpr * FINE);
      context.font = `${style.weight} ${style.size}px ${style.family}`;
      context.fillStyle = `rgb(${style.color.join()})`;
      context.textAlign = "center";
      context.fillText(char, side / 2, side / 2 + style.size * 0.35);
      prints.set(key, { canvas, side });
    }
    return prints.get(key);
  };
}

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

  const [w, h, dpr] = [root.clientWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)];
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
  const awayAt = (t) => (t < 0 ? (again ? ease(clamp((t + lead) / GATHER)) : 1) : 1 - ease(clamp((t - HOME[0]) / (HOME[1] - HOME[0]))));
  const logoAt = (t) => {
    const away = awayAt(t);
    const now = wheel(t);
    const reach = mix(0.3, 1, away); // the small logo in the header shakes less
    return { x: mix(hx, cx, away) + now.x * reach, y: mix(hy, cy, away) + now.y * reach, scale: mix(1, big, away), turn: (now.turn * Math.PI) / 180 };
  };

  // ---- the letters. Each leaves along one of the mark's two arms, wherever that points just then.
  const print = printer(dpr);
  const push = Math.min(Math.max(w, h), 1500) * 0.95;
  const found = lettersIn(page, true).sort((a, b) => a.y - b.y || a.x - b.x);
  const letters = found.map((l, i) => {
    const chance = (n) => (i * n) % 1; // even, but never regular
    const leaves = RELEASE * ((i + chance(0.754878) * 12) / (found.length + 12)) ** 1.25; // most of them early
    const source = logoAt(leaves);
    const angle = source.turn + (i % 2) * Math.PI + (chance(0.56984) - 0.5) * 1.1;
    const rim = 9 * source.scale;
    const force = push * mix(0.55, 1, chance(0.32472));
    const [x, y] = [l.x + l.width / 2, l.y - l.style.size * 0.35];
    return {
      ...l,
      print: print(l),
      leaves,
      x,
      y,
      fromX: source.x + Math.cos(angle) * rim,
      fromY: source.y + Math.sin(angle) * rim,
      // What flies off a wheel leaves along its rim more than straight outwards.
      pushX: (Math.cos(angle) * 0.6 - Math.sin(angle) * 0.8) * force,
      pushY: (Math.sin(angle) * 0.6 + Math.cos(angle) * 0.8) * force,
      tilt: (chance(0.6823) - 0.5) * 4,
      near: chance(0.45) * 0.55,
      early: chance(0.61) * 0.12,
    };
  });

  const context = pen();
  const { canvas } = context;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: 0, top: 0 });
  document.body.append(canvas);
  page.classList.add("morphing");
  root.classList.add("waiting", "opening");

  // ---- drawing
  let sharp = dpr; // canvas pixels per screen pixel
  const half = new Path2D(`M${MARK.split(" ").join("L")}Z`);
  const mark = new Path2D(half);
  mark.addPath(half, new DOMMatrix().translate(2 * MARK_CENTRE[0], 2 * MARK_CENTRE[1]).scale(-1, -1));
  const unit = Math.min(spot.width / MARK_BOX.w, spot.height / MARK_BOX.h);
  const film = pen();
  const drawLogo = (t, strength) => {
    // All moments the shutter is open are blended, each as strongly as the others. The film is a small
    // canvas that moves with the logo; it is exposed in pure white and then tinted.
    const middle = logoAt(t - SHUTTER / 2);
    const side = Math.ceil(27 * big * 1.7 * sharp);
    if (film.canvas.width !== side) film.canvas.width = film.canvas.height = side;
    const [left, top] = [Math.round(middle.x * sharp - side / 2), Math.round(middle.y * sharp - side / 2)];
    const count = moments(((logoAt(t).turn - logoAt(t - SHUTTER).turn) * 180) / Math.PI);
    film.setTransform(1, 0, 0, 1, 0, 0);
    film.globalCompositeOperation = "source-over";
    film.globalAlpha = 1;
    film.clearRect(0, 0, side, side);
    film.globalCompositeOperation = "lighter";
    film.globalAlpha = 1 / count;
    film.fillStyle = "#fff";
    for (let i = 0; i < count; i++) {
      const { x, y, scale, turn } = logoAt(count === 1 ? t : t - (SHUTTER * i) / count);
      film.setTransform(sharp, 0, 0, sharp, x * sharp - left, y * sharp - top);
      film.rotate(turn);
      film.scale(unit * scale, unit * scale);
      film.translate(-MARK_CENTRE[0], -MARK_CENTRE[1]);
      film.fill(mark);
    }
    film.setTransform(1, 0, 0, 1, 0, 0);
    film.globalCompositeOperation = "source-in";
    film.globalAlpha = 1;
    film.fillStyle = ink;
    film.fillRect(0, 0, side, side);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = strength;
    context.drawImage(film.canvas, left, top);
  };
  const put = ({ print: { canvas: picture, side } }, x, y, size, tilt, alpha) => {
    if (alpha < 0.01) return;
    context.globalAlpha = alpha;
    const [c, s] = [Math.cos(tilt) * size * sharp, Math.sin(tilt) * size * sharp];
    context.setTransform(c, s, -s, c, x * sharp, y * sharp);
    context.drawImage(picture, -side / 2, -side / 2, side, side);
  };

  let frame = 0;
  let last = 0;
  let time = 0;
  let late = 0;
  let landed = false;
  let settled = false;
  const settle = () => {
    settled = true;
    root.classList.replace("waiting", "arriving");
    setTimeout(() => root.classList.remove("arriving"), 1100);
  };
  const land = () => {
    landed = true;
    page.classList.add("landing");
    page.classList.remove("morphing");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        page.classList.remove("landing");
        root.classList.remove("opening"); // the lines fade in
      }),
    );
  };
  // Anything the visitor does ends it: nobody should have to wait for an animation.
  const skips = ["pointerdown", "keydown", "wheel", "touchmove"];
  const skip = () => running.finish?.();
  const finish = () => {
    cancelAnimationFrame(frame);
    skips.forEach((type) => removeEventListener(type, skip));
    if (!landed) land();
    if (!settled) settle();
    canvas.remove();
    running.finish = null;
    onDone?.();
  };
  running.finish = finish;
  skips.forEach((type) => addEventListener(type, skip, { passive: true }));

  const draw = (now) => {
    // After a hiccup it goes on from where it was, instead of jumping ahead.
    const passed = last && now ? now - last : 0;
    time += Math.min(passed, 34);
    last = now;
    // A device that can't keep up gets a coarser picture, which is hard to notice in motion.
    if (passed > 24 && ++late === 4 && sharp > 1) {
      sharp = 1;
      canvas.width = w;
      canvas.height = h;
    }
    const t = time - lead;
    if (t >= OBJECTS && !settled) settle();
    if (t >= LANDED && !landed) land();
    const strength = 1 - clamp((t - LANDED) / HANDOVER);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const l of letters) {
      if (t < l.leaves) {
        if (!again) continue;
        // Drawn in: from its place on the page to the logo.
        const u = ease(clamp(((t + lead) / GATHER) * 1.12 - l.early));
        const to = logoAt(t);
        put(l, mix(l.x, to.x, u), mix(l.y, to.y, u), mix(1, 0.35, u), l.tilt * u, clamp((1 - u) * 5));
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
