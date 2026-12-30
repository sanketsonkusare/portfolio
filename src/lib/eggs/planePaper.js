// A sheet of paper that can be bent, folded into a dart and drawn, all in real 3D. Measures are in sheet
// widths: x to the right, y towards the top edge, z towards the reader. The middle of the top edge
// becomes the nose, and every crease runs through it, so each fold is a turn around that one point.
import { clamp, pen } from "../letters.js";

export const LENGTH = Math.SQRT2; // A4: as long as this many widths
const RAD = Math.PI / 180;
const CORNER = 0.09; // how round the corners are
const MIDDLE = 0.7; // from the tail: the point the sheet turns around
const KEEL = 6.5; // degrees between the middle line and the crease under each wing
const DROP = 80; // degrees the keel is folded down
const RISE = 13; // degrees the wings point up
const DISTANCE = 6.5; // how far away the eye is; nearer means more perspective

const LIGHT = [-0.5, -0.52, 0.69]; // from the upper left; y points down, as on screen
const LIT = [243, 241, 236];
const UNLIT = [112, 110, 106];
const PRINT = "rgb(56, 56, 60)";
/** What is printed on it, as on the small object: from x, to x, how far down, and how thick. */
const LINES = [
  [-0.31, 0.08, 0.235, 0.075],
  [-0.31, 0.34, 0.455, 0.036],
  [-0.31, 0.34, 0.565, 0.036],
  [-0.31, 0.18, 0.675, 0.036],
  [-0.31, 0.34, 0.885, 0.036],
  [-0.31, 0.34, 0.995, 0.036],
  [-0.31, 0.06, 1.105, 0.036],
];

// ---- the crease pattern of the right half. The left half is its mirror image.

/** The edge of the right half as seen from the nose: from the middle of the tail around to the nose. */
const EDGE = (() => {
  const round = (x, y, from) =>
    [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (from + i * 18) * RAD;
      return [x + Math.cos(a) * CORNER, y + Math.sin(a) * CORNER];
    });
  const points = [[0, -LENGTH], ...round(0.5 - CORNER, CORNER - LENGTH, -90), ...round(0.5 - CORNER, -CORNER, 0)];
  return points.map(([x, y]) => ({ x, y, angle: Math.atan2(x, -y) / RAD }));
})();

/** The point of the edge that lies in this direction from the nose. */
function edgeAt(angle) {
  const next = EDGE.findIndex((p) => p.angle >= angle - 1e-9);
  if (next < 1) return EDGE[0];
  const [a, b] = [EDGE[next - 1], EDGE[next]];
  const [dx, dy] = [Math.sin(angle * RAD), -Math.cos(angle * RAD)];
  const t = (a.y * dx - a.x * dy) / ((b.x - a.x) * dy - (b.y - a.y) * dx);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle };
}

/** The pieces between the creases, by their angle from the middle line, and which folds move them. */
const FACETS = [
  { from: 0, to: KEEL, wing: false },
  { from: KEEL, to: 22.5, wing: true },
  { from: 22.5, to: 45 - KEEL, wing: true, second: true },
  { from: 45 - KEEL, to: 45, wing: false, second: true },
  { from: 45, to: 45 + KEEL, wing: false, first: true, second: true },
  { from: 45 + KEEL, to: 67.5, wing: true, first: true, second: true },
  { from: 67.5, to: 90 - KEEL, wing: true, first: true },
  { from: 90 - KEEL, to: 90, wing: false, first: true },
].map((f) => ({
  ...f,
  points: [{ x: 0, y: 0 }, edgeAt(f.from), ...EDGE.filter((p) => p.angle > f.from + 0.01 && p.angle < f.to - 0.01), edgeAt(f.to)],
}));
const WING = [1, 6, 5, 2]; // the layers of a wing, from below, once folded
const BODY = [0, 7, 4, 3];

/** Turns a point around a line through the nose, `angle` degrees off the middle line. */
function around(p, angle, turn) {
  const [ax, ay] = [Math.sin(angle * RAD), -Math.cos(angle * RAD)];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const along = (p[0] * ax + p[1] * ay) * (1 - c);
  return [p[0] * c + ay * p[2] * s + ax * along, p[1] * c - ax * p[2] * s + ay * along, p[2] * c + (ax * p[1] - ay * p[0]) * s];
}

const smooth = (from, to, x) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Where a point of the right half is when the sheet is folded this far (0 flat, 1 a plane). */
export function foldPoint({ x, y }, facet, fold) {
  let p = [x, y, 0];
  if (facet.first) p = around(p, 45, Math.PI * smooth(0, 0.5, fold));
  if (facet.second) p = around(p, 22.5, Math.PI * smooth(0.28, 0.76, fold));
  const down = smooth(0.5, 1, fold);
  if (facet.wing) p = around(p, KEEL, (DROP + RISE) * RAD * down);
  return around(p, 0, -DROP * RAD * down);
}

// ---- how it is held in the air

/** The sheet's own three directions, for a pose as in `paintPaper`. */
export function directions({ heading, climb = 0, roll = 0, lean }) {
  const f = [Math.cos(heading) * Math.cos(climb), Math.sin(heading) * Math.cos(climb), Math.sin(climb)];
  const dot = lean.x * f[0] + lean.y * f[1] + f[2];
  const up = [lean.x - f[0] * dot, lean.y - f[1] * dot, 1 - f[2] * dot];
  const size = Math.hypot(...up) || 1;
  const u = up.map((n) => n / size);
  const r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  return { right: r.map((n, i) => n * c - u[i] * s), front: f, up: u.map((n, i) => n * c + r[i] * s) };
}

function shade(a, b, c, dim) {
  const [p, q] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
  ];
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  // Whichever side we see, it is the side the light has to reach.
  const size = (Math.hypot(...n) || 1) * (n[2] < 0 ? -1 : 1);
  const light = clamp((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / size);
  const k = clamp(0.46 + 0.66 * light ** 1.3) * dim;
  return `rgb(${LIT.map((l, i) => Math.round(UNLIT[i] + (l - UNLIT[i]) * k)).join()})`;
}

function outline(context, points) {
  context.beginPath();
  for (const p of points) context.lineTo(p[0], p[1]);
  context.closePath();
}

/** A little larger, so that print running across a crease has no gap in it. */
function wider(points) {
  const [x, y] = [0, 1].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
  return points.map((p) => {
    const more = 1 + 0.7 / (Math.hypot(p[0] - x, p[1] - y) + 1);
    return [x + (p[0] - x) * more, y + (p[1] - y) * more];
  });
}

const facing = ([a, b, c]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; // y points down here

/** All pieces of a folded sheet, farthest first, so that each may cover the ones before it. */
function foldedPieces(fold, place) {
  const half = (side) =>
    FACETS.map((facet) => {
      const solid = facet.points.map((p) => {
        const [x, y, z] = foldPoint(p, facet, fold);
        return place(x * side, y, z);
      });
      return { facet, side, solid, front: facing(solid) === side > 0 };
    });
  // A flap lies on the front of what it was folded onto.
  const stack = (pieces, [base, first, second, last]) => {
    const flipped = pieces[last].front ? [pieces[last], pieces[second]] : [pieces[second], pieces[last]];
    return pieces[base].front ? [pieces[base], pieces[first], ...flipped] : [...flipped, pieces[first], pieces[base]];
  };
  const [left, right] = [half(-1), half(1)];
  // Seen from inside the keel, the wing on that side is behind it.
  const sorted = (pieces) => (pieces[0].front ? [...stack(pieces, WING), ...stack(pieces, BODY)] : [...stack(pieces, BODY), ...stack(pieces, WING)]);
  return right[0].front ? [...sorted(right), ...sorted(left)] : [...sorted(left), ...sorted(right)];
}

function paintFolded(context, pose, place) {
  const pieces = foldedPieces(pose.fold, place);
  const down = smooth(0.5, 1, pose.fold);
  context.lineJoin = "round";
  for (const { facet, side, solid, front } of pieces) {
    // Little light gets between the two sides of the keel.
    const color = shade(solid[0], solid[1], solid.at(-1), facet.wing ? 1 : 1 - (front ? 0.55 : 0.2) * down);
    outline(context, solid);
    context.fillStyle = context.strokeStyle = color;
    context.lineWidth = 0.5;
    context.fill();
    context.stroke(); // closes the hairline between neighbours
    if (front) {
      context.save();
      outline(context, wider(solid));
      context.clip();
      // The print, laid onto this piece: three of its corners say how.
      const far = facet.points.length - 1;
      const [a, b] = [facet.points[1], facet.points[far]];
      const det = (a.x * b.y - b.x * a.y) * side;
      const [o, p, q] = [solid[0], solid[1], solid[far]];
      const across = (i) => ((p[i] - o[i]) * b.y - (q[i] - o[i]) * a.y) / det;
      const along = (i) => ((q[i] - o[i]) * a.x - (p[i] - o[i]) * b.x) * side / det;
      context.transform(across(0), across(1), along(0), along(1), o[0], o[1]);
      context.strokeStyle = PRINT;
      context.lineCap = "round";
      for (const [from, to, y, thick] of LINES) {
        context.lineWidth = thick;
        context.beginPath();
        context.moveTo(from, -y);
        context.lineTo(to, -y);
        context.stroke();
      }
      context.restore();
    }
    // Creases, each only once its fold has begun.
    const far = facet.points.length - 1;
    for (const [angle, end] of [[facet.from, solid[1]], [facet.to, solid[far]]]) {
      const made = angle === 45 ? smooth(0, 0.2, pose.fold) : angle === 22.5 || angle === 67.5 ? smooth(0.28, 0.45, pose.fold) : down;
      if (made < 0.02) continue;
      context.strokeStyle = `rgba(30, 28, 24, ${0.22 * made})`;
      context.beginPath();
      context.moveTo(solid[0][0], solid[0][1]);
      context.lineTo(end[0], end[1]);
      context.stroke();
    }
    context.strokeStyle = "rgba(30, 28, 24, 0.12)";
    context.beginPath();
    for (const p of solid.slice(1)) context.lineTo(p[0], p[1]);
    context.stroke();
  }
  return pieces.map((p) => p.solid);
}

/** The unfolded sheet, which may be bent along its length. */
function paintFlat(context, pose, place) {
  const bend = pose.bend ?? 0;
  const count = 16;
  // Down the sheet from the top edge: how far it has come down and how far forward.
  const rows = [{ down: 0, y: 0, z: 0 }];
  for (let i = 1; i <= count * 2; i++) {
    const [step, before] = [LENGTH / count / 2, rows.at(-1)];
    const angle = bend * (before.down / LENGTH) ** 1.3;
    rows.push({ down: i * step, y: before.y - Math.cos(angle) * step, z: before.z + Math.sin(angle) * step });
  }
  const at = (down) => {
    const i = Math.min(rows.length - 2, Math.floor((down / LENGTH) * count * 2));
    const t = (down / LENGTH) * count * 2 - i;
    return [rows[i].y + (rows[i + 1].y - rows[i].y) * t, rows[i].z + (rows[i + 1].z - rows[i].z) * t];
  };
  const wide = (down) => {
    const near = Math.min(down, LENGTH - down);
    return near >= CORNER ? 0.5 : 0.5 - CORNER + Math.sqrt(Math.max(0, CORNER ** 2 - (CORNER - near) ** 2));
  };
  const cuts = [0, 0.1, 0.3, 0.6, 1].map((t) => t * CORNER);
  const downs = [...cuts, ...Array.from({ length: count - 1 }, (_, i) => CORNER + ((i + 1) / count) * (LENGTH - 2 * CORNER)), ...cuts.map((c) => LENGTH - c).reverse()];
  const edge = downs.map((d) => [place(-wide(d), ...at(d)), place(wide(d), ...at(d))]);
  const whole = [...edge.map((e) => e[1]), ...edge.map((e) => e[0]).reverse()];
  outline(context, whole);
  context.fillStyle = shade(...edge[count >> 1], edge[(count >> 1) + 1][0], 1);
  context.fill(); // so that nothing shows through between the strips
  for (let i = 1; i < edge.length; i++) {
    const [a, b, c, d] = [...edge[i - 1], ...edge[i]];
    outline(context, [a, b, d, c]);
    context.fillStyle = context.strokeStyle = shade(a, c, d, 1);
    context.lineWidth = 0.5;
    context.fill();
    if (i > cuts.length && i < edge.length - cuts.length) context.stroke();
  }
  outline(context, whole);
  context.strokeStyle = "rgba(30, 28, 24, 0.1)";
  context.stroke();
  context.strokeStyle = PRINT;
  context.lineCap = "round";
  for (const [from, to, y, thick] of LINES) {
    const [a, b] = [place(from, ...at(y)), place(to, ...at(y))];
    context.lineWidth = thick * pose.size * a[3];
    context.beginPath();
    context.moveTo(a[0], a[1]);
    context.lineTo(b[0], b[1]);
    context.stroke();
  }
  return [whole];
}

/**
 * Draws the paper around the origin of `context`.
 * @param {object} pose  heading: which way its top edge points, in radians, 0 to the right and a quarter
 *   turn upwards. climb: that edge towards the reader. roll. lean {x, y}: which way its front is turned.
 *   size: its width in px. fold: 0 to 1. bend: radians, only while flat.
 * @returns its shape as polygons, for a shadow
 */
export function paintPaper(context, pose) {
  const { right, front, up } = directions(pose);
  const place = (x, y, z) => {
    y += LENGTH - MIDDLE;
    const p = [0, 1, 2].map((i) => right[i] * x + front[i] * y + up[i] * z);
    const near = DISTANCE / (DISTANCE - p[2]);
    // On screen y points down. Fourth comes how much larger it looks for being near.
    return [p[0] * near * pose.size, -p[1] * near * pose.size, p[2] * pose.size, near];
  };
  return pose.fold > 0.001 ? paintFolded(context, pose, place) : paintFlat(context, pose, place);
}

const SOFT = [0, 1, 2, 3, 4, 5, 6].map((i) => [Math.cos(i * 0.9) * 5.5, Math.sin(i * 0.9) * 5.5]);

/** Makes something that draws a soft shadow of polygons: drawn tiny, and enlarged until the edge is soft. */
export function shadowPainter(side) {
  const small = pen();
  const px = (small.canvas.width = small.canvas.height = 56);
  return (context, shapes, dx, dy, strength) => {
    small.setTransform(1, 0, 0, 1, 0, 0);
    small.clearRect(0, 0, px, px);
    small.setTransform(px / side, 0, 0, px / side, px / 2, px / 2);
    small.fillStyle = "#000";
    for (const shape of shapes) {
      outline(small, shape);
      small.fill();
    }
    context.globalAlpha = 1 - (1 - strength) ** (1 / SOFT.length);
    context.imageSmoothingQuality = "high";
    for (const [x, y] of SOFT) context.drawImage(small.canvas, dx + x - side / 2, dy + y - side / 2, side, side);
    context.globalAlpha = 1;
  };
}
