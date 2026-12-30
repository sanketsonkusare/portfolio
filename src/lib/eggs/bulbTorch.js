// The torch: its light on the page, and how the hand moves it. Everything is one picture of the dark
// with a hole in it, drawn once and then only moved, so a frame costs next to nothing.
import { clamp, pen } from "../letters.js";

const FOLLOWS = 24; // how firmly the torch follows; a hand has a little weight
const PICKS_UP = 7; // the same, just after it is picked up
const DRIFTS = 1.3; // and when nobody holds it
const FINEST = 2; // px of the page for each pixel of the dark; it is soft, so nobody sees them
const LARGEST = 1600; // pixels, the side of that picture at most
const EDGE = 2.4; // beam widths from the middle to where it is fully dark

/** How the warm lamp colours the page. On a dark one the colour comes mostly from lighting it up, by GAIN. */
const WARM = { light: [1, 0.97, 0.895], dark: [1, 0.987, 0.955] };
const GAIN = [2.05, 1.97, 1.8];
const LIFT = 0.05; // the air and the dust in the beam, which show on a dark page
/** The very last of the light: enough to see that the page is still there. */
const HINT = { light: 0.026, dark: 0.05 };

const smooth = (t) => t * t * (3 - 2 * t);
/** The light at `r` beam widths from the middle, 0 to 1: a hot spot, an even field, a faint ring, a soft edge. */
export function beam(r) {
  const spot = Math.exp(-((r / 0.42) ** 2));
  const field = 1 - smooth(clamp((r - 0.42) / 0.9));
  const ring = Math.exp(-(((r - 0.8) / 0.09) ** 2));
  const stray = 0.075 * (1 - smooth(clamp(r / EDGE)));
  return clamp(0.3 * spot + 0.6 * field + 0.05 * ring + stray);
}
/** No reflector is perfectly round. */
const uneven = (angle) => 1 + 0.02 * Math.sin(2 * angle + 1) + 0.016 * Math.sin(3 * angle + 0.4) + 0.007 * Math.sin(7 * angle);

/** Paints a square picture pixel by pixel. `paint(r, noise, out)` fills in the colour at `r` beam widths. */
function picture(side, reach, paint) {
  const context = pen();
  context.canvas.width = context.canvas.height = side;
  const data = context.createImageData(side, side);
  const pixel = [0, 0, 0, 0];
  for (let y = 0, i = 0; y < side; y++) {
    for (let x = 0; x < side; x++, i += 4) {
      const [dx, dy] = [((x + 0.5) / side) * 2 - 1, ((y + 0.5) / side) * 2 - 1];
      const r = Math.hypot(dx, dy) * reach;
      paint(r < EDGE ? r / uneven(Math.atan2(dy, dx)) : EDGE, Math.random() - Math.random(), pixel);
      for (let k = 0; k < 4; k++) data.data[i + k] = pixel[k];
    }
  }
  return { context, data };
}

/** The dark, `side` pixels wide, with the beam as a hole `radius` pixels wide in the middle. */
function drawDark(side, radius, theme) {
  const hint = HINT[theme];
  const grain = theme === "dark" ? 2.2 : 0.8; // a little noise, or the soft edge shows steps
  const hole = 2 * Math.ceil(Math.min(side / 2, radius * EDGE));
  const { context, data } = picture(hole, hole / 2 / radius, (r, noise, out) => {
    // Dark ground needs more light to show at all, and some room left for the dust.
    const light = r >= EDGE ? 0 : theme === "dark" ? 0.9 * beam(r) ** 0.75 : beam(r);
    // Laid over white it leaves exactly the colour of the lamp: a clear hole, with the missing blue put in as warmth.
    const left = WARM[theme].map((c) => hint + (1 - hint) * light * c);
    const cover = 1 - left[2];
    const dust = theme === "dark" ? LIFT * light : 0;
    for (let k = 0; k < 3; k++) out[k] = ((left[k] - left[2] + dust * WARM.light[k]) * 255 + (light && Math.random() - 0.5)) / cover;
    out[3] = cover * 255 + noise * grain * 4 * light * (1 - light);
  });
  const dark = pen();
  dark.canvas.width = dark.canvas.height = side;
  dark.fillStyle = `rgba(0, 0, 0, ${1 - hint})`;
  dark.fillRect(0, 0, side, side);
  const at = (side - hole) / 2;
  dark.putImageData(data, at, at);
  context.canvas.width = 0;
  return dark.canvas;
}

/** On a dark page the lamp has to light things up. Blended with "color-dodge" this multiplies them, as light does. */
function drawLight(side) {
  const color = GAIN.map((gain) => 255 * (1 - 1 / (2 * gain - 1))); // half as opaque needs twice the light
  const { context, data } = picture(side, 1.3, (r, noise, out) => {
    for (let k = 0; k < 3; k++) out[k] = color[k];
    out[3] = 127.5 * beam(r) * (1 - smooth(clamp((r - 0.9) / 0.4))) + noise * 3;
  });
  context.putImageData(data, 0, 0);
  return context.canvas;
}

/**
 * Puts the dark and the torch on the page.
 * @param {"dark" | "light"} theme  @param {{ x: number, y: number }} from  where the torch points at first
 */
export function makeTorch(theme, from) {
  const layers = [];
  let [w, h, half, radius] = [0, 0, 0, 0];
  const at = { x: from.x, y: from.y, vx: 0, vy: 0 };
  let dark = null; // draws the dark for a theme
  let to = { x: from.x, y: from.y };
  let firm = PICKS_UP;
  let firmest = FOLLOWS;
  let adrift = 0; // seconds it has been drifting, 0 when somebody holds it
  let frame = 0;
  let last = 0;

  const add = (canvas, size, kind) => {
    canvas.className = `torch ${kind}`;
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px 0 0 ${-size / 2}px` });
    document.body.append(canvas);
    layers.push(canvas);
  };
  const build = () => {
    [w, h] = [innerWidth, innerHeight];
    if (Math.hypot(w, h) < half) return;
    for (const l of layers.splice(0)) l.remove();
    // It reaches past every corner wherever the torch points, also after the phone is turned.
    half = Math.hypot(w, h) * 1.06 + 40;
    radius = Math.min(250, Math.max(150, Math.min(w, h) * 0.3));
    const fine = Math.max(FINEST, (half * 2) / LARGEST);
    if (theme === "dark") add(drawLight(Math.ceil(radius * 2.6)), radius * 2.6, "light");
    dark = (theme) => add(drawDark(Math.ceil((half * 2) / fine), radius / fine, theme), half * 2, "cover");
    dark(theme);
  };
  /** The hand is below the screen, so far away the round beam lands a little longer and turned. */
  const pose = () => {
    const [dx, dy] = [at.x - w / 2, h * 1.3 - at.y];
    const long = 1 + 0.13 * clamp(Math.hypot(dx, dy) / (h * 1.4)) ** 2;
    return `translate3d(${at.x}px, ${at.y}px, 0) rotate(${Math.atan2(dx, dy)}rad) scale(1, ${long})`;
  };
  const place = () => {
    const transform = pose();
    for (const l of layers) l.style.transform = transform;
  };

  const tick = (now) => {
    const dt = Math.min(last ? now - last : 16, 34) / 1000;
    last = now;
    if (adrift) {
      adrift += dt;
      // A slow round over the whole window, never twice the same.
      to = { x: w * (0.5 + 0.38 * Math.sin(adrift * 0.31 + 0.6)), y: h * (0.46 + 0.4 * Math.sin(adrift * 0.223 - 0.5)) };
    }
    firm += (firmest - firm) * (1 - Math.exp(-6 * dt));
    for (const axis of ["x", "y"]) {
      // Critically damped, and solved exactly, so it is steady at any pace of the screen.
      const [away, pull] = [at[axis] - to[axis], Math.exp(-firm * dt)];
      const push = at[`v${axis}`] + firm * away;
      at[axis] = to[axis] + (away + push * dt) * pull;
      at[`v${axis}`] = (at[`v${axis}`] - firm * push * dt) * pull;
    }
    const rests = !adrift && Math.hypot(at.x - to.x, at.y - to.y) < 0.1 && Math.hypot(at.vx, at.vy) < 2;
    if (rests) Object.assign(at, to, { vx: 0, vy: 0 });
    place();
    frame = rests ? 0 : requestAnimationFrame(tick);
    if (rests) last = 0;
  };
  const wake = () => (frame ||= requestAnimationFrame(tick));

  build();
  place();
  return {
    /** Points it somewhere. `fresh` when a hand just took it: it comes along gently at first. */
    point(x, y, fresh = false) {
      if (fresh || adrift) firm = Math.min(firm, PICKS_UP);
      adrift = 0;
      firmest = FOLLOWS;
      to = { x, y };
      wake();
    },
    drift() {
      adrift ||= 0.001;
      firmest = DRIFTS;
      firm = Math.min(firm, DRIFTS);
      wake();
    },
    resize() {
      build();
      to = { x: Math.min(to.x, w), y: Math.min(to.y, h) };
      place();
      wake();
    },
    /** The light grows out of (x, y) until it is everywhere, on a page in this `theme`. Start it while all is black. */
    spread(x, y, ms, theme) {
      cancelAnimationFrame(frame);
      for (const l of layers.splice(0)) l.remove();
      dark(theme);
      const [cover] = layers;
      const farthest = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
      const scale = (farthest / radius) * 1.7;
      const move = `translate3d(${x}px, ${y}px, 0)`;
      cover.style.opacity = 0;
      cover.animate({ transform: [`${move} scale(1)`, `${move} scale(${scale})`] }, { duration: ms, easing: "cubic-bezier(0.5, 0, 0.6, 1)", fill: "forwards" });
      cover.animate({ opacity: [1, 1, 0], offset: [0, 0.5, 1] }, { duration: ms, easing: "linear" });
    },
    remove() {
      cancelAnimationFrame(frame);
      for (const l of layers.splice(0)) l.remove();
    },
  };
}
