// Drag the résumé out of the letter and throw it: it folds into a paper plane while already flying,
// crosses the page, blows the letters aside as it passes, and comes home to its place in the text.
import "./plane.css";
import { clamp, pen, running } from "../letters.js";
import { OBJECTS } from "../objects.js";
import { letLoose } from "./flock.js";
import { found } from "./nest.js";
import { fly, landed, launch } from "./planeFlight.js";
import { paintPaper, shadowPainter } from "./planePaper.js";
import { room } from "./sound.js";

const RESUME = '.phrase[href="/resume.pdf"]';
const FAR = 8; // px a press has to travel before it is a drag and not a click
const FLICK = 90; // ms before letting go that say how fast it is thrown
const THROW = { mouse: 380, touch: 280 }; // px/s; slower than this it is only put back
const FOLDING = 0.36; // seconds
const UNFOLDING = 0.42;
const SHOWN = 0.74; // of its bank, so that the wings never vanish edge-on
const SIDE = 350; // px, the small canvas that moves with the paper
const UPRIGHT = Math.PI / 2;
const REST = { climb: 0, roll: 0, leanX: 0.44, leanY: 0.05, bend: 0, z: 0 }; // how the small object stands in the text
const EASE_BACK = 8.5; // how fast blown letters come back, softer than typed ones
const ENOUGH = 8; // letters blown aside before it counts

let paper = null; // the sheet, from the moment it is picked up until it is back
let swallow = false; // the click that follows a drag is not a click

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const shortWay = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Moves one value towards `to` on a spring. `damp` 1 never overshoots, a little less swings like paper. */
function pull(sheet, key, to, firm, dt, damp = 1) {
  const v = (sheet.v[key] ?? 0) + (firm * firm * (to - sheet[key]) - 2 * damp * firm * (sheet.v[key] ?? 0)) * dt;
  sheet.v[key] = v;
  sheet[key] += v * dt;
}

/** Where the small object is in the text, without the lift it gets from being pointed at. */
function measure(picture) {
  const [l, t, r, b] = OBJECTS.cv.box;
  const slot = picture.parentElement.getBoundingClientRect();
  const size = picture.offsetWidth;
  return {
    x: slot.left + picture.offsetLeft + (size * (l + r)) / 2,
    y: slot.top + picture.offsetTop + (size * (t + b)) / 2,
    size: (size * (r - l)) / Math.cos(Math.atan(REST.leanX)),
    picture: size,
  };
}

function pickUp(phrase, pointer) {
  const picture = phrase.querySelector("canvas");
  running.finish?.();
  const home = measure(picture);
  const wide = innerWidth > 700;
  const context = pen();
  const { canvas } = context;
  const sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.height = SIDE * sharp;
  canvas.className = "paper";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { width: `${SIDE}px`, height: `${SIDE}px` });
  const [cx, cy] = [(OBJECTS.cv.box[0] + OBJECTS.cv.box[2]) / 2, (OBJECTS.cv.box[1] + OBJECTS.cv.box[3]) / 2];
  const shadow = shadowPainter(SIDE);

  const sheet = { x: home.x, y: home.y, heading: UPRIGHT, size: home.size, fold: 0, ...REST, v: {} };
  const large = { held: wide ? 60 : 50, flying: wide ? 80 : 60 };
  let frame = 0;
  let last = 0;
  let letGo = false;
  let held = 0; // seconds
  let flock = null;

  const draw = () => {
    const [left, top] = [Math.round(sheet.x - SIDE / 2), Math.round(sheet.y - SIDE / 2)];
    canvas.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(sharp, 0, 0, sharp, (sheet.x - left) * sharp, (sheet.y - top) * sharp);
    const pose = { ...sheet, lean: { x: sheet.leanX, y: sheet.leanY } };
    // Close to its place it is the small object itself, so taking it and putting it back cannot be seen.
    const small = clamp((1.8 - sheet.size / home.size) / 0.75) * clamp(1 - sheet.fold * 5);
    if (small < 1) {
      const high = Math.min(sheet.z, 190);
      const shapes = paintPaper(context, pose);
      context.globalCompositeOperation = "destination-over"; // the shadow goes under what is there
      shadow(context, shapes, high * 0.2, high * 0.4, clamp(high / 20) * (0.36 - high / 1100));
      context.globalCompositeOperation = "source-over";
    }
    if (small > 0) {
      const side = (home.picture * sheet.size) / home.size;
      context.rotate(UPRIGHT - sheet.heading);
      context.globalAlpha = small;
      context.imageSmoothingQuality = "high";
      context.drawImage(picture, -cx * side, -cy * side, side, side);
      context.globalAlpha = 1;
    }
  };

  /** In the hand it hangs from the fingers and swings a little. */
  const hang = (dt) => {
    held += dt;
    const firm = 14 + 20 * clamp(held / 0.16);
    const down = pointer.touch ? -(large.held * 0.75 + 30) : sheet.size * 0.5;
    const lean = UPRIGHT - sheet.heading;
    pull(sheet, "x", pointer.x - Math.sin(lean) * (pointer.touch ? 0 : down), firm, dt);
    pull(sheet, "y", pointer.y + Math.cos(lean) * down, firm, dt);
    const within = (n, most) => most * Math.tanh(n / most);
    const { x: vx = 0, y: vy = 0 } = sheet.v;
    pull(sheet, "heading", UPRIGHT - within(vx * 0.0005, 0.5), 13, dt, 0.5);
    pull(sheet, "leanX", 0.12 + within(vx * 0.0006, 0.6), 12, dt, 0.6);
    pull(sheet, "leanY", 0.1 - within(vy * 0.0006, 0.6), 12, dt, 0.6);
    pull(sheet, "bend", 0.4 + within(Math.hypot(vx, vy) * 0.0009, 0.9), 11, dt, 0.5);
    pull(sheet, "size", large.held, 13, dt);
    pull(sheet, "z", 46, 13, dt);
  };
  const rest = (dt, firm) => {
    for (const key of ["leanX", "leanY", "climb", "roll", "bend"]) pull(sheet, key, REST[key], firm, dt);
    pull(sheet, "heading", UPRIGHT, firm, dt);
  };
  const glideBack = (dt) => {
    for (const key of ["x", "y"]) pull(sheet, key, home[key], 9, dt);
    pull(sheet, "z", 0, 9, dt);
    pull(sheet, "size", home.size, 9, dt);
    rest(dt, 9);
  };
  const isHome = () => Math.hypot(sheet.x - home.x, sheet.y - home.y) < 0.2 && Math.abs(sheet.size - home.size) < 0.15 && Math.abs(sheet.heading - UPRIGHT) < 0.01;
  const still = () => Object.values(sheet.v).every((v) => Math.abs(v) < 0.02);

  const step = (now) => {
    const dt = Math.min(last ? now - last : 16, 34) / 4000;
    last = now;
    for (let i = 0; i < 4; i++) (letGo ? glideBack : hang)(dt);
    draw();
    if (letGo && isHome()) return putBack();
    // Held still, there is nothing to draw until the hand moves again.
    frame = !letGo && still() ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
    if (frame || flock) return;
    last = 0;
    frame = requestAnimationFrame(step);
  };

  const root = document.documentElement;
  const onScroll = () => {
    if (flock) return;
    Object.assign(home, measure(picture));
    wake();
  };
  const cancel = () => running.finish?.();
  const onKey = (e) => e.key === "Escape" && cancel();
  function putBack() {
    cancelAnimationFrame(frame);
    canvas.remove();
    root.classList.remove("throwing", "held");
    // The real one is there at once. It would fade in otherwise, and that shows as a blink.
    requestAnimationFrame(() => requestAnimationFrame(() => (picture.style.transition = "")));
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", cancel);
    removeEventListener("keydown", onKey);
    if (!flock) running.finish = null;
    paper = null;
  }
  running.finish = putBack;
  picture.style.transition = "none";
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", cancel);
  addEventListener("keydown", onKey);
  getSelection()?.removeAllRanges();
  draw();
  document.body.append(canvas);
  root.classList.add("throwing", "held");
  wake();

  /** Folds and flies, and takes the page's letters along in its wake. */
  const throwIt = (vx, vy) => {
    cancelAnimationFrame(frame);
    running.finish = null; // it goes on; only the page is taken over from here
    picture.style.display = "none"; // the résumé itself is not one of the things that are lifted off
    root.classList.add("lifting");
    flock = letLoose("blown", true, true);
    root.classList.remove("lifting");
    picture.style.display = "";
    const letter = document.querySelector(".letter");
    const [area, end] = [letter.getBoundingClientRect(), letter.lastElementChild.getBoundingClientRect()];
    const text = { left: area.left, right: area.right, top: Math.max(40, area.top), bottom: Math.min(flock.h - 40, end.top) };
    const plane = launch({ x: sheet.x, y: sheet.y, z: sheet.z, vx, vy }, home, flock, text);
    const hush = whoosh(plane);
    const blow = blower(flock, plane, sheet, large.flying);
    let back = false;

    flock.tick = (dt) => {
      if (back) return;
      fly(plane, dt);
      Object.assign(sheet, { x: plane.x, y: plane.y, z: plane.z });
      sheet.v.heading ??= 0;
      if (!plane.settling) {
        sheet.fold = Math.min(1, sheet.fold + dt / FOLDING);
        const flat = 1 - clamp(sheet.fold * 2);
        // The nose turns to where it is going; on screen y points down, so the angle is the other way.
        const to = sheet.heading + shortWay(-plane.heading - sheet.heading);
        pull(sheet, "heading", to, 19, dt);
        pull(sheet, "climb", plane.climb + 0.1, 14, dt);
        pull(sheet, "roll", plane.bank * SHOWN, 18, dt);
        pull(sheet, "leanX", 0, 12, dt);
        pull(sheet, "leanY", 0.42, 12, dt);
        pull(sheet, "size", large.flying * (1 + plane.z / 1000), 9, dt);
        sheet.bend *= flat;
      } else {
        if (plane.settling > 0.2) sheet.fold = Math.max(0, sheet.fold - dt / UNFOLDING);
        sheet.heading = UPRIGHT + shortWay(sheet.heading - UPRIGHT);
        const firm = 3 + 9 * clamp(plane.settling / 0.5);
        if (plane.settling < 0.24) {
          pull(sheet, "heading", sheet.heading + shortWay(-plane.heading - sheet.heading), 19, dt);
          pull(sheet, "climb", plane.climb, 14, dt);
          pull(sheet, "roll", plane.bank * SHOWN, 14, dt);
        } else rest(dt, firm);
        pull(sheet, "size", home.size, 2 + 10 * clamp((plane.settling - 0.1) / 0.7), dt);
      }
      if (landed(plane) && !sheet.fold && isHome()) {
        back = true;
        Object.assign(sheet, REST, { x: home.x, y: home.y, size: home.size, heading: UPRIGHT });
      }
    };
    flock.move = blow;
    flock.paint = (context, sharp, strength) => strength === 1 && draw();
    flock.still = () => back && flock.letters.every((l) => !l.stirred);
    flock.home(() => {
      hush();
      putBack();
    });
  };

  return {
    move: (x, y) => {
      Object.assign(pointer, { x, y });
      wake();
    },
    /** Lets go, with the speed of the hand. */
    release: (vx, vy) => {
      root.classList.remove("held");
      const enough = THROW[pointer.touch ? "touch" : "mouse"];
      if (Math.hypot(vx, vy) > enough) return throwIt(vx, vy);
      letGo = true;
      wake();
    },
  };
}

/**
 * The wake. Air is pushed out beside the wings and dragged along behind, and curls at each wing tip. It
 * is strongest just behind the plane and gone a hand's breadth away.
 */
function blower(flock, plane, sheet, size) {
  const reach = size * 1.15;
  const push = 17 * plane.cruise;
  const chance = (i, n) => (i * n) % 1; // even, but never regular
  flock.letters.forEach((l, i) => {
    l.light = { letter: 0.8 + 0.4 * chance(i, 0.618034), line: 0.7 }[l.kind] ?? 0.55;
    l.firm = EASE_BACK * (0.85 + 0.3 * chance(i, 0.754878));
    l.turns = (chance(i, 0.56984) - 0.5) * 2;
    l.spin = 0;
  });
  let blown = 0;
  return (l, dt) => {
    const [dx, dy] = [l.x - plane.x, l.y - plane.y];
    let near = 0;
    if (Math.abs(dx) < reach * 2.4 && Math.abs(dy) < reach * 2.4) {
      const [fx, fy] = [Math.cos(plane.heading), Math.sin(plane.heading)];
      const along = dx * fx + dy * fy;
      const across = dy * fx - dx * fy;
      near = Math.exp(-(((along + reach * 0.45) / (reach * 0.95)) ** 2) - (across / (reach * 0.8)) ** 2);
      near *= sheet.fold * clamp(plane.speed / plane.cruise - 0.12) * clamp(1.35 - plane.z / 420);
      if (near > 0.004) {
        const side = Math.tanh(across / (reach * 0.22));
        const tip = across - Math.sign(across) * reach * 0.42;
        const round = Math.hypot(tip, along + reach * 0.3) + reach * 0.2;
        // Outwards, along, and around the tip of the nearer wing.
        const out = side - (0.7 * Math.sign(across) * (along + reach * 0.3)) / round;
        const on = 0.35 + (0.7 * Math.sign(across) * tip) / round;
        const force = push * near * l.light * dt;
        l.v.x += (fx * on - fy * out) * force;
        l.v.y += (fy * on + fx * out) * force;
        l.spin += (l.turns * 70 + side * 30) * near * l.light * dt;
        l.stirred = true;
      }
    }
    if (!l.stirred) return true;
    const [ox, oy] = [l.x - l.home.x, l.y - l.home.y];
    l.v.x -= (l.firm * l.firm * ox + 2 * l.firm * l.v.x) * dt;
    l.v.y -= (l.firm * l.firm * oy + 2 * l.firm * l.v.y) * dt;
    l.spin -= (l.firm * l.firm * l.tilt + 2 * l.firm * l.spin) * dt;
    l.x += l.v.x * dt;
    l.y += l.v.y * dt;
    l.tilt += l.spin * dt;
    l.to.tilt = l.tilt;
    const off = Math.hypot(ox, oy);
    l.to.size = 1 + Math.min(0.2, off / 260); // lifted off the page, it is a little nearer
    if (off > 6 && !l.counted) {
      l.counted = true;
      if (++blown === ENOUGH) found("plane");
    }
    if (near < 0.004 && off < 0.12 && Math.hypot(l.v.x, l.v.y) < 2 && Math.abs(l.tilt) < 0.004) {
      Object.assign(l, { x: l.home.x, y: l.home.y, tilt: 0, spin: 0, stirred: false });
      l.to.tilt = 0;
      l.to.size = 1;
    }
    return true;
  };
}

/** Air over paper: a breath of filtered noise, for as long as the first sweep lasts. Returns what stops it. */
function whoosh(plane) {
  try {
    const { context, out } = room();
    const now = context.currentTime;
    const noise = context.createBufferSource();
    const buffer = context.createBuffer(1, context.sampleRate * 1.6, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(420, now);
    band.frequency.exponentialRampToValueAtTime(1100 + (300 * plane.speed) / plane.cruise, now + 0.22);
    band.frequency.exponentialRampToValueAtTime(320, now + 1.5);
    const level = context.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(0.11, now + 0.16);
    level.gain.setTargetAtTime(0, now + 0.3, 0.32);
    noise.connect(band).connect(level).connect(out);
    noise.start(now);
    noise.stop(now + 1.6);
    return () => {
      level.gain.cancelScheduledValues(context.currentTime);
      level.gain.setTargetAtTime(0, context.currentTime, 0.03);
    };
  } catch {
    return () => {}; // no sound here; it flies just the same
  }
}

/** How fast the hand was at the end of its trail, in px/s. On a slow screen the places may lie far apart. */
export function speedOf(trail) {
  const end = trail.at(-1);
  const recent = trail.findIndex((p) => end.time - p.time < FLICK);
  const from = trail[Math.min(recent, Math.max(0, trail.length - 3))];
  const time = Math.max(16, end.time - from.time) / 1000;
  return { x: (end.x - from.x) / time, y: (end.y - from.y) / time };
}

/** Drag the résumé and throw it: it folds into a paper plane. A click still opens it. */
export function listenToThrowing() {
  let press = null; // where a press on the résumé began, and the last places of the hand

  const down = (e) => {
    swallow = false;
    press = null;
    const phrase = e.target.closest?.(RESUME);
    if (!phrase || e.button || !e.isPrimary || paper || running.finish || calm()) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // A finger on the words scrolls as everywhere; only the small sheet itself can be taken.
    const touch = e.pointerType !== "mouse";
    if (touch && !e.target.closest(".object")) return;
    press = { id: e.pointerId, phrase, touch, x: e.clientX, y: e.clientY, trail: [] };
    addEventListener("pointermove", move);
  };
  const move = (e) => {
    if (e.pointerId !== press?.id) return;
    const { clientX: x, clientY: y, timeStamp: time } = e;
    press.trail = [...press.trail.slice(-15), { x, y, time }];
    if (press.touch === false && !e.buttons) return up(e); // let go where nobody could see it
    if (press.taken) return press.taken === paper && paper.move(x, y);
    if (Math.hypot(x - press.x, y - press.y) < FAR) return;
    swallow = true;
    paper = pickUp(press.phrase, { x, y, touch: press.touch });
    press.taken = paper;
    try {
      press.phrase.setPointerCapture(press.id); // so that it is still ours outside the window
    } catch {
      // The pointer may be gone already.
    }
  };
  const up = (e) => {
    removeEventListener("pointermove", move);
    if (press?.taken) setTimeout(() => (swallow = false), 60); // the click, if there is one, comes at once
    if (press?.taken && press.taken === paper) {
      const now = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      const { x, y } = e.type === "pointerup" ? speedOf([...press.trail, now]) : { x: 0, y: 0 };
      paper.release(x, y);
    }
    press = null;
  };
  addEventListener("pointerdown", down);
  for (const kind of ["pointerup", "pointercancel"]) addEventListener(kind, (e) => e.pointerId === press?.id && up(e));
  addEventListener("blur", (e) => press && up(e));
  addEventListener(
    "click",
    (e) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  // The browser's own dragging of links and pictures would take over, and a held drag would select text.
  addEventListener("dragstart", (e) => press && e.preventDefault());
  addEventListener("selectstart", (e) => press && e.preventDefault());
  addEventListener("contextmenu", (e) => press?.taken && e.preventDefault());
}
