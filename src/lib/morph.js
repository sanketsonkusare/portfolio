// Turns one view into another by flying every letter on screen from its old place to a matching
// letter's new place. The letters are drawn on one canvas, so hundreds of them stay cheap.
import { flushSync } from "react-dom";

const FLIGHT = 460; // ms each letter travels
const SPREAD = 130; // ms between the first letter to leave and the last
const HANDOVER = 90; // ms the canvas takes to give way to the real text

const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const glide = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2); // slow, fast, slow; never overshoots

/**
 * Pairs old letters with new ones of the same kind, in reading order. When one side has more of a
 * letter, the extras (`extra`) split off from, or merge into, a letter that has a partner.
 * @template {{ char: string }} T
 * @param {T[]} from  @param {T[]} to
 * @returns {{ from: T | null, to: T | null, extra: boolean, growing: boolean }[]}
 */
export function pairLetters(from, to) {
  const groups = new Map();
  const add = (letter, side) => {
    if (!groups.has(letter.char)) groups.set(letter.char, { from: [], to: [] });
    groups.get(letter.char)[side].push(letter);
  };
  from.forEach((l) => add(l, "from"));
  to.forEach((l) => add(l, "to"));

  const pairs = [];
  for (const { from: a, to: b } of groups.values()) {
    const count = Math.max(a.length, b.length);
    const seen = new Set();
    for (let i = 0; i < count; i++) {
      const x = a[Math.floor((i * a.length) / count)] ?? null;
      const y = b[Math.floor((i * b.length) / count)] ?? null;
      const shared = a.length < b.length ? x : y; // the side whose letters are used more than once
      pairs.push({ from: x, to: y, extra: a.length !== b.length && seen.has(shared), growing: a.length < b.length });
      seen.add(shared);
    }
  }
  return pairs;
}

const pen = () => document.createElement("canvas").getContext("2d");

/** Every visible letter in `root` that is on screen, with where its baseline starts and how it looks. */
function lettersIn(root) {
  const letters = [];
  const styles = new Map();
  const context = pen();
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!node.data.trim() || parent.closest("svg, [role=status], dt")) continue;
    range.selectNodeContents(node);
    const area = range.getBoundingClientRect();
    if (!area.width || area.bottom < 0 || area.top > innerHeight) continue;

    if (!styles.has(parent)) {
      const css = getComputedStyle(parent);
      const size = parseFloat(css.fontSize);
      context.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
      styles.set(parent, {
        size,
        weight: css.fontWeight,
        family: css.fontFamily,
        color: css.color.match(/[\d.]+/g).slice(0, 3).map(Number),
        ascent: context.measureText("x").fontBoundingBoxAscent,
      });
    }
    const style = styles.get(parent);
    for (let i = 0; i < node.data.length; i++) {
      const char = node.data[i];
      if (/\s/.test(char)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      // Beside a hyphenated break there is a second box, for the hyphen: after the letter on the
      // same line, or before it on the line above.
      const boxes = [...range.getClientRects()];
      const r = boxes.find((box) => box.top === boxes.at(-1).top);
      if (r?.width && r.bottom > 0 && r.top < innerHeight) letters.push({ char, x: r.left, y: r.top + style.ascent, style });
    }
  }
  return letters;
}

const objectsIn = (root) =>
  [...root.querySelectorAll(".object")].map((el) => ({ el, id: el.dataset.object, place: el.getBoundingClientRect() })).filter((o) => o.place.width);

const easing = "cubic-bezier(0.76, 0, 0.24, 1)";

/** Moves each new object from where its twin was. Objects without a twin fade in. Returns the animations. */
function flyObjects(before, after) {
  return after.map(({ el, id, place }) => {
    const twin = before.find((o) => o.id === id)?.place;
    const steps = twin
      ? { transform: [`translate(${twin.left - place.left}px, ${twin.bottom - place.bottom}px) scale(${twin.width / place.width})`, "none"] }
      : { opacity: [0, 0, 1] };
    return el.animate({ ...steps, transformOrigin: ["0 100%", "0 100%"] }, { duration: FLIGHT + SPREAD, easing, fill: "backwards" });
  });
}

/** How to draw an object's picture where it stands now. Measured before its view is hidden. */
function ghostOf({ el, id, place }) {
  const picture = el.firstElementChild;
  const scale = place.width / el.offsetWidth;
  return { id, picture, x: place.left + picture.offsetLeft * scale, y: place.top + picture.offsetTop * scale, size: picture.offsetWidth * scale };
}

let finish = null; // ends the running change at once

/**
 * Runs `update`, which swaps `from` for `to`, and animates the letters between them.
 * @param {HTMLElement} from  @param {HTMLElement} to  @param {() => void} update
 */
export function morph(from, to, update) {
  finish?.();
  const swap = () => {
    flushSync(update);
    scrollTo(0, 0);
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();

  const footer = document.querySelector("footer");
  const footerWas = footer.getBoundingClientRect().top;
  const oldLetters = lettersIn(from);
  const oldObjects = objectsIn(from);
  const pictures = oldObjects.map(ghostOf);
  swap();
  const newObjects = objectsIn(to);
  const pairs = pairLetters(oldLetters, lettersIn(to));
  const ghosts = pictures.filter((g) => !newObjects.some((o) => o.id === g.id)); // these fade out where they stood

  // The canvas lies on the page, not the screen, so it scrolls along with the text.
  const context = pen();
  const { canvas } = context;
  const [w, h, dpr] = [document.documentElement.clientWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)];
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
  document.body.append(canvas);
  to.classList.add("morphing");

  const running = flyObjects(oldObjects, newObjects);
  const footerIs = footer.getBoundingClientRect().top;
  if (footerIs > h) running.push(footer.animate({ transform: [`translateY(${footerWas - footerIs}px)`, `translateY(${h - footerIs}px)`] }, { duration: 260, easing: "ease-in" }));
  else if (footerWas > h) running.push(footer.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT + SPREAD }));

  // Letters leave from top to bottom. Same-looking letters are drawn together, to change fonts rarely.
  const flights = pairs.map(({ from: a, to: b, extra, growing }) => {
    const [start, end] = [a ?? b, b ?? a];
    const look = end.style;
    const kind = !a ? "arrives" : !b ? "leaves" : !extra ? "moves" : growing ? "splits" : "merges";
    return { a: start, b: end, kind, look, delay: clamp(start.y / h) * SPREAD };
  });
  flights.sort((p, q) => (p.look.weight + p.look.size + p.look.family).localeCompare(q.look.weight + q.look.size + q.look.family));

  let frame = 0;
  let begin = 0;
  let landed = false;
  const land = () => {
    landed = true;
    to.classList.add("landing"); // the real text returns without its own colour transitions
    to.classList.remove("morphing");
    requestAnimationFrame(() => requestAnimationFrame(() => to.classList.remove("landing")));
  };
  finish = () => {
    cancelAnimationFrame(frame);
    running.forEach((a) => a.cancel());
    if (!landed) land();
    canvas.remove();
    finish = null;
  };

  const draw = (now) => {
    begin ||= now;
    const time = now - begin;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    const fading = 1 - clamp(time / 180);
    for (const g of fading ? ghosts : []) {
      context.globalAlpha = fading;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.drawImage(g.picture, g.x, g.y, g.size, g.size);
    }

    const done = clamp((time - FLIGHT - SPREAD) / HANDOVER);
    if (time >= FLIGHT + SPREAD && !landed) land();
    let font = "";
    for (const { a, b, kind, look, delay } of flights) {
      const raw = clamp((time - delay) / FLIGHT);
      const t = glide(raw);
      let alpha = 1 - done;
      if (kind === "splits") alpha *= clamp(raw * 4);
      else if (kind === "merges") alpha *= 1 - clamp(raw * 1.6 - 0.6);
      else if (kind === "arrives") alpha *= clamp(raw * 2 - 1);
      else if (kind === "leaves") alpha *= 1 - clamp(raw * 3);
      if (alpha <= 0.01) continue;
      const next = `${look.weight} ${look.size}px ${look.family}`;
      if (next !== font) context.font = font = next;
      const scale = (mix(a.style.size, b.style.size, t) / look.size) * dpr;
      const [ca, cb] = [a.style.color, b.style.color];
      context.globalAlpha = alpha;
      context.fillStyle = `rgb(${mix(ca[0], cb[0], t) | 0},${mix(ca[1], cb[1], t) | 0},${mix(ca[2], cb[2], t) | 0})`;
      context.setTransform(scale, 0, 0, scale, mix(a.x, b.x, t) * dpr, mix(a.y, b.y, t) * dpr);
      context.fillText(b.char, 0, 0);
    }
    if (done < 1) frame = requestAnimationFrame(draw);
    else finish();
  };
  // The first frame is drawn now, so the old text never blinks.
  draw(performance.now());
}
