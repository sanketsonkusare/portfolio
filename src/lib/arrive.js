// The entrance. On a first visit to the front page the opening plays (lib/intro.js). Otherwise the
// words are there at once, and the 3D objects wait until all of them can be shown, then settle in
// together in one sweep. index.html chooses, with the class "intro" or "waiting", before the first paint.
import { playIntro } from "./intro.js";
import { foundSoFar } from "./eggs/nest.js";
import { feelBeat } from "./pace.js";
import { extra, fronts, loadQuietly } from "./pictures.js";
import { rehearse } from "./pieces.js";

const PATIENCE = 2500; // ms. After this the objects come in, ready or not.
const TOO_LATE = 4000; // ms since the visit began. Past this the visitor gets the page, not a show.
const SWEEP = 1100; // ms the objects take, see `.arriving` in index.css
const ENTRY = 300; // ms the logo takes to come in, see `.intro .logo` in index.css

const pause = (ms) => new Promise((go) => setTimeout(go, ms));

/** Gets the page ready to be lifted off, in small pieces between other work. */
const warmUp = () => {
  feelBeat();
  rehearse();
};

/** What can wait until everything else is done: the heavy pictures, and the hidden things. */
const afterwards = () =>
  setTimeout(() => {
    warmUp();
    loadQuietly();
    import("./eggs/index.js").then((m) => m.hideEggs(), () => {});
  }, SWEEP);

export async function arrive() {
  const root = document.documentElement;
  const portrait = document.querySelector('.view:not([hidden]) [data-object="me"] img');
  const ready = Promise.race([Promise.all([fronts().done, foundSoFar().length && extra("eggs").done, document.fonts.ready, portrait?.decode().catch(() => {})]), pause(PATIENCE)]);

  if (root.classList.contains("intro")) {
    document.fonts.ready.then(warmUp);
    const shown = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? performance.now();
    await Promise.all([ready, pause(Math.max(0, shown + ENTRY - performance.now()))]);
    if (root.classList.contains("intro") && performance.now() < TOO_LATE) {
      playIntro({ onDone: afterwards });
      return;
    }
    root.classList.replace("intro", "waiting");
  }
  await ready;
  if (root.classList.replace("waiting", "arriving")) setTimeout(() => root.classList.remove("arriving"), SWEEP);
  afterwards();
}
