// Which day plays which note, which days a quick finger crosses, and which of those are worth hearing.
const LOWEST = 246.94; // B, a fourth below the note the flute starts on; phones can still play it
// Bhupali on E, five notes to the octave, from that B up to the E two and a half octaves higher.
const SCALE = [0, 2, 5, 7, 9]; // B C# E F# G#, in semitones
export const STEPS = 13;
export const REST = -1; // an empty day

export const pitch = (step) => LOWEST * 2 ** (Math.floor(step / 5) + SCALE[step % 5] / 12);

/**
 * Tunes the scale to one year. Few days are very busy, so a day is placed by how many days were quieter, not
 * by its count: that way the whole scale gets used.
 * @param {{ count: number }[]} days  @returns {(count: number) => number} the step a day plays, or REST
 */
export function tune(days) {
  const counts = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const quieter = new Map();
  counts.forEach((count, i) => quieter.has(count) || quieter.set(count, i));
  const most = quieter.get(counts.at(-1));
  return (count) => {
    if (!count) return REST;
    return most ? Math.round(((quieter.get(count) ?? 0) / most) * (STEPS - 1)) : Math.floor(STEPS / 2);
  };
}

/**
 * Every square of a grid that a straight line passes, in order, without the one it starts in.
 * @param {{ x: number, y: number }} a  @param {{ x: number, y: number }} b  in squares, not pixels
 * @returns {{ col: number, row: number }[]}
 */
export function crossed(a, b) {
  // The line enters a new square wherever it meets a grid line. Between two such places it is inside one.
  const cuts = [0, 1];
  for (const axis of ["x", "y"]) {
    const [low, high] = [Math.min(a[axis], b[axis]), Math.max(a[axis], b[axis])];
    for (let line = Math.ceil(low); line <= high; line++) if (high > low) cuts.push((line - a[axis]) / (b[axis] - a[axis]));
  }
  cuts.sort((p, q) => p - q);
  const squares = [];
  let last = { col: Math.floor(a.x), row: Math.floor(a.y) };
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i - 1] < 1e-9) continue;
    const t = (cuts[i] + cuts[i - 1]) / 2;
    const square = { col: Math.floor(a.x + (b.x - a.x) * t), row: Math.floor(a.y + (b.y - a.y) * t) };
    if (square.col !== last.col || square.row !== last.row) squares.push(square);
    last = square;
  }
  return squares;
}

/**
 * Leaves out notes when there are more than can be heard apart. Each stretch of the way keeps its highest
 * note, so the line of the melody stays, and prefers one that differs from the note before.
 * @template {{ step: number }} T
 * @param {T[]} notes  @param {number} most  @returns {T[]}
 */
export function thin(notes, most) {
  if (notes.length <= most) return notes;
  const kept = [];
  for (let i = 0; i < most; i++) {
    const stretch = notes.slice(Math.floor((i * notes.length) / most), Math.floor(((i + 1) * notes.length) / most));
    const worth = (n) => (n.step === kept.at(-1)?.step ? REST + 0.5 : n.step);
    kept.push(stretch.reduce((best, n) => (worth(n) > worth(best) ? n : best)));
  }
  return kept;
}

/** The notes of one week when the whole year is played: its busiest day, and its quietest one to answer. */
export function weekNotes(notes) {
  const busy = notes.filter((n) => n.step !== REST);
  if (!busy.length) return notes.slice(0, 1);
  const high = busy.reduce((a, b) => (b.step > a.step ? b : a));
  const low = busy.reduce((a, b) => (b.step < a.step ? b : a));
  return high.step - low.step > 1 ? [high, low] : [high];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const month = (date) => `${MONTHS[date.slice(5, 7) - 1]} ${date.slice(0, 4)}`;
/** A day as the site writes dates: "14 mar, 7 contributions". */
export const dayLine = ({ date, count }) =>
  `${Number(date.slice(8))} ${MONTHS[date.slice(5, 7) - 1]}, ${count || "no"} contribution${count === 1 ? "" : "s"}`;
