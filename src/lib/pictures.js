// The pictures of the 3D objects. The front views of all of them share one small file, which comes
// first. The heavy sheets with every angle follow quietly, one at a time, once the page is up.
const FRONTS = ["devrev", "voice", "pose", "aroven", "auto", "lift", "flute", "mail", "cv", "cells"]; // left to right in fronts.webp

const pictures = new Map();

const TURNS = globalThis.navigator?.deviceMemory <= 4 ? 1 : 3; // how many large sheets stay unpacked, 36 MB each
const turns = []; // those that are, the last used one last

/**
 * A picture, unpacked beside the page's own work. An <img> would be unpacked, once more, in the middle of the
 * first frame that draws it, and a large sheet takes a quarter of a second even on a good computer.
 */
async function unpack(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(url);
  return createImageBitmap(await answer.blob());
}
async function asImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** One picture. It waits until something calls `load`; `waiting` holds what to run when it is there. */
function slot(name, get = asImage) {
  if (!pictures.has(name)) {
    const entry = { image: null, ready: false, waiting: new Set(), done: null };
    entry.load = () => {
      entry.done ??= (async () => {
        const url = `/objects/${name}.webp`;
        try {
          entry.image = await get(url).catch(() => asImage(url));
        } catch {
          return; // it stays a front view
        }
        entry.ready = true;
        tidy();
        entry.waiting.forEach((f) => f());
        entry.waiting.clear();
      })();
      return entry;
    };
    pictures.set(name, entry);
  }
  return pictures.get(name);
}

export const fronts = () => slot("fronts").load();
export const large = (id) => slot(id, unpack).load();
export const sheet = (id) => slot(`${id}-s`, unpack);
/** Pictures only the hidden things need. */
export const extra = (name) => slot(name).load();
/** The large sheet of a story. */
export function largeSheet(id) {
  const entry = slot(`${id}-turn`, unpack);
  if (turns.includes(entry)) turns.splice(turns.indexOf(entry), 1);
  turns.push(entry);
  return entry;
}
/** Lets go of the large sheets that were not used for longest. They come back when their story opens again. */
function tidy() {
  for (const old of turns.filter((t) => t.ready).slice(0, -TURNS)) {
    old.image.close?.();
    Object.assign(old, { image: null, ready: false, done: null });
  }
}

/** Draws an object's front view from the shared file onto a w x w canvas. */
export function drawFront(context, id, w) {
  const { image, ready } = fronts();
  const at = FRONTS.indexOf(id);
  if (!ready || at < 0) return;
  const cell = image.naturalHeight;
  context.drawImage(image, at * cell, 0, cell, cell, 0, 0, w, w);
}

const idle = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 500 }) : setTimeout(go, 60)));

const SLOW = 2000; // ms for one small sheet of some 100 KB
let slow = false;
/** Whether to leave out what nobody asked for: the visitor saves data, or the line is slow. Only some browsers tell, so it is also measured. */
export const sparing = () => slow || Boolean(navigator.connection?.saveData) || /2g/.test(navigator.connection?.effectiveType);

/** Loads the angles of every small object, then the large fronts, one by one. On a slow line the large ones come on demand. */
export async function loadQuietly() {
  for (const id of FRONTS) {
    if (sparing()) return;
    const start = performance.now();
    await sheet(id).load().done;
    slow = performance.now() - start > SLOW;
    await idle();
  }
  for (const id of FRONTS.filter((f) => f !== "cv" && f !== "cells")) {
    await large(id).done;
    await idle();
  }
}
