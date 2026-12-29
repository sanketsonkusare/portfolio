// Where each object sits inside its square picture (left, top, right, bottom as fractions),
// and how tall it stands in a line of text (em).
export const OBJECTS = {
  me: { box: [0.181, 0.194, 0.818, 0.872], tall: 1.28 },
  devrev: { box: [0.179, 0.249, 0.855, 0.759], tall: 1.09 },
  voice: { box: [0.166, 0.214, 0.808, 0.772], tall: 1.16 },
  pose: { box: [0.175, 0.175, 0.841, 0.8], tall: 1.35 },
  aroven: { box: [0.228, 0.193, 0.781, 0.804], tall: 1.21 },
  auto: { box: [0.221, 0.199, 0.769, 0.776], tall: 1.14 },
  lift: { box: [0.145, 0.307, 0.869, 0.675], tall: 0.86 },
  flute: { box: [0.145, 0.179, 0.878, 0.749], tall: 1.16 },
  mail: { box: [0.19, 0.243, 0.827, 0.735], tall: 0.95 },
  cv: { box: [0.294, 0.181, 0.687, 0.785], tall: 1.23 },
  medal: { box: [0.314, 0.133, 0.692, 0.817], tall: 1.3 },
  cells: { box: [0.225, 0.189, 0.782, 0.791], tall: 1.16 },
};

const em = (n) => `${n.toFixed(3)}em`;

/** Sizes for an object standing in a line of text: the space it takes, and its oversized picture. */
export function inlineLayout(id, tall = OBJECTS[id].tall) {
  const [l, t, r, b] = OBJECTS[id].box;
  const size = tall / (b - t);
  return {
    slot: { width: em((r - l) * size) },
    picture: { width: em(size), height: em(size), left: em(-l * size), bottom: em(-(1 - b) * size - 0.2) },
  };
}

/** Centre an object by its real edges on a w x h ground. */
export function stageLayout(id, w, h) {
  const [l, t, r, b] = OBJECTS[id].box;
  const size = Math.min((w * 0.7) / (r - l), (h * 0.74) / (b - t));
  return { size, left: w / 2 - (size * (l + r)) / 2, top: h / 2 - (size * (t + b)) / 2 };
}
