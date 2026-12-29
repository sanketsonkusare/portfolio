// The page as a skin: its letters, objects, icons and lines are lifted onto one canvas, and each beat
// pushes them outwards for a moment as it passes. Under the canvas the page stays as it is and can be used.
import { HANDOVER, pen, running } from "../letters.js";
import { piecesOf } from "../pieces.js";
import { PASSED, pressure } from "./heartbeatMath.js";

const PACE = 1250; // px/s, how fast a beat travels
const PUSH = 2.6; // px, close to the heart
const HALF = 420; // px, where half of that is left

/**
 * Lifts the page; `draw` it in the same frame. Only one animation may have the page at a time, so check `running.finish` first.
 * @param {HTMLElement} ground  the stage, which stays where it is  @param {HTMLElement} object  the heart
 * @param {number} now  ms; beats from before that are not shown, so that nothing jumps
 * @param {() => void} onTaken  called when something else needs the page and this had to end at once
 */
export function liftPage(ground, object, now, onTaken) {
  const root = document.documentElement;
  const page = document.querySelector(".page");
  const [w, h, sharp] = [root.clientWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)];
  const heart = object.getBoundingClientRect();
  const [cx, cy] = [heart.left + heart.width / 2, heart.top + heart.height / 2];
  const stay = [ground, ...document.querySelectorAll(".nest, .nest-note")].map((el) => el.getBoundingClientRect());
  const stays = ({ x, y }) => stay.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom);
  const pieces = piecesOf(page, true)
    .filter((p) => !stays(p))
    .map(({ kind, x, y, picture }) => {
      const far = Math.hypot(x - cx, y - cy) || 1;
      const push = PUSH / (1 + (far / HALF) ** 2);
      return { kind, x, y, picture, late: far / PACE, outX: ((x - cx) / far) * push, outY: ((y - cy) / far) * push };
    });
  const letters = pieces.filter((p) => p.kind !== "line");
  const lines = pieces.filter((p) => p.kind === "line");
  const color = getComputedStyle(root).getPropertyValue("--line");
  const farthest = Math.max(...pieces.map((p) => p.late));

  const context = pen();
  const { canvas } = context;
  canvas.width = w * sharp;
  canvas.height = h * sharp;
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: 0, top: `${scrollY}px` });
  let flat = false; // everything is drawn in its place

  const from = now - 60;
  /** @param {{ at: number, strength: number, dub: number }[]} beats  @param {number} now  ms */
  const draw = (beats, now) => {
    const passing = beats.filter((b) => b.strength && b.at > from && now - b.at < (farthest + PASSED) * 1000);
    if (!passing.length && flat) return;
    flat = !passing.length;
    context.setTransform(sharp, 0, 0, sharp, 0, 0);
    context.clearRect(0, 0, w, h);
    const pushOn = ({ late }) => passing.reduce((sum, b) => sum + b.strength * pressure((now - b.at) / 1000 - late, b.dub), 0);
    for (const p of letters) {
      const { x, y, picture, outX, outY } = p;
      const push = pushOn(p);
      context.drawImage(picture.canvas, x + outX * push - picture.w / 2, y + outY * push - picture.h / 2, picture.w, picture.h);
    }
    // A line bends as one piece, like a string.
    context.strokeStyle = color;
    context.beginPath();
    lines.forEach((p, i) => {
      const push = pushOn(p);
      const half = p.picture.w / 2;
      const at = p.y + p.outY * push;
      if (lines[i - 1]?.y !== p.y) context.moveTo(p.x - half, at);
      context.lineTo(p.x, at);
      if (lines[i + 1]?.y !== p.y) context.lineTo(p.x + half, at);
    });
    context.stroke();
  };
  document.body.append(canvas);
  page.classList.add("morphing");
  root.classList.add("pulsing");

  const letGo = () => {
    running.finish = null;
    page.classList.add("landing");
    page.classList.remove("morphing");
    root.classList.remove("pulsing");
    root.classList.add("handing");
    // The real things take over at once, without fading in. Settled here and now, because what comes next
    // may be the story folding away, which needs its transition.
    page.getBoundingClientRect();
    page.classList.remove("landing");
    root.classList.remove("handing");
  };
  running.finish = () => {
    letGo();
    canvas.remove();
    onTaken();
  };
  return {
    draw,
    /** Hands the page back. */
    lower() {
      letGo();
      canvas.animate({ opacity: [1, 0] }, { duration: HANDOVER, fill: "forwards" });
      setTimeout(() => canvas.remove(), HANDOVER + 20);
    },
  };
}
