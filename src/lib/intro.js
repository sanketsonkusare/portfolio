// The opening. The logo turns in the middle of the screen (index.css does that part, before any
// script has run), speeds up and throws out the page's letters. They swirl around it, then rearrange
// into the page while the logo flies to its place in the header.
import { clamp, glide, HANDOVER, lettersIn, mix, pen, running } from "./letters.js";

const GATHER = 420; // ms, only when it plays again: the page is drawn back into the logo
const THROW = 340; // ms between the first letter thrown and the last
const SETTLE = 640; // ms after which the letters start to leave for their places
const SPREAD = 220; // ms between the first to leave and the last
const FLIGHT = 540; // ms each takes to get there
const LANDED = SETTLE + SPREAD + FLIGHT;
const HOME = [860, 1360]; // ms, when the logo leaves the middle and when it is in the header
const OBJECTS = 1120; // ms, when the 3D objects start to settle in
const SPEED = 0.4; // degrees per ms, as in the "turn" animation in index.css
const BIG = 3.6; // how much larger the logo is in the middle, also in index.css

const outwards = (t) => 1 - (1 - clamp(t)) ** 4;

/** Degrees turned after a part `u` of the way to `total`: starts at speed `k`, ends at rest. */
export const turned = (u, k, total) => total * (k * u + (3 - 2 * k) * u ** 2 + (k - 2) * u ** 3);

/** The turn that brings a logo standing at `from` upright again. The mark looks the same upside down. */
export const uprightTurn = (from, least = 1260) => Math.ceil((from + least) / 180) * 180 - from;

/** How each letter flies: its place in the swirl, and when it leaves it. */
function plan(letters) {
  const reach = Math.min(innerWidth * 0.46, innerHeight * 0.5, 440);
  const top = Math.min(...letters.map((l) => l.y));
  const height = Math.max(1, Math.max(...letters.map((l) => l.y)) - top);
  return letters.map((letter, i) => {
    // Golden-angle steps spread the letters evenly without looking like a grid.
    const lane = (i * 0.754878) % 1; // 0 on the inside of the ring, 1 on the outside
    return {
      ...letter,
      lane,
      thrown: (i / letters.length) * THROW,
      angle: i * 2.399963,
      radius: reach * (0.48 + 0.52 * lane),
      lift: (((i * 0.324718) % 1) - 0.5) * reach * 0.24,
      swirl: 3.4 - lane * 1.1, // the inside of the ring turns faster
      tilt: ((i * 0.569840) % 1) * 5 - 2.5,
      leaves: SETTLE + ((letter.y - top) / height) * SPREAD * 0.7 + ((i * 0.381966) % 1) * SPREAD * 0.3,
      font: `${letter.style.weight} ${letter.style.size}px ${letter.style.family}`,
      color: `rgb(${letter.style.color.join()})`,
      half: letter.width / 2,
      rise: letter.style.size * 0.35,
    };
  });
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

  const from = parseFloat(getComputedStyle(logo).rotate) || 0;
  root.classList.remove("intro", "arriving");
  const spot = logo.getBoundingClientRect(); // its place in the header
  const [w, h, dpr] = [root.clientWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)];
  const [cx, cy] = [w / 2, h / 2];
  const [dx, dy] = [cx - spot.left - spot.width / 2, cy - spot.top - spot.height / 2];
  const letters = plan(lettersIn(page, true));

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

  const spin = uprightTurn(from);
  // How far the ring lies back: 1 faces the visitor, 0 is seen from its edge. A tall screen has room for a rounder one.
  const narrow = w < 600;
  const tilt = narrow ? 0.95 : 0.55;
  const start = (SPEED * HOME[1]) / spin;
  const place = (away, scale, degrees) => {
    logo.style.translate = `${dx * away}px ${dy * away}px`;
    logo.style.scale = mix(1, BIG, away) * scale;
    logo.style.rotate = `${degrees}deg`;
  };

  let frame = 0;
  let begin = 0;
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
    logo.removeAttribute("style");
    running.finish = null;
    onDone?.();
  };
  running.finish = finish;
  skips.forEach((type) => addEventListener(type, skip, { passive: true }));

  /** Where a letter is `t` ms after the throw began: x, y, size, tilt and strength. */
  const at = (l, t) => {
    const age = t - l.thrown;
    const out = outwards(age / 520);
    const angle = l.angle + l.swirl * (1 - Math.exp(-Math.max(0, age) / 420)) + age * 0.0006;
    const radius = 26 + (l.radius - 26) * out;
    const back = glide(clamp((t - l.leaves) / FLIGHT));
    const front = 0.5 + 0.5 * Math.sin(angle); // the ring lies tilted: its lower side is nearer
    const near = mix(0.6, narrow ? 1.4 : 1.9, front);
    return {
      x: mix(cx + Math.cos(angle) * radius, l.x + l.half, back),
      y: mix(cy + Math.sin(angle) * radius * tilt + l.lift * out, l.y - l.rise, back),
      size: mix(near * mix(0.2, 1, out), 1, back),
      tilt: l.tilt * (1 - back),
      alpha: clamp(age / 90) * mix(mix(0.3, 1, front), 1, back),
    };
  };
  let font = "";
  const put = (l, { x, y, size, tilt, alpha }) => {
    if (alpha < 0.01) return;
    if (l.font !== font) context.font = font = l.font;
    context.globalAlpha = alpha;
    context.fillStyle = l.color;
    const [c, s] = [Math.cos(tilt) * size * dpr, Math.sin(tilt) * size * dpr];
    context.setTransform(c, s, -s, c, x * dpr, y * dpr);
    context.fillText(l.char, -l.half, l.rise);
  };

  const wait = again ? GATHER : 0;
  const draw = (now) => {
    begin ||= now;
    const t = now - begin - wait;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    font = "";

    if (t < 0) {
      // Playing again: the letters fall into the logo while it comes to the middle.
      const u = 1 + t / GATHER;
      place(glide(u), 1, SPEED * GATHER * u ** 2);
      for (const l of letters) {
        const inwards = clamp(u * 1.25 - 0.25 * l.lane) ** 3;
        const rest = 1 - inwards;
        put(l, { x: mix(l.x + l.half, cx, inwards), y: mix(l.y - l.rise, cy, inwards), size: mix(1, 0.3, inwards), tilt: l.tilt * inwards, alpha: clamp(rest * 4) });
      }
      frame = requestAnimationFrame(draw);
      return;
    }

    // It swells a little as it throws, then travels home, upright just as it arrives.
    const base = again ? (SPEED * GATHER) % 180 : 0;
    const u = clamp(t / HOME[1]);
    const swell = 1 + 0.12 * Math.sin(Math.PI * clamp(t / 520));
    place(1 - glide(clamp((t - HOME[0]) / (HOME[1] - HOME[0]))), swell, again ? base + turned(u, (2 * SPEED * HOME[1]) / uprightTurn(base), uprightTurn(base)) : from + turned(u, start, spin));

    if (t >= OBJECTS && !settled) settle();
    if (t >= LANDED && !landed) land();
    const done = clamp((t - LANDED) / HANDOVER);
    for (const l of letters) {
      const now = at(l, t);
      now.alpha *= 1 - done;
      const age = t - l.thrown;
      // While they are thrown, two fading echoes trail each letter.
      if (age > 0 && age < 300) {
        const heat = 1 - age / 300;
        for (const [late, part] of [[22, 0.3], [44, 0.14]]) {
          const past = at(l, t - late);
          put(l, { ...past, alpha: past.alpha * part * heat });
        }
      }
      put(l, now);
    }
    if (done < 1) frame = requestAnimationFrame(draw);
    else finish();
  };
  draw(performance.now());
}
