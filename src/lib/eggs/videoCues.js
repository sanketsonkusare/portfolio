// When each word of the letter is spoken, and how brightly it shines at any moment. Only sums, no page.

const WORD = 0.05; // seconds any word takes, however short
const LETTER = 0.027; // and for each letter in it
const COMMA = 0.17; // the breath after a comma
const STOP = 0.36; // and after a full stop
const PARAGRAPH = 0.2; // and that much more before a new paragraph
const RISE = 0.18; // seconds a word takes to swell to full light
const AHEAD = 0.06; // it starts that much early, so that it is bright when it is heard
const GLOW = 0.42; // seconds in which most of the light of a spoken word goes again: two or three words glow

/** How much of the ink shows, from 0 to 1. A veil of 204, 121 or 68 parts in 255 mixes with the dark page without
 * a rounding error; at other strengths a word that rests would stand in a box, one step darker than the page. */
export const DIM = 1 - 204 / 255; // not spoken yet, and everything around the letter
export const SPOKEN = 1 - 121 / 255;
export const AWAKE = 1 - 68 / 255; // an object, once it was named

/** The breath a voice takes after a word. */
const breath = (text) => (/[.!?…]["”’)]*$/.test(text) ? STOP : /[,;:–—]$/.test(text) ? COMMA : 0);

/**
 * Gives every word its time.
 * @param {string[][]} paragraphs  the words of each in reading order, with their punctuation
 * @returns {{ cues: { start: number, end: number }[], total: number }} in seconds
 */
export function cuesFor(paragraphs) {
  let at = 0;
  const cues = paragraphs.flatMap((words) =>
    words.map((text, i) => {
      const start = at;
      const end = start + WORD + LETTER * text.replace(/[^\p{L}\p{N}]/gu, "").length;
      at = end + breath(text) + (i === words.length - 1 ? PARAGRAPH : 0);
      return { start, end };
    }),
  );
  return { cues, total: at };
}

/** The word being spoken at `t`, or the last one before a pause. */
export function wordAt(cues, t) {
  let [low, high] = [0, cues.length - 1];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (cues[middle].start <= t) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** How brightly a word shines at `t`. It depends on nothing else, so one can jump to any moment. */
export function light(t, { start, end }, { rise = RISE, hold = 0, spoken = SPOKEN } = {}) {
  const up = Math.min(1, Math.max(0, (t - start + AHEAD) / rise));
  const swell = up * up * (3 - 2 * up);
  const since = Math.max(0, t - Math.max(end, start + rise - AHEAD) - hold);
  const top = spoken + (1 - spoken) * Math.exp(-((since / GLOW) ** 1.5)); // leaves the top without a jerk
  return DIM + (top - DIM) * swell;
}

/** Seconds as a player shows them: 0:07. */
export const clockFace = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
