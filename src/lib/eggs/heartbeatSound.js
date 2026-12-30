// One soft heartbeat, lub-dub.
import { room } from "./sound.js";

/** A muffled knock: a tone that drops, with a little body above it, because small speakers have no bass. */
function knock({ context, out }, at, pitch, loud, length) {
  const muffle = context.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = 520;
  muffle.connect(out);
  for (const [type, times, share, lasts] of [
    ["sine", 1, 1, length],
    ["triangle", 2.1, 0.32, length * 0.55],
  ]) {
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(pitch * times, at);
    tone.frequency.exponentialRampToValueAtTime(pitch * times * 0.42, at + lasts);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud * share, at + 0.007);
    level.gain.exponentialRampToValueAtTime(0.0005, at + lasts);
    tone.connect(level).connect(muffle);
    tone.start(at);
    tone.stop(at + lasts + 0.02);
    tone.onended = () => level.disconnect();
  }
}

/** @param {number} wait  s until it starts  @param {number} dub  s from the first knock to the second */
export function thump(wait, dub, strength) {
  const speakers = room();
  if (speakers.context.state !== "running") return; // it may not sound yet, and knocks must not pile up
  const at = speakers.context.currentTime + wait;
  knock(speakers, at, 148, 0.62 * strength, 0.17);
  knock(speakers, at + dub, 184, 0.3 * strength, 0.12);
}
