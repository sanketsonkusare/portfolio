// The voice of the graph: something between a piano with felt on its hammers and a kalimba.
// Every note is worked out once and kept, so playing one costs next to nothing.
import { pitch, REST, STEPS } from "./pianoNotes.js";

const VOICES = 14; // more at once is mud
export const APART = 1 / 24; // seconds, the least time between two notes
const LEVEL = 0.62;
const WIDTH = 0.6; // how far left and right the graph reaches, 1 is all the way
const LONGEST = 2.8; // seconds

// What a struck string is made of: how high above the note, how strong, and how long next to the lowest part.
const PARTIALS = [
  [1, 0.62, 1],
  [1, 0.38, 0.8], // a second string, see BEAT
  [2.002, 0.2, 0.52],
  [3.006, 0.07, 0.34],
  [4.015, 0.028, 0.22],
  [5.42, 0.035, 0.07], // the metal tongue of a kalimba, gone at once
];
const BEAT = 0.35; // Hz the second string is sharper, which keeps the tone alive
const WOOD = [
  [1, 0.6, 1],
  [2.71, 0.3, 0.5],
];

/** Seconds until a note has lost two thirds of its strength. High notes are shorter, as on any instrument. */
export const decay = (step) => (step === REST ? 0.05 : 0.72 * Math.sqrt(pitch(0) / pitch(step)));

/** Adds a sine that dies away. Each sample follows from the two before it, which is much faster than Math.sin. */
function addPartial(out, frequency, level, seconds, rate) {
  if (frequency > rate * 0.45) return;
  const turn = (2 * Math.PI * frequency) / rate;
  const loss = Math.exp(-1 / (seconds * rate));
  const [k1, k2] = [2 * loss * Math.cos(turn), loss * loss];
  let before = 0;
  let now = level * loss * Math.sin(turn);
  const gone = Math.min(out.length, seconds * rate * 10); // by then it is a ten-thousandth of itself
  for (let i = 1; i < gone; i++) {
    out[i] += now;
    const next = k1 * now - k2 * before;
    before = now;
    now = next;
  }
}

/** One note as samples: it starts and ends at exactly zero, so it never clicks. */
export function ring(step, rate) {
  const wood = step === REST;
  const tail = decay(step);
  const out = new Float32Array(Math.ceil(rate * Math.min(LONGEST, tail * (wood ? 3 : 5.5))));
  const f = wood ? 410 : pitch(step);
  (wood ? WOOD : PARTIALS).forEach(([above, level, long], i) => {
    addPartial(out, f * above + (i === 1 && !wood ? BEAT : 0), level, tail * long * (wood ? 0.3 : 1), rate);
  });

  // The felt: a soft thud under the start of the tone.
  let thud = 0;
  let seed = 7 + step;
  const dull = 1 - Math.exp((-2 * Math.PI * 700) / rate);
  const thudEnds = Math.min(out.length, rate * 0.06);
  for (let i = 0; i < thudEnds; i++) {
    seed = (seed * 16807) % 2147483647;
    thud += ((seed / 1073741823.5 - 1) - thud) * dull;
    out[i] += thud * (wood ? 0.5 : 0.3) * Math.exp(-i / (rate * 0.009));
  }
  const rise = rate * (wood ? 0.002 : 0.005);
  const fall = out.length * 0.3;
  const quieter = wood ? 1 : (pitch(0) / f) ** 0.3; // the ear finds high notes louder
  for (let i = 0; i < out.length; i++) {
    const [start, end] = [Math.min(1, i / rise), Math.min(1, (out.length - 1 - i) / fall)];
    out[i] *= quieter * start * start * (3 - 2 * start) * end * end * (3 - 2 * end);
  }
  return out;
}

/** @param {{ context: BaseAudioContext, out: AudioNode }} room  see sound.js */
export function instrument({ context, out }) {
  const master = context.createGain();
  master.gain.value = LEVEL;
  master.connect(out);
  const prints = new Map();
  const sampleOf = (step) => {
    if (!prints.has(step)) {
      const samples = ring(step, context.sampleRate);
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.getChannelData(0).set(samples);
      prints.set(step, buffer);
    }
    return prints.get(step);
  };
  // The notes nobody has asked for yet are worked out one at a time, between frames.
  const prepare = (step) => {
    sampleOf(step);
    if (step + 1 < STEPS) setTimeout(prepare, 40, step + 1);
  };
  setTimeout(prepare, 40, REST);

  let voices = [];
  let latest = 0; // when the last note starts
  const release = (voice, seconds) => {
    voice.loud.gain.setTargetAtTime(0, context.currentTime, seconds);
    voice.source.stop(context.currentTime + seconds * 8);
  };

  return {
    /** @param {number} step  @param {{ side: number, force: number, wait?: number }} how  side from -1 to 1, wait in seconds */
    strike(step, { side, force, wait = 0 }) {
      // Until the browser allows sound the clock stands still, and all notes would come at once later.
      if (context.state !== "running" && voices.length) return;
      // The clock of the sound ticks in jumps; keeping the distance here keeps a fast run even.
      const at = Math.max(context.currentTime + wait, latest + APART);
      latest = at;
      const source = context.createBufferSource();
      source.buffer = sampleOf(step);
      const wood = step === REST;
      if (wood) source.playbackRate.value = 0.94 + Math.random() * 0.12;
      // A soft touch is not only quieter but also duller.
      const felt = context.createBiquadFilter();
      felt.type = "lowpass";
      felt.Q.value = 0.4;
      felt.frequency.value = wood ? 1400 : Math.min(9000, pitch(step) * (1.6 + 5 * force));
      const loud = context.createGain();
      loud.gain.value = wood ? force * 0.15 : force;
      source.connect(felt).connect(loud);
      if (context.createStereoPanner) {
        const place = context.createStereoPanner();
        place.pan.value = side * WIDTH;
        loud.connect(place).connect(master);
      } else loud.connect(master);
      const voice = { source, loud };
      source.onended = () => (voices = voices.filter((v) => v !== voice));
      source.start(at);
      voices.push(voice);
      while (voices.length > VOICES) release(voices.shift(), 0.03);
    },
    hush() {
      voices.forEach((v) => release(v, 0.05));
      voices = [];
    },
  };
}
