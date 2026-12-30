// Turns one view into another by flying every letter on screen from its old place to a matching
// letter's new place. The letters are drawn on one canvas, so hundreds of them stay cheap.
import { flushSync } from "react-dom";
import { broken, clamp, glide, HANDOVER, lettersIn, mix, pen, running } from "./letters.js";
import { pacer } from "./pace.js";

const FLIGHT = 460; // ms each letter travels
const SPREAD = 130; // ms between the first letter to leave and the last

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

const objectsIn = (root) =>
  [...root.querySelectorAll(".object")].map((el) => ({ el, id: el.dataset.object, place: el.getBoundingClientRect() })).filter((o) => o.place.width);

/** The large object of the open story in `root`, if there is one. It stands for the small one of its name. */
function stageIn(root) {
  const story = root.querySelector(".fold.open .story");
  const ground = story?.querySelector(".ground");
  return ground?.offsetWidth ? { id: ground.dataset.object, ground, ...stageOf(story) } : null;
}

/** The phrase whose story is open. */
const pressed = (root) => root.querySelector('.phrase[aria-expanded="true"]');

/** Leaves the colour behind an element for a moment, to fade where it stood. */
function fadeColor(el) {
  const { backgroundColor, clipPath, borderRadius } = getComputedStyle(el);
  return [...el.getClientRects()].map(({ left, top, width, height }) => {
    const copy = document.createElement("div");
    Object.assign(copy.style, { position: "fixed", left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, backgroundColor, clipPath, borderRadius, pointerEvents: "none", opacity: 0 });
    document.body.append(copy);
    const fade = copy.animate({ opacity: [1, 0] }, { duration: 260, easing: "ease-out" });
    fade.onfinish = fade.oncancel = () => copy.remove();
    return fade;
  });
}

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

/** The pictures of an object that changes its size a lot. The small one leads; the sharp one takes over while it is large. */
function resizing(small, large, from, to, growing) {
  const total = FLIGHT + SPREAD;
  const sharp = (time) => (growing ? clamp((time / total) * 3) : 1 - clamp((time / total) * 3 - 2));
  return [
    { picture: small, from, to, alpha: growing ? () => 1 : (time) => clamp(2 - 2 * sharp(time)) }, // there before the other goes, or the page shines through
    { picture: large, from, to, alpha: sharp },
  ];
}

const fadeOut = (time) => 1 - clamp(time / 180);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lands a running flight now. */
export const landNow = () => running.finish?.();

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
 * @param {Animation[]} [flight.others]  other animations that end with this one
 */
function fly({ host, area, letters, pictures, hide, reveal = true, others = [] }) {
  const context = pen();
  const { canvas } = context;
  const home = host === document.body ? { left: -scrollX, top: -scrollY } : host.getBoundingClientRect();
  const pace = pacer(canvas, area.w, area.h);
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
  let time = 0;
  let landed = false;
  const land = () => {
    landed = true;
    if (!reveal) return;
    hide.classList.add("landing"); // the real text returns without its own colour transitions
    hide.classList.remove("morphing");
    requestAnimationFrame(() => requestAnimationFrame(() => hide.classList.remove("landing")));
  };
  running.finish = () => {
    cancelAnimationFrame(frame);
    others.forEach((a) => a.cancel());
    if (!landed) land();
    hide.classList.remove("morphing");
    pace.over();
    running.finish = null;
  };

  const draw = (now) => {
    time += pace.step(now);
    const dpr = pace.sharp;
    const done = clamp((time - FLIGHT - SPREAD) / HANDOVER);
    if (time >= FLIGHT + SPREAD && !landed) land();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    const along = glide(clamp(time / (FLIGHT + SPREAD)));
    context.setTransform(dpr, 0, 0, dpr, -area.x * dpr, -area.y * dpr);
    for (const { picture, from, to, alpha } of pictures) {
      if (broken(picture)) continue;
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
    else running.finish();
  };
  // The first frame is drawn now, so the old text never blinks.
  draw(performance.now());
}

/**
 * Runs `update`, which swaps the view `from` for `to`, and flies the letters between them.
 * @param {HTMLElement} from  @param {HTMLElement} to  @param {() => void} update
 * @param {number} [top]  how far down the new view is scrolled
 */
export function morph(from, to, update, top = 0) {
  running.finish?.();
  document.documentElement.classList.remove("arriving");
  const swap = () => {
    flushSync(update);
    scrollTo(0, top);
  };
  if (still()) return swap();

  const footer = document.querySelector("footer");
  const footerWas = footer.getBoundingClientRect().top;
  const oldLetters = lettersIn(from, true);
  const oldObjects = objectsIn(from);
  const oldPictures = oldObjects.map(pictureOf);
  const oldStage = stageIn(from);
  const others = oldStage ? [oldStage.ground, pressed(from)].filter(Boolean).flatMap(fadeColor) : [];
  swap();
  const newObjects = objectsIn(to);
  const newStage = stageIn(to);
  const pairs = pairLetters(oldLetters, lettersIn(to, true));
  // A large object shrinks into the small one of its name; the one it stood beside gives way. And back again.
  const shrinks = oldStage && newObjects.find((o) => o.id === oldStage.id);
  const grows = newStage && oldPictures.find((p) => p.id === newStage.id);
  const gone = oldPictures.filter((p) => !newObjects.some((o) => o.id === p.id) || p.id === shrinks?.id); // these fade out where they stood
  const pictures = gone.map((p) => ({ picture: p.picture, from: p, to: p, alpha: fadeOut }));
  if (oldStage && !shrinks) pictures.push({ picture: oldStage.picture, from: oldStage, to: oldStage, alpha: fadeOut });
  if (shrinks) {
    const small = pictureOf(shrinks);
    pictures.push(...resizing(small.picture, oldStage.picture, oldStage, small, false));
    others.push(shrinks.el.animate({ opacity: [0, 0] }, { duration: FLIGHT + SPREAD })); // the canvas shows it until then
  }
  if (grows) pictures.push(...resizing(grows.picture, newStage.picture, grows, newStage, true));
  if (newStage) {
    others.push(newStage.ground.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT + SPREAD }));
    if (pressed(to)) others.push(pressed(to).animate([{ backgroundColor: "transparent" }, { backgroundColor: "transparent", offset: 0.6 }, {}], { duration: FLIGHT + SPREAD }));
  }

  const [w, h] = [document.documentElement.clientWidth, innerHeight];
  others.push(...flyObjects(oldObjects, newObjects.filter((o) => o !== shrinks)));
  const footerIs = footer.getBoundingClientRect().top;
  if (footerIs > h) others.push(footer.animate({ transform: [`translateY(${footerWas - footerIs}px)`, `translateY(${h - footerIs}px)`] }, { duration: 260, easing: "ease-in" }));
  else if (footerWas > h) others.push(footer.animate({ opacity: [0, 0, 1] }, { duration: FLIGHT + SPREAD }));

  fly({
    host: document.body,
    area: { x: 0, y: 0, w, h },
    letters: pairs.map((p) => ({ from: p.from, to: p.to, kind: kindOf(p) })),
    pictures,
    hide: to,
    others,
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

/**
 * Changes a text, and lets the letters of the new one fly there out of other texts, which keep theirs.
 * @param {HTMLElement} target  holds the text  @param {HTMLElement[]} sources  the first that has a letter gives it
 * @param {() => void} update
 */
export function flyWords(target, sources, update) {
  running.finish?.();
  const old = still() ? [] : lettersIn(target);
  update();
  if (still()) return;
  const letters = borrow(lettersIn(target), ...sources.map((s) => lettersIn(s))).map(({ letter, twin }) => ({ from: twin, to: letter, kind: twin ? "splits" : "arrives" }));
  const area = { x: 0, y: 0, w: document.documentElement.clientWidth, h: innerHeight };
  fly({ host: document.body, area, letters: [...old.map((l) => ({ from: l, to: null, kind: "leaves" })), ...letters], pictures: [], hide: target });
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
 * @param {boolean} [inPlace]  the new large object grows where the old one stood, instead of out of the phrase
 */
export function morphStory(section, phrase, opening, update, inPlace = false) {
  running.finish?.();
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

  const seed = { x: large.x + large.size * 0.2, y: large.y + large.size * 0.3, size: large.size * 0.6 };
  const [start, end] = inPlace ? [seed, large] : opening ? [small, large] : [large, small];
  const pictures = resizing(small.picture, large.picture, start, end, opening);
  if (inPlace) pictures.shift();
  if (opening && old) pictures.unshift({ picture: oldStage.picture, from: oldStage, to: oldStage, alpha: fadeOut });

  const [box, inner] = [section.getBoundingClientRect(), story.getBoundingClientRect()];
  const PAD = 24; // room for shadows
  const area = { x: box.left - PAD, y: box.top - PAD, w: box.width + 2 * PAD, h: inner.bottom - box.top + 2 * PAD };
  fly({ host: section, area, letters: flights, pictures, hide: story, reveal: opening });
}
