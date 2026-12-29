// The maths of a heartbeat: the tempo of some taps, the training zone, and what a beat looks like
// on an ECG and under the skin. Times are in seconds unless a name says otherwise.

const STEADY = 0.18; // how far a gap between two taps may be off the usual gap
const [SLOWEST, FASTEST] = [40, 220]; // bpm
const MEMORY = 7; // gaps that count, so that the number is calm but follows

/** The tempo in bpm of taps at these times (ms), or null while the last four are not steady. */
export function tempoOf(times) {
  const gaps = times.slice(1).map((t, i) => t - times[i]).reverse(); // newest first
  if (gaps.length < 3) return null;
  const usual = gaps.slice(0, 3).sort((a, b) => a - b)[1];
  const fits = (gap) => Math.abs(gap - usual) <= usual * STEADY;
  if (!gaps.slice(0, 3).every(fits)) return null;
  const off = gaps.findIndex((gap, i) => i >= MEMORY || !fits(gap));
  const same = off < 0 ? gaps : gaps.slice(0, off);
  const bpm = 60000 / (same.reduce((sum, gap) => sum + gap) / same.length);
  return bpm >= SLOWEST && bpm <= FASTEST ? bpm : null;
}

/** Whether the last three taps could be the start of a rhythm. */
export function promising(times) {
  const [a, b, c] = times.slice(-3);
  return times.length > 2 && Math.abs(c - b - (b - a)) <= (c - a) * 0.5 * STEADY;
}

const MOST = 190; // bpm, the maximum the zones are a share of
export const ZONES = [
  { from: -Infinity, name: "Resting" },
  { from: 0.5 * MOST, zone: 1, name: "Warming up" },
  { from: 0.6 * MOST, zone: 2, name: "Easy" },
  { from: 0.7 * MOST, zone: 3, name: "Steady" },
  { from: 0.8 * MOST, zone: 4, name: "Hard" },
  { from: 0.9 * MOST, zone: 5, name: "All out" },
];
export const zoneOf = (bpm) => ZONES.filter((z) => bpm >= z.from).at(-1);

/** How long after the first sound of a beat the second one follows. The faster the heart, the shorter. */
export const dubAfter = (period) => Math.min(0.3, 0.1 + 0.19 * period);

const bump = (t, middle, width) => Math.exp(-0.5 * ((t - middle) / width) ** 2);

/** The ECG `t` after a beat began: a small dip, the high spike, a deeper dip, then a slow round wave. */
export function spike(t, period) {
  if (t < 0 || t > 0.9) return 0;
  const long = Math.sqrt(Math.min(1, period)); // a fast heart recovers sooner
  const late = 0.27 * long;
  const round = 0.24 * bump(t, late, (t < late ? 0.052 : 0.034) * long);
  return -0.13 * bump(t, 0.018, 0.008) + bump(t, 0.045, 0.012) - 0.27 * bump(t, 0.076, 0.011) + round;
}
/** The small wave that comes just before a beat, `t` before it. */
export const forerunner = (t, period) => 0.12 * bump(t, 0.12 * Math.sqrt(Math.min(1, period)), 0.02);

const SWELL = 0.07; // from nothing to the top of the wave
const swell = (t) => (t <= 0 ? 0 : (t / SWELL) ** 2 * Math.exp(2 - (2 * t) / SWELL));
export const PASSED = 0.9; // after this nothing is left of the wave of one beat

/** How far a beat pushes the skin outwards, 0 to 1, `t` after it arrives: twice, the second time less. */
export const pressure = (t, dub) => (t <= 0 || t > PASSED ? 0 : swell(t) + 0.4 * swell(t - dub));
