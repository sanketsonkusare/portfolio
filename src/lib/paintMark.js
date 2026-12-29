// Paints the logo in motion, with the blur a film camera would see.
import { pen } from "./letters.js";
import { MARK, MARK_BOX, MARK_CENTRE } from "./mark.js";

// ms of movement each picture holds, as a film camera does. It is longer than one picture lasts, or the
// six sides would seem to slow down and turn backwards, like the wheels of a wagon in a film.
const SHUTTER = 28;

/** How many moments to blend for a turn of `degrees`, or a move of as many px. Only these divide full white without a remainder. */
const moments = (degrees) => (degrees < 0.3 ? 1 : degrees < 1.5 ? 3 : degrees < 4 ? 5 : degrees < 45 ? 17 : 51);

/**
 * @param {DOMRect} spot  the logo's box in the header, which sets its size
 * @param {string} ink  its colour  @param {number} big  the largest scale it will be painted at
 * @returns {(context, at: (t: number) => { x, y, scale, turn }, t: number, pace: { sharp: number, level: number }, strength?: number) => void}
 *   paints it as `at` places it at the moment `t`; `turn` is in radians
 */
export function markPainter(spot, ink, big) {
  const half = new Path2D(`M${MARK.split(" ").join("L")}Z`);
  const mark = new Path2D(half);
  mark.addPath(half, new DOMMatrix().translate(2 * MARK_CENTRE[0], 2 * MARK_CENTRE[1]).scale(-1, -1));
  const unit = Math.min(spot.width / MARK_BOX.w, spot.height / MARK_BOX.h);
  const film = pen();
  let ring = 0; // the size of the finished ring on the film, if that is what it holds
  return (context, at, t, { sharp, level }, strength = 1) => {
    // All moments the shutter is open are blended, each as strongly as the others. The film is a small
    // canvas that moves with the logo; it is exposed in pure white and then tinted.
    const middle = at(t - SHUTTER / 2);
    const side = Math.ceil(27 * big * 1.7 * sharp);
    if (film.canvas.width !== side) {
      film.canvas.width = film.canvas.height = side;
      ring = 0;
    }
    const [left, top] = [Math.round(middle.x * sharp - side / 2), Math.round(middle.y * sharp - side / 2)];
    const [now, then] = [at(t), at(t - SHUTTER)];
    // At full speed it sees half a turn, and the mark looks the same upside down, so every picture is the
    // same even ring. One is enough then, until the size changes.
    const whole = Math.abs(now.turn - then.turn) > 2.9 ? now.scale : 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = strength;
    if (whole && Math.abs(whole - ring) < 0.004) return void context.drawImage(film.canvas, left, top);
    ring = whole;
    const most = level > 1 ? 17 : 51; // a slow computer blends fewer
    const count = Math.min(most, moments(Math.max((Math.abs(now.turn - then.turn) * 180) / Math.PI, Math.hypot(now.x - then.x, now.y - then.y))));
    film.setTransform(1, 0, 0, 1, 0, 0);
    film.globalCompositeOperation = "source-over";
    film.globalAlpha = 1;
    film.clearRect(0, 0, side, side);
    film.globalCompositeOperation = "lighter";
    film.globalAlpha = 1 / count;
    film.fillStyle = "#fff";
    for (let i = 0; i < count; i++) {
      const { x, y, scale, turn } = at(count === 1 ? t : t - (SHUTTER * i) / count);
      film.setTransform(sharp, 0, 0, sharp, x * sharp - left, y * sharp - top);
      film.rotate(turn);
      film.scale(unit * scale, unit * scale);
      film.translate(-MARK_CENTRE[0], -MARK_CENTRE[1]);
      film.fill(mark);
    }
    film.setTransform(1, 0, 0, 1, 0, 0);
    film.globalCompositeOperation = "source-in";
    film.globalAlpha = 1;
    film.fillStyle = ink;
    film.fillRect(0, 0, side, side);
    context.drawImage(film.canvas, left, top);
  };
}
