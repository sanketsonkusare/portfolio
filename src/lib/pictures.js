// The pictures of the 3D objects. The front views of all of them share one small file, which comes
// first. The heavy sheets with every angle follow quietly, one at a time, once the page is up.
const FRONTS = ["devrev", "voice", "pose", "aroven", "auto", "lift", "flute", "mail", "cv", "cells"]; // left to right in fronts.webp

const pictures = new Map();

/** One picture. It waits until something calls `load`; `waiting` holds what to run when it is there. */
function slot(name) {
  if (!pictures.has(name)) {
    const entry = { image: null, ready: false, waiting: new Set(), done: null };
    entry.load = () => {
      entry.done ??= (async () => {
        entry.image = new Image();
        entry.image.src = `/objects/${name}.webp`;
        try {
          await entry.image.decode();
        } catch {
          return; // it stays a front view
        }
        entry.ready = true;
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
export const large = (id) => slot(id).load();
export const sheet = (id) => slot(`${id}-s`);
/** Pictures only the hidden things need. */
export const extra = (name) => slot(name).load();
export const largeSheet = (id) => slot(`${id}-turn`);

/** Draws an object's front view from the shared file onto a w x w canvas. */
export function drawFront(context, id, w) {
  const { image, ready } = fronts();
  const at = FRONTS.indexOf(id);
  if (!ready || at < 0) return;
  const cell = image.naturalHeight;
  context.drawImage(image, at * cell, 0, cell, cell, 0, 0, w, w);
}

const idle = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 500 }) : setTimeout(go, 60)));

/** Loads the angles of every small object, then the large fronts, one by one. Visitors who save data get them on demand. */
export async function loadQuietly() {
  if (navigator.connection?.saveData) return;
  for (const id of FRONTS) {
    await sheet(id).load().done;
    await idle();
  }
  for (const id of FRONTS.filter((f) => f !== "cv" && f !== "cells")) {
    await large(id).done;
    await idle();
  }
}
