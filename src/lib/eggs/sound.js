// The room all hidden sounds share: a dry way out and a soft echo. The flute has its own, see flute.js.
let speakers = null;

/**
 * Built at the first sound, because browsers only allow sound after a touch, a click or a key.
 * Connect a voice to `out`. Every sound here is short and quiet.
 */
export function room() {
  if (speakers) {
    speakers.context.resume();
    return speakers;
  }
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const out = context.createGain();
  out.gain.value = 0.35;
  const echo = context.createConvolver();
  const length = context.sampleRate * 1.8;
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.4;
  }
  echo.buffer = buffer;
  const wet = context.createGain();
  wet.gain.value = 0.22;
  const limit = context.createDynamicsCompressor();
  out.connect(limit);
  out.connect(echo).connect(wet).connect(limit);
  limit.connect(context.destination);
  context.resume();
  return (speakers = { context, out });
}
