// Press play on the large play button, and the letter plays like a video: the page goes dark, and the
// words light up one after another at the pace of a voice, with a small player at the foot of the window.
//
// The words on the page are never touched, moved or drawn again, so they stay as sharp as they were. A
// veil in the colour of the page lies over all of it instead, and grows thin over each word in its turn.
import "./video.css";
import { capture } from "../capture.js";
import { clamp, mix, pen, running } from "../letters.js";
import { viewOf } from "../objectView.js";
import { found } from "./nest.js";
import { AWAKE, clockFace, cuesFor, DIM, light, wordAt } from "./videoCues.js";

const DARKEN = 0.75; // seconds until the page is dark, and the voice begins
const LIGHTEN = 0.95; // and until it is as before
const SOFTLY = 320; // ms it takes when something else ends it
const REST = 0.6; // seconds after the last word
const STEP = 2; // seconds an arrow key moves
const FIRM = 4.8; // how firmly the page scrolls along; it never overshoots
const EARLY = 0.7; // seconds it sets off before a line is read
const [HIGHEST, PLACE, LOWEST] = [0.13, 0.46, 0.76]; // where a line may be in the window before the page moves, and where it then goes
const PATIENCE = 1.5; // seconds after the visitor's own scrolling before the page may follow again
const OBJECT = { rise: 0.35, hold: 0.9, spoken: AWAKE }; // an object wakes slower than a word, and stays awake longer
const TURN = 17; // degrees it turns
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const smooth = (x) => x * x * (3 - 2 * x);
const rgb = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number);

/**
 * Reads the words off the page, paragraph by paragraph: what each says, and where it and its object are, in the page's own pixels.
 * `part.name` tells whether that part is in ink also when the page is as usual.
 */
function readWords(letter) {
  const range = document.createRange();
  const place = (r) => ({ x: r.left + scrollX, y: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY });
  return [...letter.querySelectorAll(".paragraph > p")].map((p) => {
    const words = [];
    let word = null;
    const open = () => {
      if (!word) words.push((word = { text: "", parts: [], object: null }));
      return word;
    };
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (!node.matches(".object")) continue;
        const [r, em] = [place(node.getBoundingClientRect()), parseFloat(getComputedStyle(node).fontSize)];
        // Its slot is smaller than the picture, which stands taller and has a shadow below.
        open().parts.push({ x: r.x - 0.26 * em, right: r.right + 0.08 * em, y: r.bottom - 1.32 * em, bottom: r.bottom + 0.68 * em, name: true, object: true });
        word.object = node.firstElementChild;
        continue;
      }
      const name = Boolean(node.parentElement.closest("u"));
      for (const { 0: run, index } of node.data.matchAll(/\s+|\S+/g)) {
        if (/^\s/.test(run)) {
          word = null;
          continue;
        }
        open().text += run;
        range.setStart(node, index);
        range.setEnd(node, index + run.length);
        // Two of them if the word is broken over two lines. Slanting letters lean out a little.
        for (const box of range.getClientRects()) {
          const r = place(box);
          const lean = word.parts.at(-1)?.object ? 0 : 1.5; // the object before it keeps all of its shadow
          if (box.width) word.parts.push({ ...r, x: r.x - lean, right: r.right + 1.5, name });
        }
      }
    }
    return words;
  });
}

/** The veil: one canvas over the whole page. It moves with the page, so scrolling costs nothing. */
function hangVeil() {
  const root = document.documentElement;
  const context = pen();
  const { canvas } = context;
  canvas.className = "veil";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const page = getComputedStyle(root).backgroundColor;
  // The words that are not names are written in a quieter colour. In ink under a veil of just the right
  // thickness they look the same, so the change of colour at both ends cannot be seen.
  const [paper, ink, quiet] = [page, getComputedStyle(document.body).color, getComputedStyle(document.querySelector(".view")).color].map(rgb);
  const usual = ink.reduce((sum, c, i) => sum + (quiet[i] - paper[i]) / (c - paper[i]), 0) / 3;
  let around = -1; // how thick it is now, outside the words
  let pieces = [];
  return {
    canvas,
    cover(words) {
      const [w, h] = [root.clientWidth, root.scrollHeight];
      Object.assign(canvas, { width: w, height: h }); // the edges fall between words, so it need not be fine
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
      context.fillStyle = page;
      around = -1;
      pieces = words.flatMap(({ parts, cue }) =>
        parts.map((p) => {
          const [x, y] = [Math.round(p.x), Math.floor(p.y)];
          return { x, y, w: Math.ceil(p.right) - x, h: Math.ceil(p.bottom) - y, cue, usual: p.name ? 1 : usual, look: p.object ? OBJECT : undefined, was: -1 };
        }),
      );
    },
    /** `dark` from 0, the page as usual, to 1. Only what changes is painted. */
    paint(t, dark) {
      const thick = (shown) => Math.round((1 - shown) * 255);
      const fill = (alpha, x, y, w, h) => {
        context.clearRect(x, y, w, h);
        if (!alpha) return;
        context.globalAlpha = alpha / 255;
        context.fillRect(x, y, w, h);
      };
      const outside = thick(mix(1, DIM, dark));
      const all = outside !== around;
      if (all) fill((around = outside), 0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        const alpha = thick(mix(p.usual, light(t, p.cue, p.look), dark));
        if (all || alpha !== p.was) fill((p.was = alpha), p.x, p.y, p.w, p.h);
      }
    },
  };
}

/** The player at the foot of the window. */
function buildPlayer(total, { toggle, seek, hold }) {
  const player = document.createElement("div");
  player.className = "player";
  player.setAttribute("role", "group");
  player.setAttribute("aria-label", "The letter as a video");
  player.innerHTML = `<div>
    <div class="player-line" role="slider" tabindex="0" aria-label="Position" aria-valuemin="0" aria-valuemax="${Math.floor(total)}"><i class="done"></i><i class="head"></i></div>
    <button type="button"><svg viewBox="0 0 14 14" aria-hidden="true"><path class="play" d="M2.6 1.5v11a.8.8 0 0 0 1.2.7l8.8-5.5a.8.8 0 0 0 0-1.4L3.8.8a.8.8 0 0 0-1.2.7z"/><path class="pause" d="M2.9.8h1.7a.8.8 0 0 1 .8.8v10.8a.8.8 0 0 1-.8.8H2.9a.8.8 0 0 1-.8-.8V1.6a.8.8 0 0 1 .8-.8zM9.4.8h1.7a.8.8 0 0 1 .8.8v10.8a.8.8 0 0 1-.8.8H9.4a.8.8 0 0 1-.8-.8V1.6a.8.8 0 0 1 .8-.8z"/></svg></button>
    <span class="player-time" aria-hidden="true"><b>0:00</b> / ${clockFace(total)}</span>
  </div>`;
  const [line, button, done, head, time] = [".player-line", "button", ".done", ".head", "b"].map((s) => player.querySelector(s));
  document.body.append(player);
  button.addEventListener("click", toggle);

  let box = null; // where the line is, while it is held
  const reach = (e) => seek(clamp((e.clientX - box.left) / box.width) * total);
  line.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    box = line.getBoundingClientRect();
    capture(line, e.pointerId);
    line.classList.add("held");
    hold(true);
    reach(e);
  });
  line.addEventListener("pointermove", (e) => box && reach(e));
  const letGo = () => {
    if (!box) return;
    box = null;
    line.classList.remove("held");
    hold(false);
  };
  line.addEventListener("pointerup", letGo);
  line.addEventListener("pointercancel", letGo);

  let second = -1;
  return {
    player,
    show(t) {
      const part = clamp(t / total);
      done.style.transform = `scaleX(${part})`;
      head.style.transform = `translateX(${part * 100}%)`;
      if (Math.floor(Math.max(0, t)) === second) return;
      second = Math.floor(Math.max(0, t));
      time.textContent = clockFace(t);
      line.setAttribute("aria-valuenow", second);
      line.setAttribute("aria-valuetext", `${clockFace(t)} of ${clockFace(total)}`);
    },
    runs(on) {
      player.classList.toggle("runs", on);
      button.setAttribute("aria-label", on ? "Pause" : "Play");
    },
  };
}

/** Lets an object turn once, slowly, and rise a little. Returns what puts it back. */
function wake(object) {
  const view = viewOf(object);
  view?.drag(view.yaw > 0 ? view.yaw - TURN : view.yaw + TURN);
  const timer = setTimeout(() => view?.release(), 520);
  const rise = object.animate({ translate: ["0 0", "0 -0.09em", "0 0"], easing: ["cubic-bezier(0.3, 0, 0.3, 1)", "cubic-bezier(0.4, 0, 0.4, 1)"] }, 1300);
  return () => {
    clearTimeout(timer);
    view?.release();
    rise.cancel();
  };
}

/** Moves the page along with the reading, unless the visitor scrolls. */
function follower(calm) {
  let y = scrollY;
  let speed = 0;
  let aim = null; // where the page is going, if it is
  let free = 0; // seconds until it may follow again, after the visitor has scrolled
  let gone = false; // the visitor has scrolled away from the line being read
  let high = innerHeight;
  let far = 0;
  const placed = (at) => Math.min(far, Math.max(0, at - high * PLACE));
  return {
    measure(foot) {
      high = innerHeight - foot;
      far = document.documentElement.scrollHeight - innerHeight;
    },
    /** The visitor scrolls: it stops at once. */
    yield() {
      aim = null;
      speed = 0;
      free = PATIENCE;
      gone = true;
    },
    /** The page still glides after a flick of the finger. */
    glides: () => gone && (free = PATIENCE),
    /** Follows again, whatever happened before. */
    again: () => (gone = false),
    /** Keeps the line at `at` well in view. Returns whether the page is moving. */
    step(at, dt, held) {
      free = Math.max(0, free - dt);
      if (held) return false;
      if (aim === null) {
        const seen = (at - scrollY) / high;
        const fine = seen > HIGHEST && seen < LOWEST;
        if (gone && fine && !free) gone = false;
        const to = placed(at);
        if (fine || gone || Math.abs(to - scrollY) < 24) return false; // so little is not worth moving for
        [aim, y, speed] = [to, scrollY, 0];
      } else if (at < aim + high * HIGHEST || at > aim + high * LOWEST) aim = placed(at);
      if (calm) y = aim;
      speed += (FIRM * FIRM * (aim - y) - 2 * FIRM * speed) * dt;
      y += speed * dt;
      const there = Math.abs(aim - y) < 0.4 && Math.abs(speed) < 6;
      if (there) y = aim;
      scrollTo({ top: y, behavior: "instant" });
      if (there) aim = null;
      return !there;
    },
  };
}

/**
 * Plays the letter.
 * @param {HTMLElement} ground  the stage with the play button, which works like the one on the player
 * @param {(on: boolean) => void} onChange  hears whether it is playing  @param {() => void} onOver
 */
function playLetter(ground, onChange, onOver) {
  running.finish?.();
  const root = document.documentElement;
  const letter = document.querySelector(".letter");
  const calm = still();
  const paragraphs = readWords(letter);
  let words = paragraphs.flat();
  const { cues, total } = cuesFor(paragraphs.map((words) => words.map((w) => w.text)));
  const focused = document.activeElement;

  let t = -DARKEN;
  let dark = 0; // how far the light is down, 0 to 1
  let playing = true;
  let seeking = false;
  let leaving = false;
  let heard = 0; // seconds really played
  let rested = 0;
  let touched = false; // a finger or a mouse button is down on the page
  let frame = 0;
  let last = 0;
  const awake = new Map(); // the objects that have moved, and what puts them back

  const veil = hangVeil();
  const follow = follower(calm);
  const { player, show, runs } = buildPlayer(total, { toggle, seek, hold });
  const measure = () => {
    words = readWords(letter).flat();
    words.forEach((w, i) => (w.cue = cues[i]));
    veil.cover(words);
    follow.measure(player.offsetHeight);
    veil.paint(t, smooth(dark));
  };

  function kick() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
  function play(on) {
    playing = on;
    runs(on);
    onChange(on);
    if (on) follow.again();
    kick();
  }
  function toggle() {
    const on = leaving || !playing;
    if (on && t >= total) seek(0);
    leaving = false;
    player.classList.add("shown");
    play(on);
  }
  function seek(to) {
    t = Math.min(total, Math.max(0, to));
    rested = 0;
    follow.again();
    kick();
  }
  function hold(on) {
    seeking = on;
    kick();
  }
  /** The light comes back up. */
  function stop() {
    if (leaving) return;
    leaving = true;
    player.classList.remove("shown");
    onChange(false);
    kick();
  }

  const step = (now) => {
    const dt = Math.min(34, Math.max(0, now - last)) / 1000;
    last = now;
    const speaking = playing && !seeking && !leaving;
    if (speaking) {
      const was = t;
      t = Math.min(total, t + dt);
      if (t > 0) heard += t - Math.max(0, was);
      if (t >= total && (rested += dt) > REST) stop();
      const named = calm ? null : words.find((w) => w.object && w.cue.start > was && w.cue.start <= t);
      if (named) {
        awake.get(named.object)?.();
        awake.set(named.object, wake(named.object));
      }
      if (t > total * 0.8 && heard > total * 0.6) found("video");
    }
    dark = clamp(dark + (leaving ? -dt / LIGHTEN : dt / DARKEN));
    const { parts } = words[wordAt(cues, t + EARLY)];
    const moving = !leaving && follow.step((parts[0].y + parts[0].bottom) / 2, dt, touched);
    veil.paint(t, smooth(dark));
    show(t);
    if (leaving && !dark) return finish();
    frame = speaking || moving || leaving || dark < 1 ? requestAnimationFrame(step) : 0;
  };

  // ---- what the visitor does meanwhile
  let pressed = null;
  const mine = (e) => player.contains(e.target) || ground.contains(e.target);
  const down = (e) => {
    if (mine(e) || e.button || e.clientX >= root.clientWidth) return;
    pressed = { x: e.clientX, y: e.clientY };
    touched = true;
  };
  const up = (e) => {
    touched = false;
    // A click elsewhere ends it. Scrolling with a finger or selecting text is not a click.
    if (pressed && e.type === "pointerup" && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8) stop();
    pressed = null;
    kick();
  };
  const scrolls = (e) => !player.contains(e.target) && follow.yield();
  const key = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (SCROLL_KEYS.includes(e.key) && !player.contains(e.target)) return follow.yield();
    const does = { " ": toggle, Escape: stop, ArrowLeft: () => seek(t - STEP), ArrowRight: () => seek(t + STEP) }[e.key];
    if (!does || leaving) return;
    // These are for the player now, not for the button that has the focus or for spelling words.
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "keydown" && !(e.repeat && e.key === " ")) does();
  };
  const width = innerWidth;
  const resized = () => (innerWidth === width ? measure() : finish());
  const listeners = [
    ["pointerdown", down],
    ["pointerup", up],
    ["pointercancel", up],
    ["wheel", scrolls],
    ["touchmove", scrolls],
    ["scroll", follow.glides],
    ["keydown", key],
    ["keyup", key],
    ["resize", resized],
  ];
  listeners.forEach(([type, f]) => addEventListener(type, f, { capture: true, passive: !type.startsWith("key") }));
  // The story may still be unfolding, and the bar of a phone's browser comes and goes.
  let first = true;
  const watch = new ResizeObserver(() => (first ? (first = false) : measure()));
  watch.observe(letter);

  /** Ends it now, and leaves the page as it was. */
  function finish() {
    if (running.finish !== finish) return;
    running.finish = null;
    cancelAnimationFrame(frame);
    watch.disconnect();
    listeners.forEach(([type, f]) => removeEventListener(type, f, { capture: true }));
    awake.forEach((settle) => settle());
    if (player.contains(document.activeElement)) focused?.focus?.({ preventScroll: true });
    root.classList.remove("cinema");
    // Cut short, the light still comes back softly, over a page that is already itself again.
    for (const el of [veil.canvas, player]) {
      if (!dark || calm) el.remove();
      else el.animate({ opacity: [getComputedStyle(el).opacity, 0] }, { duration: SOFTLY, easing: "ease-out", fill: "forwards" }).onfinish = () => el.remove();
    }
    player.inert = true;
    onOver();
  }
  running.finish = finish;

  measure();
  root.classList.add("cinema");
  show(0);
  play(true);
  requestAnimationFrame(() => player.classList.add("shown"));
  return { toggle, finish };
}

/** The large button gives way under the finger, and stays in a little while the video plays. */
function pushButton(object) {
  const [TOUCHED, IN, LATCHED] = [0.55, 13, 0.4];
  const [firm, damping] = [520, 38];
  let depth = 0;
  let speed = 0;
  let touched = false;
  let latched = false;
  let frame = 0;
  let last = 0;
  const step = (now) => {
    const dt = Math.min(34, Math.max(0, now - last)) / 1000 / 4;
    last = now;
    const aim = touched ? TOUCHED : latched ? LATCHED : 0;
    for (let i = 0; i < 4; i++) {
      speed += (firm * (aim - depth) - damping * speed) * dt;
      depth += speed * dt;
    }
    const busy = Math.abs(aim - depth) > 0.002 || Math.abs(speed) > 0.02;
    if (!busy) depth = aim;
    object.style.scale = depth ? 1 - 0.075 * depth : "";
    object.style.translate = depth ? `0 ${depth * 4}px` : "";
    frame = busy ? requestAnimationFrame(step) : 0;
  };
  const go = () => {
    if (still() || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  return {
    touch(on) {
      touched = on;
      go();
    },
    latch(on) {
      latched = on;
      go();
    },
    push() {
      speed += still() ? 0 : IN;
      go();
    },
    leave: () => cancelAnimationFrame(frame),
  };
}

/** Press play, and the letter plays like a video. */
export function video({ ground, object }) {
  const button = pushButton(object);
  let film = null;
  let from = 0;
  return {
    down(e) {
      from = e.clientX;
      button.touch(true);
    },
    move: (e) => Math.abs(e.clientX - from) > 6 && button.touch(false), // it is being turned instead
    up: () => button.touch(false),
    tap() {
      button.push();
      if (film) film.toggle();
      else
        film = playLetter(ground, button.latch, () => {
          film = null;
          button.latch(false);
        });
    },
    leave() {
      film?.finish();
      button.leave();
    },
  };
}
