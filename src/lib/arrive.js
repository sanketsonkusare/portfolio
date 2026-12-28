// The entrance. The words are there at once; the objects wait until all of them can be shown,
// then settle in together in one sweep. index.html sets the class "waiting" before the first paint.
import { fronts, loadQuietly } from "./pictures.js";

const PATIENCE = 2500; // ms. After this the objects come in, ready or not.
const SWEEP = 1100; // ms the whole entrance takes, see `.arriving` in index.css

export async function arrive() {
  const root = document.documentElement;
  const portrait = document.querySelector('.view:not([hidden]) [data-object="me"] img');
  await Promise.race([
    Promise.all([fronts().done, document.fonts.ready, portrait?.decode().catch(() => {})]),
    new Promise((go) => setTimeout(go, PATIENCE)),
  ]);
  if (root.classList.replace("waiting", "arriving")) setTimeout(() => root.classList.remove("arriving"), SWEEP);
  setTimeout(loadQuietly, SWEEP);
}
