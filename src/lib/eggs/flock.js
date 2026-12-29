// The page, let loose: each letter, and if asked each object, icon and line, hangs on a spring and can
// be sent anywhere and called back. Typed words, the held logo and the shaken page are built on this.
import { clamp, HANDOVER, pen, printer, running } from "../letters.js";
import { piecesOf } from "../pieces.js";

const PULL = 13; // how firmly a letter goes where it is sent; it never overshoots

/**
 * Takes the letters off the page.
 * @param {string} mood  a class for <html> while they are loose, see index.css
 * @param {boolean} [everything]  also the objects, icons and lines  @param {boolean} [logo]  and the logo
 * @returns the flock. Set `move(letter, dt)` to steer; it may change `to` or `v`, or return true if it
 *   moved the letter itself. Set `paint(context, sharp)` to draw something of your own on top.
 *   `late` counts the frames that came too late, to leave out what is not needed.
 */
export function letLoose(mood, everything = false, logo = false) {
  running.finish?.();
  const root = document.documentElement;
  const page = document.querySelector(".page");
  const [w, h, dpr] = [root.clientWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)];
  const printLarge = printer(dpr, 5);
  const birth = (l) => ({ v: { x: 0, y: 0 }, x: l.home.x, y: l.home.y, size: 1, alpha: 1, tilt: 0, large: 0, to: { ...l.home, size: 1, alpha: 1, tilt: 0, large: 0 }, ...l });
  const letters = piecesOf(page, logo)
    .filter((p) => everything || p.kind === "letter")
    .map(({ x, y, picture, ...p }) => birth({ ...p, home: { x, y }, print: picture }));

  const context = pen();
  const { canvas } = context;
  let sharp = dpr;
  canvas.width = w * sharp;
  canvas.height = h * sharp;
  canvas.className = "morph";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: 0, top: `${scrollY}px` });
  document.body.append(canvas);
  page.classList.add("morphing");
  root.classList.add(mood);

  const flock = { letters, w, h, birth, printLarge, late: 0, move: null, paint: null, still: null, home };
  let frame = 0;
  let last = 0;
  let late = 0;
  let going = null; // what to do once everything is home
  let landing = 0;

  function home(then = () => {}) {
    going = then;
    for (const l of letters) l.to = { ...l.home, size: 1, alpha: l.guest ? 0 : 1, tilt: 0, large: 0 };
  }
  const land = () => {
    page.classList.add("landing");
    page.classList.remove("morphing");
    root.classList.remove(mood);
    if (everything) root.classList.add("handing"); // the real things take over at once, without fading in
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        page.classList.remove("landing");
        root.classList.remove("handing");
      }),
    );
  };
  const end = () => {
    cancelAnimationFrame(frame);
    if (!landing) land();
    canvas.remove();
    running.finish = null;
    removeEventListener("scroll", end);
    removeEventListener("resize", end);
    going?.();
    flock.over = true;
  };
  running.finish = end;
  addEventListener("scroll", end, { passive: true });
  addEventListener("resize", end);

  const spring = (l, dt) => {
    for (const axis of ["x", "y"]) {
      l.v[axis] += (PULL * PULL * (l.to[axis] - l[axis]) - 2 * PULL * l.v[axis]) * dt;
      l[axis] += l.v[axis] * dt;
    }
  };
  const put = (picture, l, alpha) => {
    if (alpha < 0.01 || l.x < -40 || l.y < -40 || l.x > w + 40 || l.y > h + 40) return;
    context.globalAlpha = alpha;
    const [c, s] = [Math.cos(l.tilt) * l.size * sharp, Math.sin(l.tilt) * l.size * sharp];
    context.setTransform(c, s, -s, c, l.x * sharp, l.y * sharp);
    context.drawImage(picture.canvas, -picture.w / 2, -picture.h / 2, picture.w, picture.h);
  };

  const draw = (now) => {
    const passed = last ? now - last : 16;
    last = now;
    if (passed > 24) flock.late = ++late;
    if (passed > 24 && late === 6 && sharp > 1) {
      sharp = 1;
      canvas.width = w;
      canvas.height = h;
    }
    // Small, even steps keep the springs steady whatever the screen's pace.
    const steps = 2;
    const dt = Math.min(passed, 34) / 1000 / steps;
    let restless = 0;
    for (let i = 0; i < steps; i++) flock.tick?.(dt);
    const blend = 1 - Math.exp(-12 * dt * steps);
    for (const l of letters) {
      for (let i = 0; i < steps; i++) if (!flock.move?.(l, dt)) spring(l, dt);
      for (const k of ["size", "alpha", "tilt", "large"]) l[k] += (l.to[k] - l[k]) * blend;
      if (going) restless = Math.max(restless, Math.abs(l.x - l.to.x), Math.abs(l.y - l.to.y), Math.abs(l.alpha - l.to.alpha) * 20, Math.abs(l.size - l.to.size) * 30);
    }

    if (going && restless < 0.4 && (flock.still?.() ?? true) && !landing) {
      landing = now;
      land();
    }
    const strength = landing ? 1 - clamp((now - landing) / HANDOVER) : 1;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    flock.under?.(context, sharp, put);
    for (const l of letters) {
      if (l.large < 0.99) put(l.print, l, l.alpha * (1 - l.large) * strength);
      if (l.large > 0.01) put(l.big, l, l.alpha * l.large * strength);
    }
    flock.paint?.(context, sharp, strength);
    if (landing && strength <= 0) end();
    else frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  // Until the first frame the canvas is empty, so draw where everything is now.
  for (const l of letters) put(l.print, l, 1);
  return flock;
}
