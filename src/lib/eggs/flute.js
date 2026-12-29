// A small bansuri: a warm tone with breath in it, one note at a time, gliding from one to the next.
const TONIC = 329.63; // E, the flute most players start on
const STEPS = [0, 2, 4, 5, 7, 9, 11, 12];
export const NAMES = ["Sa", "Re", "Ga", "Ma", "Pa", "Dha", "Ni", "Sa"];
export const KEYS = ["a", "s", "d", "f", "g", "h", "j", "k"];
export const pitch = (i) => TONIC * 2 ** (STEPS[i] / 12);

let audio = null;

/** Built the first time a note is played, because browsers only allow sound after a touch or a key. */
function build() {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const out = context.createGain();
  out.gain.value = 0.32;

  // The room: a second of soft echo.
  const room = context.createConvolver();
  const length = context.sampleRate * 1.5;
  const echo = context.createBuffer(2, length, context.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = echo.getChannelData(side);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
  }
  room.buffer = echo;
  const wet = context.createGain();
  wet.gain.value = 0.28;
  out.connect(context.destination);
  out.connect(room).connect(wet).connect(context.destination);

  // The tone: a strong first partial and few others is what makes it a flute.
  const tone = context.createOscillator();
  tone.setPeriodicWave(context.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.34, 0.12, 0.04, 0.015])));
  const loud = context.createGain();
  loud.gain.value = 0;
  tone.connect(loud).connect(out);

  const waver = context.createOscillator();
  waver.frequency.value = 5.1;
  const depth = context.createGain();
  depth.gain.value = 0;
  waver.connect(depth).connect(tone.detune);

  // The breath: noise around the note.
  const noise = context.createBufferSource();
  const hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = hiss;
  noise.loop = true;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 2.2;
  const breath = context.createGain();
  breath.gain.value = 0;
  noise.connect(band).connect(breath).connect(out);

  tone.start();
  waver.start();
  noise.start();
  return { context, tone, loud, depth, band, breath, playing: false };
}

export function blow(i) {
  audio ??= build();
  const { context, tone, loud, depth, band, breath } = audio;
  context.resume();
  const now = context.currentTime;
  const f = pitch(i);
  const glide = audio.playing ? 0.028 : 0.002;
  tone.frequency.setTargetAtTime(f, now, glide);
  band.frequency.setTargetAtTime(f * 1.6, now, glide);
  loud.gain.cancelScheduledValues(now);
  loud.gain.setTargetAtTime(0.6, now, 0.045);
  // A puff at the start, then a steady breath.
  breath.gain.cancelScheduledValues(now);
  breath.gain.setTargetAtTime(audio.playing ? 0.12 : 0.34, now, 0.018);
  breath.gain.setTargetAtTime(0.1, now + 0.07, 0.09);
  depth.gain.cancelScheduledValues(now);
  if (!audio.playing) depth.gain.setTargetAtTime(0, now, 0.01);
  depth.gain.setTargetAtTime(14, now + 0.32, 0.25);
  audio.playing = true;
}

export function rest() {
  if (!audio?.playing) return;
  const now = audio.context.currentTime;
  audio.playing = false;
  for (const gain of [audio.loud.gain, audio.breath.gain]) {
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, 0.07);
  }
}
