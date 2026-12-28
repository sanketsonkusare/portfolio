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

/**
 * Every visible letter in `root`, with where its baseline starts and how it looks.
 * With `onScreen`, letters outside the window are left out.
 */
function lettersIn(root, onScreen = false) {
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
    if (!area.width || (onScreen && (area.bottom < 0 || area.top > innerHeight))) continue;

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
      if (r?.width && (!onScreen || (r.bottom > 0 && r.top < innerHeight))) letters.push({ char, x: r.left, y: r.top + style.ascent, style });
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

/** Where an object's square picture is, by its slot in the text. */
function pictureOf({ el, id, place }) {
  const picture = el.firstElementChild;
  const scale = place.width / el.offsetWidth;
  return { id, picture, x: place.left + picture.offsetLeft * scale, y: place.top + picture.offsetTop * scale, size: picture.offsetWidth * scale };
}

const fadeOut = (time) => 1 - clamp(time / 180);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let finish = null; // ends the running change at once

/** Lands a running flight now. */
export const landNow = () => finish?.();

/** What each pair does on its way. */
const kindOf = ({ from, to, extra, growing }) => (!from ? "arrives" : !to ? "leaves" : !extra ? "moves" : growing ? "splits" : "merges");

/**
 * Draws a flight on a canvas laid over `host`.
 * @param {object} flight
 * @param {HTMLElement} flight.host  the canvas is its child, so it moves with it
 * @param {{ x: number, y: number, w: number, h: number }} flight.area  the canvas, in window coordinates
 * @param {{ from, to, kind: string }[]} flight.letters
 * @param {{ picture, from, to, alpha: (time: number) => number }[]} flight.pictures  squares to draw under the letters
 * @param {HTMLElement} flight.hide  its own text stays unseen until the letters have landed
 * @param {boolean} [flight.reveal]  whether that text then appears
 * @param {Animation[]} [flight.running]  other animations that end with this one
 */
function fly({ host, area, letters, pictures, hide, reveal = true, running = [] }) {
  const context = pen();
  const { canvas } = context;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const home = host === document.body ? { left: -scrollX, top: -scrollY } : host.getBoundingClientRect();
  canvas.width = area.w * dpr;
  canvas.height = area.h * dpr;
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${area.w}px`, height: `${area.h}px`, left: `${area.x - home.left}px`, top: `${area.y - home.top}px` });
  host.append(canvas);
  hide.classList.add("morphing");

  // Letters leave from top to bottom. Same-looking letters are drawn together, to change fonts rarely.
  const flights = letters.map(({ from, to, kind }) => {
    const [a, b] = [from ?? to, to ?? from];
    const { weight, size, family } = b.style;
    const { char } = kind === "merges" ? a : b; // a returning letter keeps its own shape, capital or not
    return { a, b, char, kind, size, font: `${weight} ${size}px ${family}`, delay: clamp((a.y - area.y) / area.h) * SPREAD };
  });
  flights.sort((p, q) => p.font.localeCompare(q.font));

  let frame = 0;
  let begin = 0;
  let landed = false;
  const land = () => {
    landed = true;
    if (!reveal) return;
    hide.classList.add("landing"); // the real text returns without its own colour transitions
    hide.classList.remove("morphing");
    requestAnimationFrame(() => requestAnimationFrame(() => hide.classList.remove("landing")));
  };
  finish = () => {
    cancelAnimationFrame(frame);
    running.forEach((a) => a.cancel());
    if (!landed) land();
    hide.classList.remove("morphing");
    canvas.remove();
    finish = null;
  };

  const draw = (now) => {
    begin ||= now;
    const time = now - begin;
    const done = clamp((time - FLIGHT - SPREAD) / HANDOVER);
    if (time >= FLIGHT + SPREAD && !landed) land();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    const along = glide(clamp(time / (FLIGHT + SPREAD)));
    context.setTransform(dpr, 0, 0, dpr, -area.x * dpr, -area.y * dpr);
    for (const { picture, from, to, alpha } of pictures) {
      context.globalAlpha = alpha(time) * (1 - done);
      const size = mix(from.size, to.size, along);
      if (context.globalAlpha > 0.01) context.drawImage(picture, mix(from.x, to.x, along), mix(from.y, to.y, along), size, size);
    }

    let font = "";
    for (const { a, b, char, kind, size, font: next, delay } of flights) {
      const raw = clamp((time - delay) / FLIGHT);
      const t = glide(raw);
      let alpha = 1 - done;
      if (kind === "splits") alpha *= clamp(raw * 4);
      else if (kind === "merges") alpha *= 1 - clamp(raw * 1.6 - 0.6);
      else if (kind === "arrives") alpha *= clamp(raw * 2 - 1);
      else if (kind === "leaves") alpha *= 1 - clamp(raw * 3);
      if (alpha <= 0.01) continue;
      if (next !== font) context.font = font = next;
      const scale = (mix(a.style.size, b.style.size, t) / size) * dpr;
      const [ca, cb] = [a.style.color, b.style.color];
      context.globalAlpha = alpha;
      context.fillStyle = `rgb(${mix(ca[0], cb[0], t) | 0},${mix(ca[1], cb[1], t) | 0},${mix(ca[2], cb[2], t) | 0})`;
      context.setTransform(scale, 0, 0, scale, (mix(a.x, b.x, t) - area.x) * dpr, (mix(a.y, b.y, t) - area.y) * dpr);
      context.fillText(char, 0, 0);
    }
    if (done < 1) frame = requestAnimationFrame(draw);
    else finish();
  };
  // The first frame is drawn now, so the old text never blinks.
  draw(performance.now());
}

/**
 * Runs `update`, which swaps the view `from` for `to`, and flies the letters between them.
 * @param {HTMLElement} from  @param {HTMLElement} to  @param {() => void} update
 */
export function morph(from, to, update) {
  finish?.();
  document.documentElement.classList.remove("arriving");
  const swap = () => {
    flushSync(update);
    scrollTo(0, 0);
  };
  if (still()) return swap();

  const footer = document.querySelector("footer");
  const footerWas = footer.getBoundingClientRect().top;
  const oldLetters = lettersIn(from, true);
  const oldObjects = objectsIn(from);
  const oldPictures = oldObjects.map(pictureOf);
  swap();
  const newObjects = objectsIn(to);
  const pairs = pairLetters(oldLetters, lettersIn(to, true));
  const gone = oldPictures.filter((p) => !newObjects.some((o) => o.id === p.id)); // these fade out where they stood

  const [w, h] = [document.documentElement.clientWidth, innerHeight];
  const running = flyObjects(oldObjects, newObjects);
  const footerIs = footer.getBoundingClientRect().top;
  if (footerIs > h) running.push(footer.animate({ transform: [`translateY(${footerWas - footerIs}px)`, `translateY(${h - footerIs}px)`] }, { duration: 260, easing: "ease-in" }));
  else if (footerWas > h) running.push(footer.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT + SPREAD }));

  fly({
    host: document.body,
    area: { x: 0, y: 0, w, h },
    letters: pairs.map((p) => ({ from: p.from, to: p.to, kind: kindOf(p) })),
    pictures: gone.map((p) => ({ picture: p.picture, from: p, to: p, alpha: fadeOut })),
    hide: to,
    running,
  });
}

/**
 * Finds each letter a twin to fly from: in the first of `sources` that has one, in turn, so
 * copies spread over all the twins there.
 * @template {{ char: string }} T
 * @param {T[]} letters  @param {...T[]} sources
 * @returns {{ letter: T, twin: T | null }[]}
 */
export function borrow(letters, ...sources) {
  const used = new Map();
  return letters.map((letter) => {
    const char = letter.char.toLowerCase();
    for (const source of sources) {
      const twins = source.filter((s) => s.char.toLowerCase() === char);
      if (!twins.length) continue;
      const turn = used.get(char) ?? 0;
      used.set(char, turn + 1);
      return { letter, twin: twins[turn % twins.length] };
    }
    return { letter, twin: null };
  });
}

function stageOf(story) {
  const picture = story.querySelector(".ground > *");
  const { left: x, top: y, width: size } = picture.getBoundingClientRect();
  return { picture, x, y, size };
}

/**
 * Runs `update`, which opens, swaps or closes the story in a paragraph. The story's letters fly out of
 * the pressed phrase and the lines around it, and back into them; the phrase's object grows into the large one.
 * @param {HTMLElement} section  the paragraph
 * @param {HTMLElement | null} phrase  the phrase whose story opens, or closes
 * @param {boolean} opening  @param {() => void} update
 */
export function morphStory(section, phrase, opening, update) {
  finish?.();
  document.documentElement.classList.remove("arriving");
  const old = section.querySelector(".fold.open .story");
  if (still() || (!opening && !old)) return flushSync(update);

  const oldLetters = old && lettersIn(old);
  const oldStage = old && stageOf(old);
  flushSync(update);
  const story = opening ? section.querySelector(".story") : old;
  const lines = section.querySelector("p");
  const [object] = objectsIn(phrase);
  const small = pictureOf(object);
  const large = opening ? stageOf(story) : oldStage;
  const letters = opening ? lettersIn(story) : oldLetters;

  let flights;
  if (opening && old) flights = pairLetters(oldLetters, letters).map((p) => ({ from: p.from, to: p.to, kind: kindOf(p) }));
  else {
    flights = borrow(letters, lettersIn(phrase), lettersIn(lines)).map(({ letter, twin }) =>
      opening ? { from: twin, to: letter, kind: twin ? "splits" : "arrives" } : { from: letter, to: twin, kind: twin ? "merges" : "leaves" },
    );
  }

  const total = FLIGHT + SPREAD;
  const [start, end] = opening ? [small, large] : [large, small];
  // The small picture is always loaded, so it leads; the sharp one takes over as it grows.
  const sharp = (time) => (opening ? clamp((time / total) * 3) : 1 - clamp((time / total) * 3 - 2));
  const pictures = [
    { picture: small.picture, from: start, to: end, alpha: opening ? () => 1 : (time) => 1 - sharp(time) },
    { picture: large.picture, from: start, to: end, alpha: sharp },
  ];
  if (opening && old) pictures.unshift({ picture: oldStage.picture, from: oldStage, to: oldStage, alpha: fadeOut });

  const [box, inner] = [section.getBoundingClientRect(), story.getBoundingClientRect()];
  const PAD = 24; // room for shadows
  const area = { x: box.left - PAD, y: box.top - PAD, w: box.width + 2 * PAD, h: inner.bottom - box.top + 2 * PAD };
  fly({ host: section, area, letters: flights, pictures, hide: story, reveal: opening });
}
