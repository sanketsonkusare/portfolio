// Drag across the GitHub graph and every day plays a note, busier days higher. The squares lie on something
// like a stretched cloth: a played day is pushed up from below, and the days around it feel it.
import "./piano.css";
import { capture } from "../capture.js";
import { running } from "../letters.js";
import { found } from "./nest.js";
import { crossed, dayLine, month, REST, STEPS, thin, tune, weekNotes } from "./pianoNotes.js";
import { APART, decay, instrument } from "./pianoSound.js";
import { room } from "./sound.js";

const GAP = APART * 1000; // ms
const AHEAD = 60; // ms a note may come late, to keep its distance from the one before
const HOLD = 220; // ms a finger rests on a day before it plays instead of scrolls
const SLIP = 8; // px it may move meanwhile
const ENOUGH = 12; // different days for the egg
const YEAR = 12000; // ms the whole year takes, after a double click

// The cloth. Times are in seconds, heights in lifts of one played day.
const PULL = 150; // how firmly a square is held in its place
const TIE = 400; // and how firmly it is tied to each of its neighbours
const DRAG = 16;
const PUSH = 66; // the speed a played day starts with
const RISE = 2.1; // how far up one lift is, in units of the drawing
const GROW = 0.2; // and how much larger the square looks

const CAPTION = 1100; // ms the last day stays below the graph
const FADE = 400; // ms until the total is back, see piano.css

let keys = null; // the instrument, one for the page

/**
 * Drag across the days to play them.
 * @param {SVGSVGElement} svg  @param {HTMLElement} scroller  what it scrolls in
 * @param {{ date: string, count: number }[]} days  one for each square, in the same order
 * @returns {() => void} what undoes it
 */
export function piano(svg, scroller, days) {
  const squares = [...svg.querySelectorAll("rect")];
  const foot = scroller.parentElement.querySelector(".activity-foot");
  if (!foot || squares.length !== days.length || days.length < 7) return () => {};
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // The grid as it is drawn, see GitHubActivity.jsx.
  const places = squares.map((s) => ({ x: Number(s.getAttribute("x")), y: Number(s.getAttribute("y")) }));
  const side = Number(squares[0].getAttribute("width"));
  const left = Math.min(...places.map((p) => p.x));
  const top = Math.min(...places.map((p) => p.y));
  const spacing = (Math.max(...places.map((p) => p.y)) - top) / 6;
  const stepOf = tune(days);
  const cells = places.map(({ x, y }, i) => {
    const [col, row] = [Math.round((x - left) / spacing), Math.round((y - top) / spacing)];
    return { i, col, row, x: x + side / 2, y: y + side / 2, step: stepOf(days[i].count), high: 0, v: 0, light: 0, fade: 1, away: false };
  });
  const grid = new Map(cells.map((c) => [c.col * 7 + c.row, c]));
  const cellAt = (col, row) => (row < 0 || row > 6 ? undefined : grid.get(col * 7 + row));
  for (const c of cells) c.near = [cellAt(c.col - 1, c.row), cellAt(c.col + 1, c.row), cellAt(c.col, c.row - 1), cellAt(c.col, c.row + 1)].filter(Boolean);
  const columns = cells.at(-1).col + 1;
  const heard = new Set(); // days played so far

  let stage = null; // the canvas and all that is only there while something sounds
  let frame = 0;
  let last = 0;
  let quiet = 0; // ms since the last note
  let pointer = null; // where it is, in squares, while it plays
  let box = null; // where the graph is on screen
  let waiting = []; // crossed, but not heard yet
  let free = 0; // when the next note may sound
  let year = null; // when the whole year began to play, and how far it is

  const where = (e) => {
    box ??= svg.getBoundingClientRect();
    const scale = svg.viewBox.baseVal.width / box.width;
    const gap = (spacing - side) / 2;
    return { x: ((e.clientX - box.left) * scale - left + gap) / spacing, y: ((e.clientY - box.top) * scale - top + gap) / spacing };
  };
  const under = (p) => cellAt(Math.floor(p.x), Math.floor(p.y));

  /* ---- the picture */

  const paints = () => {
    const css = getComputedStyle(scroller.parentElement);
    stage.theme = document.documentElement.dataset.theme;
    stage.levels = [0, 1, 2, 3, 4].map((n) => css.getPropertyValue(`--c${n}`));
    stage.glow = css.getPropertyValue("--glow");
    stage.lit = css.getPropertyValue("--lit");
  };
  function setStage() {
    box = svg.getBoundingClientRect();
    const around = scroller.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 3);
    // The canvas starts on a whole pixel and stays inside the drawing, so it is sharp and adds nothing to scroll.
    const [x, y] = [Math.ceil(box.left * dpr) / dpr, Math.ceil(box.top * dpr) / dpr];
    const canvas = document.createElement("canvas");
    canvas.className = "piano-light";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = Math.floor((box.right - x) * dpr);
    canvas.height = Math.floor((box.bottom - y) * dpr);
    Object.assign(canvas.style, {
      left: `${x - around.left + scroller.scrollLeft}px`,
      top: `${y - around.top + scroller.scrollTop}px`,
      width: `${canvas.width / dpr}px`,
      height: `${canvas.height / dpr}px`,
    });
    scroller.append(canvas);
    const caption = document.createElement("span");
    caption.className = "piano-day";
    caption.setAttribute("aria-hidden", "true");
    foot.append(caption);
    const shape = new Path2D();
    shape.roundRect(-side / 2, -side / 2, side, side, Number(squares[0].getAttribute("rx")));
    stage = {
      canvas,
      caption,
      shape,
      context: canvas.getContext("2d"),
      scale: (box.width / svg.viewBox.baseVal.width) * dpr,
      dx: (box.left - x) * dpr,
      dy: (box.top - y) * dpr,
      width: svg.viewBox.baseVal.width,
    };
    paints();
    running.finish = finish;
    addEventListener("resize", resized);
    addEventListener("scroll", moved, { passive: true, capture: true });
    addEventListener("keydown", escape);
    addEventListener("visibilitychange", finish);
  }
  function strikeStage() {
    if (!stage) return;
    cancelAnimationFrame(frame);
    frame = 0;
    stage.canvas.remove();
    stage.caption.remove();
    delete foot.dataset.played;
    for (const c of cells) {
      if (c.away) squares[c.i].removeAttribute("opacity");
      Object.assign(c, { high: 0, v: 0, light: 0, away: false });
    }
    stage = null;
    if (running.finish === finish) running.finish = null;
    removeEventListener("resize", resized);
    removeEventListener("scroll", moved, { capture: true });
    removeEventListener("keydown", escape);
    removeEventListener("visibilitychange", finish);
  }
  /** Ends it at once. */
  function finish() {
    keys?.hush();
    pointer = null;
    year = null;
    waiting = [];
    strikeStage();
  }
  const moved = () => (box = null);
  // On phones the bar of the browser comes and goes, which changes only the height.
  const resized = () => {
    const was = box?.width;
    box = null;
    if (was !== svg.getBoundingClientRect().width) finish();
  };
  const escape = (e) => e.key === "Escape" && finish();

  /** One small step of the cloth. */
  const sway = (dt) => {
    for (const c of cells) {
      let force = -PULL * c.high - DRAG * c.v;
      for (const n of c.near) force += TIE * (n.high - c.high);
      c.v += force * dt;
    }
    for (const c of cells) c.high += c.v * dt;
  };
  const paint = () => {
    const { context, canvas, shape, scale, dx, dy, width } = stage;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    let busy = false;
    for (const c of cells) {
      const moves = Math.abs(c.high) > 0.012 || Math.abs(c.v) > 0.3;
      const light = Math.max(c.light, Math.min(0.2, Math.max(0, c.high) * 0.55));
      if (moves || light > 0.012) busy = true;
      else if (!c.away) continue;
      if (!c.away) {
        // From now on the canvas shows this square, until everything is at rest.
        c.away = true;
        squares[c.i].setAttribute("opacity", "0");
      }
      const size = 1 + GROW * Math.min(1.1, c.high);
      const x = Math.min(c.x, width - (side / 2) * size);
      context.setTransform(scale * size, 0, 0, scale * size, x * scale + dx, (c.y - RISE * c.high) * scale + dy);
      context.globalAlpha = 1;
      context.fillStyle = stage.levels[days[c.i].level];
      context.fill(shape);
      if (light < 0.012) continue;
      // It dies away through the blue of the graph, not through grey.
      context.globalAlpha = Math.min(1, light * 1.1);
      context.fillStyle = stage.glow;
      context.fill(shape);
      context.globalAlpha = light * light;
      context.fillStyle = stage.lit;
      context.fill(shape);
    }
    return busy;
  };
  const draw = (now) => {
    const passed = Math.min(last ? now - last : 16, 34);
    last = now;
    quiet += passed;
    if (stage.theme !== document.documentElement.dataset.theme) paints();
    if (year) playOn();
    sound();
    if (!still.matches) for (let i = 0; i < 4; i++) sway(passed / 4000);
    for (const c of cells) c.light *= Math.exp(-passed / 1000 / c.fade);
    const busy = paint();
    const playing = pointer || year;
    if (!playing && quiet > CAPTION) foot.dataset.played = "before";
    if (busy || waiting.length || year || (!playing && quiet < CAPTION + FADE)) frame = requestAnimationFrame(draw);
    else {
      frame = 0;
      if (!playing) strikeStage();
    }
  };
  const wake = () => {
    if (frame || !stage) return;
    last = 0;
    frame = requestAnimationFrame(draw);
  };

  /* ---- playing */

  /** Pushes a day up and lights it. */
  const lift = (c, strength = 1) => {
    if (!still.matches) c.v += PUSH * strength * (c.step === REST ? 0.55 : 1) * (1 - Math.min(0.8, Math.max(0, c.high) * 0.6));
    const light = (c.step === REST ? 0.26 : 0.92) * strength;
    if (light < c.light) return;
    c.light = light;
    // The light rings about as long as the ear follows the note.
    c.fade = c.step === REST ? 0.14 : decay(c.step) * 0.62;
  };
  const say = (text) => {
    stage.caption.textContent = text;
    foot.dataset.played = "now";
    quiet = 0;
  };
  const strike = (c, wait, softer = 1) => {
    const force = (0.56 + (0.24 * Math.max(0, c.step)) / (STEPS - 1) + (Math.random() - 0.5) * 0.14) * softer;
    keys.strike(c.step, { side: columns > 1 ? (c.col / (columns - 1)) * 2 - 1 : 0, force, wait: wait / 1000 });
    heard.add(c.i);
    if (heard.size >= ENOUGH) found("piano");
  };
  /** Plays what was crossed. When there is more than the ear can follow, only the best of it. */
  function sound() {
    if (!waiting.length) return;
    const now = performance.now();
    const start = Math.max(now, free);
    const fits = Math.floor((now + AHEAD - start) / GAP) + 1;
    if (fits < 1) return;
    const notes = thin(waiting, fits);
    const hurried = waiting.length > 1 || start > now;
    waiting = [];
    notes.forEach((c, n) => strike(c, start + n * GAP - now, hurried ? 0.74 : 1));
    free = start + notes.length * GAP;
  }
  const touch = (list) => {
    if (!list.length) return;
    const softer = list.length > 3 ? 0.8 : 1;
    for (const c of list) lift(c, softer);
    waiting.push(...list);
    say(dayLine(days[list.at(-1).i]));
    sound();
    wake();
  };

  /** Takes the graph, unless something else is moving on the page. */
  const begin = () => {
    if (running.finish && running.finish !== finish) return false;
    year = null;
    keys ??= instrument(room());
    room(); // wakes the sound, should the browser have put it to sleep
    if (!stage) setStage();
    return true;
  };
  const press = (e) => {
    box = null;
    const at = where(e);
    const cell = under(at);
    if (!cell || !begin()) return false;
    pointer = at;
    touch([cell]);
    return true;
  };
  const move = (e) => {
    const to = where(e);
    const way = crossed(pointer, to).map((s) => cellAt(s.col, s.row));
    pointer = to;
    touch(way.filter(Boolean));
  };
  const letGo = () => {
    if (!pointer) return;
    pointer = null;
    quiet = Math.min(quiet, CAPTION - 400);
    wake();
  };

  /** The whole year as one piece, a week at a time. */
  function playOn() {
    const beat = YEAR / columns;
    const now = performance.now();
    while (year && now >= year.from + year.week * beat) {
      const week = cells.filter((c) => c.col === year.week);
      const [first, answer] = weekNotes(week);
      for (const c of week) if (c.step !== REST || c === first) lift(c, c === first ? 1 : 0.5);
      strike(first, 0);
      if (answer) strike(answer, beat / 2, 0.6);
      say(month(days[first.i].date));
      if (++year.week === columns) year = null;
    }
  }
  const playYear = () => {
    if (!begin()) return;
    year = { from: performance.now() + 380, week: 0 };
    wake();
  };

  /* ---- the mouse plays at once, a finger only after it has rested */

  let mouse = false;
  const down = (e) => {
    mouse = e.pointerType !== "touch";
    if (!mouse || e.button || e.ctrlKey || !press(e)) return;
    e.stopPropagation(); // or the page takes it for a grip to shake it by, see shake.js
    capture(svg, e.pointerId);
  };
  const drag = (e) => mouse && pointer && move(e);
  const up = () => mouse && letGo();
  const noSelection = (e) => pointer && e.preventDefault();
  const twice = () => mouse && playYear();

  let finger = null;
  let timer = 0;
  const touches = (e) => [...e.changedTouches].find((t) => t.identifier === finger?.id);
  const forget = () => {
    clearTimeout(timer);
    finger = null;
  };
  const fingerDown = (e) => {
    // A second finger means zooming, unless the first one already plays.
    if (finger?.plays) return;
    forget();
    if (e.touches.length > 1) return;
    const t = e.changedTouches[0];
    finger = { id: t.identifier, clientX: t.clientX, clientY: t.clientY, plays: false };
    timer = setTimeout(() => {
      if (press(finger)) finger.plays = true;
      else forget();
    }, HOLD);
  };
  const fingerMove = (e) => {
    const t = touches(e);
    if (!t) return;
    if (finger.plays) {
      if (e.cancelable) e.preventDefault();
      if (pointer) move(t);
    } else if (Math.hypot(t.clientX - finger.clientX, t.clientY - finger.clientY) > SLIP) forget();
  };
  const fingerUp = (e) => {
    if (!touches(e)) return;
    // A tap plays when the finger leaves, which is also when an iPhone allows sound to start.
    if (!finger.plays && e.type === "touchend") press(finger);
    else if (keys) room();
    forget();
    letGo();
  };
  const noMenu = (e) => finger && e.preventDefault();

  const listeners = [
    [svg, "pointerdown", down],
    [svg, "pointermove", drag],
    [svg, "pointerup", up],
    [svg, "pointercancel", up],
    [svg, "mousedown", noSelection],
    [svg, "dblclick", twice],
    [svg, "touchstart", fingerDown, { passive: true }],
    [svg, "touchmove", fingerMove, { passive: false }],
    [svg, "touchend", fingerUp],
    [svg, "touchcancel", fingerUp],
    [svg, "contextmenu", noMenu],
    [window, "blur", letGo],
  ];
  for (const [on, kind, does, how] of listeners) on.addEventListener(kind, does, how);
  return () => {
    for (const [on, kind, does, how] of listeners) on.removeEventListener(kind, does, how);
    forget();
    finish();
  };
}
