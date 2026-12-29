// Draws one 3D object and leans it a few degrees towards the cursor (or with the scroll on touch).
// Each object is a sheet of 25 pre-rendered angles, 1.5 degrees apart, blended so the turn looks continuous.
import { BARS, BONES, jointsAt } from "./camera.js";
import { clock } from "./pace.js";
import { drawFront, fronts, large, largeSheet, sheet, sparing } from "./pictures.js";

const STEP = 1.5;
const FRAMES = 25;
const COLUMNS = 5;
const MID = 12;
export const MAX_TURN = MID * STEP;
const CURSOR_TURN = 15;
const SHEET_WAIT = 750; // ms. A large sheet takes a moment to unpack, so it waits until the story has landed.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Which two neighbouring frames to show for a turn, and how much of the second. */
export function framesFor(yaw) {
  const at = clamp(yaw, -MAX_TURN, MAX_TURN) / STEP + MID;
  const index = Math.min(FRAMES - 2, Math.floor(at));
  return { index, mix: at - index };
}

export const preload = (id) => id !== "me" && large(id);

// ---- one animation loop for everything, which stops when nothing moves
const views = new Set();
/** The view that draws on an element, for the hidden things that turn an object themselves. */
export const viewOf = (el) => [...views].find((v) => v.el === el);
const moving = new Set();
let frame = 0;
let ticking = null; // its clock
let cursor = null;

function wake(view) {
  moving.add(view);
  if (!frame) {
    ticking = clock();
    ticking(performance.now());
    frame = requestAnimationFrame(tick);
  }
}
function tick(now) {
  const dt = clamp(ticking(now) / 1000, 0.001, 0.15);
  moving.forEach((v) => v.step(dt) || moving.delete(v));
  frame = moving.size ? requestAnimationFrame(tick) : 0;
}
const aimAll = () => views.forEach((v) => v.aim());
const onPointer = (e) => {
  if (e.pointerType !== "mouse") return;
  cursor = e.clientX;
  aimAll();
};
const onScroll = () => cursor === null && aimAll();

export class ObjectView {
  /** @param {HTMLCanvasElement|HTMLImageElement} el  @param {string} id  @param {{large?: boolean, start?: number}} options */
  constructor(el, id, { large: big = false, start = 0 } = {}) {
    Object.assign(this, { el, id, large: big, target: 0, speed: 0, time: 0, joints: 0, tone: 0, dragging: false });
    this.still = reducedMotion();
    this.bars = big && id === "voice";
    this.yaw = this.still || this.bars ? 0 : start;
    if (id !== "me") {
      this.context = el.getContext("2d");
      this.sheet = big ? largeSheet(id) : sheet(id);
      this.front = big ? large(id) : fronts();
      this.redraw = () => {
        this.drawn = "";
        this.draw();
      };
      if (!this.front.ready) this.front.waiting.add(this.redraw);
      if (big && !fronts().ready) fronts().waiting.add(this.redraw);
      if (!this.sheet.ready) {
        // Only the front is there. It starts to turn, from rest, when its sheet arrives.
        if (!this.bars) this.yaw = 0;
        this.begin = () => {
          this.redraw();
          this.aim();
          wake(this);
        };
        this.sheet.waiting.add(this.begin);
        if (big && !sparing()) this.timer = setTimeout(this.sheet.load, SHEET_WAIT);
      }
    }
    if (!views.size && !this.still) {
      addEventListener("pointermove", onPointer, { passive: true });
      addEventListener("scroll", onScroll, { passive: true });
    }
    views.add(this);
    this.draw();
    this.aim();
    wake(this);
  }

  destroy() {
    clearTimeout(this.timer);
    views.delete(this);
    moving.delete(this);
    this.sheet?.waiting.delete(this.begin);
    this.front?.waiting.delete(this.redraw);
    fronts().waiting.delete(this.redraw);
    if (!views.size) {
      removeEventListener("pointermove", onPointer);
      removeEventListener("scroll", onScroll);
    }
  }

  resize(cssSize) {
    if (this.id === "me" || !cssSize) return;
    const px = clamp(Math.round(cssSize * Math.min(devicePixelRatio || 1, 2.5)), 20, 1000);
    // Also when only shown again after the other view: Safari's engine forgets what was on a canvas that was hidden.
    if (px !== this.el.width) this.el.width = this.el.height = px;
    this.redraw();
  }

  aim() {
    if (this.still || this.dragging) return;
    const r = this.el.getBoundingClientRect();
    if (r.bottom < -80 || r.top > innerHeight + 80) return;
    if (this.bars) this.target = 0;
    else if (cursor === null) this.target = clamp(((r.top + r.height / 2) / innerHeight - 0.5) * -26, -MAX_TURN, MAX_TURN);
    else this.target = clamp((cursor - r.left - r.width / 2) / (innerWidth / 2), -1, 1) * CURSOR_TURN;
    wake(this);
  }

  drag(degrees) {
    this.sheet?.load(); // on a slow line it has waited for this
    this.dragging = true;
    this.target = clamp(degrees, -MAX_TURN, MAX_TURN);
    wake(this);
  }
  release() {
    this.dragging = false;
    this.target = 0;
    this.aim();
    wake(this);
  }

  /** Critically damped, so it never overshoots. Returns whether it still moves. */
  step(dt) {
    if (this.still) {
      this.yaw = this.target;
      this.joints = 1;
      this.draw();
      return false;
    }
    if (!this.bars && this.sheet && !this.sheet.ready) return false;
    const parts = Math.ceil(dt / 0.034); // more than one only where frames come slowly
    for (let i = 0; i < parts; i++) {
      this.speed += ((26 * (this.target - this.yaw) - 10.4 * this.speed) * dt) / parts;
      this.yaw += (this.speed * dt) / parts;
    }
    let busy = Math.abs(this.target - this.yaw) > 0.01 || Math.abs(this.speed) > 0.01;
    if (!busy) this.yaw = this.target;
    if (this.large && this.id === "pose" && this.joints < 1) {
      this.joints = Math.min(1, this.joints + dt / 1.7);
      busy = true;
    }
    if (this.bars) {
      this.time += dt;
      busy = true;
    }
    this.draw();
    return busy;
  }

  draw() {
    if (this.id === "me") {
      this.el.style.transform = `perspective(${this.large ? 900 : 260}px) rotateY(${this.yaw * 0.8}deg)`;
      return;
    }
    const { context: c, sheet, front } = this;
    const w = this.el.width;
    c.imageSmoothingQuality = "high";
    if (this.bars && front.ready && !this.dragging && Math.abs(this.yaw) < 0.4) {
      this.drawBars(front.image, w);
      return;
    }
    if (!sheet.ready) {
      c.clearRect(0, 0, w, w);
      if (this.large && front.ready) c.drawImage(front.image, 0, 0, w, w);
      else drawFront(c, this.id, w);
      return;
    }
    const { index, mix } = framesFor(this.yaw);
    const key = `${(index + mix).toFixed(2)} ${this.joints.toFixed(2)} ${this.tone.toFixed(2)}`;
    if (key === this.drawn) return;
    this.drawn = key;
    c.clearRect(0, 0, w, w);
    if (this.large && Math.abs(this.yaw) < 0.02 && front.ready) c.drawImage(front.image, 0, 0, w, w);
    else {
      const cell = sheet.image.width / COLUMNS;
      const show = (i, alpha) => {
        c.globalAlpha = alpha;
        c.drawImage(sheet.image, (i % COLUMNS) * cell, Math.floor(i / COLUMNS) * cell, cell, cell, 0, 0, w, w);
      };
      c.globalCompositeOperation = "lighter";
      show(index, 1 - mix);
      if (mix > 0.004) show(index + 1, mix);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
    if (this.large && this.id === "pose" && this.joints > 0) this.drawJoints(w);
  }

  /** Cut each bar out of the picture, slide its cap and stretch its middle. */
  drawBars(image, w) {
    const c = this.context;
    const g = image.width / w;
    const ease = Math.min(1, this.time / 1.6);
    c.clearRect(0, 0, w, w);
    BARS.forEach((bar, i) => {
      const x0 = i ? Math.round(((BARS[i - 1].x + bar.x) / 2) * w) : 0;
      const x1 = i < BARS.length - 1 ? Math.round(((bar.x + BARS[i + 1].x) / 2) * w) : w;
      const width = x1 - x0;
      const r = bar.radius * w;
      const top = Math.round(bar.top * w - r * 0.6);
      const cap = Math.round(bar.top * w + r * 1.5);
      const low = Math.round(bar.bottom * w - r * 1.5);
      const room = low - cap;
      const down = room < 4 ? 0 : room * bar.swing * ease * (0.5 - 0.5 * Math.cos(this.time * bar.speed));
      c.drawImage(image, x0 * g, low * g, width * g, (w - low) * g, x0, low, width, w - low);
      if (room > 0) c.drawImage(image, x0 * g, cap * g, width * g, room * g, x0, cap + down - 0.5, width, room - down + 1);
      c.drawImage(image, x0 * g, top * g, width * g, (cap - top) * g, x0, top + down, width, cap - top);
    });
    this.drawn = "";
  }

  drawJoints(w) {
    const c = this.context;
    const points = jointsAt(this.yaw).map(([x, y]) => [x * w, y * w]);
    const grow = (i) => {
      const t = clamp(this.joints * 2 - i * 0.075, 0, 1);
      return t * t * (3 - 2 * t);
    };
    c.lineCap = "round";
    // Red, and green once the pose is held well, see lib/eggs/tricks.js.
    const blend = (a, b) => Math.round(a + (b - a) * this.tone);
    c.strokeStyle = `rgb(${blend(216, 38)}, ${blend(50, 166)}, ${blend(74, 112)})`;
    c.fillStyle = "#fff";
    c.lineWidth = w * 0.0055;
    BONES.forEach(([a, b], i) => {
      const t = grow(i);
      if (!t) return;
      const [from, to] = [points[a], points[b]];
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t);
      c.stroke();
    });
    points.forEach(([x, y], i) => {
      const t = grow(i);
      if (!t) return;
      c.beginPath();
      c.arc(x, y, w * 0.0105 * t, 0, 7);
      c.fill();
      c.lineWidth = w * 0.0055 * t;
      c.stroke();
    });
  }
}
