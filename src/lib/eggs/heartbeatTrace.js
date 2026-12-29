// The ECG along the bottom of the stage: a head that runs from left to right, over and over, and
// writes a line that fades out behind it.
const SPEED = 92; // px/s
const FINE = 2; // values kept for each pixel
const HEIGHT = 74; // px, the strip at the bottom it is drawn in
const BASE = 48; // px from its top to the resting line
const PEAK = 29; // px
const TRAIL = 0.82; // how much of the width is still to be seen
const EDGE = 30; // px over which it fades at both ends

const soft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** @param {(time: number) => number} valueAt  the height of the line, 1 at a full beat, at a time in ms */
export function drawTrace(ground, object, begin, valueAt) {
  const canvas = document.createElement("canvas");
  canvas.className = "heart-trace";
  canvas.setAttribute("aria-hidden", "true");
  object.after(canvas);
  const context = canvas.getContext("2d");
  let w = 0;
  let sharp = 1;
  let line = null;
  let written = 0; // values so far, all rounds together
  let start = 0;

  const measure = () => {
    const width = ground.offsetWidth;
    if (!width || width === w) return;
    w = width;
    sharp = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * sharp);
    canvas.height = HEIGHT * sharp;
    canvas.style.height = `${HEIGHT}px`;
    line = new Float32Array(w * FINE).fill(NaN);
    start = written = Math.round(w * 0.1) * FINE;
    begin = performance.now();
  };
  const first = begin;
  measure();
  begin = first;
  const watch = new ResizeObserver(measure);
  watch.observe(ground);

  const y = (value) => BASE - value * PEAK;
  const edge = (x) => soft(x / EDGE) * soft((w - x) / EDGE);

  return {
    canvas,
    draw(now, color, bright) {
      if (!w) return;
      const until = start + Math.max(0, Math.floor(((now - begin) / 1000) * SPEED * FINE));
      for (; written < until; written++) line[written % line.length] = valueAt(begin + ((written - start) * 1000) / (SPEED * FINE));
      const at = until % line.length;
      const head = at / FINE;

      const c = context;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(sharp, 0, 0, sharp, 0, 0);
      c.beginPath();
      let down = false;
      for (let i = 0; i < line.length; i++) {
        const value = i === at ? NaN : line[i]; // the new line does not touch the old one
        if (Number.isNaN(value)) down = false;
        else if (down) c.lineTo(i / FINE, y(value));
        else {
          c.moveTo(i / FINE, y(value));
          down = true;
        }
      }
      c.strokeStyle = color;
      c.lineWidth = 1.5;
      c.lineJoin = c.lineCap = "round";
      c.stroke();

      // Fade it by age, all in one go: a gradient as a mask.
      const mask = c.createLinearGradient(0, 0, w, 0);
      const stop = (x, alpha) => mask.addColorStop(x / w, `rgba(0,0,0,${alpha.toFixed(3)})`);
      const age = (x) => Math.max(0, 1 - (x <= head ? head - x : head - x + w) / (w * TRAIL)) ** 1.5;
      const steps = Array.from({ length: 41 }, (_, i) => (i * w) / 40);
      steps.filter((x) => x < head).forEach((x) => stop(x, age(x) * edge(x)));
      stop(head, edge(head));
      stop(head, 0);
      steps.filter((x) => x > head).forEach((x) => stop(x, age(x) * edge(x)));
      c.globalCompositeOperation = "destination-in";
      c.fillStyle = mask;
      c.fillRect(0, 0, w, HEIGHT);
      c.globalCompositeOperation = "source-over";

      const top = y(line[(at - 1 + line.length) % line.length] || 0);
      const dot = (radius, fill, alpha) => {
        c.globalAlpha = alpha * edge(head);
        c.fillStyle = fill;
        c.beginPath();
        c.arc(head, top, radius, 0, 7);
        c.fill();
      };
      dot(5.5, color, 0.22);
      dot(2.1, bright, 1);
      c.globalAlpha = 1;
    },
    remove() {
      watch.disconnect();
      canvas.remove();
    },
  };
}
