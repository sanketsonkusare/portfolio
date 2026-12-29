// What the large objects do besides turning. Each gets the stage it stands on and answers to the pointer.
import noteFont from "../../assets/fonts/caveat-note.woff2";
import { clamp, mix } from "../letters.js";
import { extra, large } from "../pictures.js";
import { blow, KEYS, NAMES, rest } from "./flute.js";
import { found } from "./nest.js";

const REPS = 12;
const WEIGHT = 2300; // px/s², how fast the dumbbell comes down

/** Tap the dumbbell to lift it. A full set earns the medal. */
function dumbbell({ object, say, win }) {
  let count = 0;
  let y = 0;
  let speed = 0;
  let frame = 0;
  let last = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const done = () => {
    win();
    found("reps");
  };
  const fall = (now) => {
    const dt = Math.min(34, now - last) / 1000;
    last = now;
    speed += WEIGHT * dt;
    y += speed * dt;
    if (y >= 0) y = speed = 0;
    object.style.translate = `0 ${y}px`;
    object.style.rotate = `${y * 0.09}deg`;
    frame = y < 0 ? requestAnimationFrame(fall) : 0;
    if (!frame && count === REPS) setTimeout(done, 260);
  };
  return {
    tap() {
      if (count >= REPS) return;
      count++;
      if (count === 6) large("medal"); // so that it is there in time
      say(count === REPS - 2 ? `${count}, two more` : count === REPS - 1 ? `${count}, last one` : String(count));
      if (still) {
        if (count === REPS) setTimeout(done, 260);
        return;
      }
      speed = -Math.sqrt(2 * WEIGHT * Math.max(6, 40 + y)); // however high it is, it never flies off
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(fall);
      }
    },
    leave: () => cancelAnimationFrame(frame),
  };
}

/** The flute on the page, if there is one, so that the keyboard can reach it. */
export const onStage = { flute: null };

/** Press the flute to play: further right is higher. The keys A to K play it too. */
function flute({ ground, say, view }) {
  let hideName = 0;
  let played = 0;
  const play = (i) => {
    if (++played === 3) found("flute");
    clearTimeout(hideName);
    blow(i);
    say(NAMES[i]);
    view.drag((i / (KEYS.length - 1) - 0.5) * 22);
  };
  const stop = () => {
    rest();
    view.release();
    hideName = setTimeout(() => say(""), 900);
  };
  const noteAt = (e) => {
    const box = ground.getBoundingClientRect();
    return Math.max(0, Math.min(KEYS.length - 1, Math.floor(((e.clientX - box.left) / box.width) * KEYS.length)));
  };
  let now = -1;
  onStage.flute = { play, stop };
  return {
    turns: false, // the pointer plays instead of turning it
    down: (e) => play((now = noteAt(e))),
    move(e) {
      const i = noteAt(e);
      if (i !== now) play((now = i));
    },
    up: stop,
    leave() {
      clearTimeout(hideName);
      rest();
      onStage.flute = null;
    },
  };
}

/** Hold the figure: the model scores how still you are, and any movement costs points. */
function pose({ say, view }) {
  let frame = 0;
  let last = 0;
  let held = 0;
  let score = 0;
  let unrest = 0;
  let good = 0;
  let from = null;
  let hide = 0;
  const watch = (now) => {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    held += dt;
    unrest *= Math.exp(-2.4 * dt);
    const aim = clamp((97 - unrest * 1.7) / 100) * 100;
    score += (aim - score) * dt * (aim < score ? 3 : 1.1);
    if (score >= 93) good += dt;
    if (held > 0.35) {
      say(good > 0.6 ? "93%, held" : `${Math.round(Math.min(score, 93))}%`);
      view.tone = clamp((score - 60) / 33);
      view.redraw();
    }
    if (good > 0.6) found("pose");
    frame = requestAnimationFrame(watch);
  };
  const fade = (now) => {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    view.tone = Math.max(0, view.tone - dt * 1.5);
    view.redraw();
    frame = view.tone ? requestAnimationFrame(fade) : 0;
  };
  return {
    down(e) {
      clearTimeout(hide);
      cancelAnimationFrame(frame);
      from = [e.clientX, e.clientY];
      [held, score, unrest, good, last] = [0, 52, 0, 0, performance.now()];
      frame = requestAnimationFrame(watch);
    },
    move(e) {
      unrest += Math.max(0, Math.hypot(e.clientX - from[0], e.clientY - from[1]) - 0.8);
      from = [e.clientX, e.clientY];
    },
    up() {
      cancelAnimationFrame(frame);
      last = performance.now();
      hide = setTimeout(() => {
        say("");
        frame = requestAnimationFrame(fade);
      }, 1100);
    },
    leave() {
      clearTimeout(hide);
      cancelAnimationFrame(frame);
    },
  };
}

/** A canvas over the whole ground, on which a trick draws the object in parts instead of the whole one. */
function table(ground, object) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  canvas.className = "table";
  ground.insertBefore(canvas, object.nextSibling);
  let sharp = 1;
  return {
    canvas,
    context,
    /** Clears it and lets one draw in the ground's own pixels. */
    clear() {
      sharp = Math.min(devicePixelRatio || 1, 2);
      const [w, h] = [Math.round(ground.offsetWidth * sharp), Math.round(ground.offsetHeight * sharp)];
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, w, h);
      context.setTransform(sharp, 0, 0, sharp, 0, 0);
    },
    /** Which of the two shows. */
    show(on) {
      canvas.style.opacity = on ? 1 : 0;
      object.style.opacity = on ? 0 : "";
    },
    box: () => ({ x: object.offsetLeft, y: object.offsetTop, size: object.offsetWidth }),
  };
}

const cell = (context, { image }, i, x, y, size) => context.drawImage(image, i * image.naturalHeight, 0, image.naturalHeight, image.naturalHeight, x, y, size, size);

/** Pull the two links apart. The chain gives a little, then it breaks; let go, and it snaps together again. */
function chain({ ground, object, view }) {
  const sheet = extra("devrev-apart"); // the blue link, the steel one, and the part of the blue one that lies in front
  const top = table(ground, object);
  const links = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  let grabbed = -1;
  let from = null;
  let pull = [0, 0];
  let whole = true;
  let frame = 0;
  let last = 0;
  const step = (now) => {
    const dt = Math.min(34, now - last) / 1000 / 3;
    last = now;
    const far = Math.hypot(...pull);
    if (grabbed >= 0 && whole && far > 105) {
      whole = false;
      found("chain");
    }
    // While it holds, the pull is mostly lost in the chain, and the other link comes along.
    const give = whole ? 36 / (far + 60) : 1;
    let restless = grabbed >= 0;
    links.forEach((l, i) => {
      const share = grabbed < 0 ? 0 : i === grabbed ? give : whole ? give * 0.45 : 0;
      const firm = grabbed === i ? 900 : 420;
      for (let k = 0; k < 3; k++) {
        l.vx += (firm * (pull[0] * share - l.x) - (grabbed === i ? 52 : 15) * l.vx) * dt;
        l.vy += (firm * (pull[1] * share - l.y) - (grabbed === i ? 52 : 15) * l.vy) * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
      }
      restless ||= Math.abs(l.x) + Math.abs(l.y) > 0.3 || Math.abs(l.vx) + Math.abs(l.vy) > 6;
    });
    if (sheet.ready) {
      const { x, y, size } = top.box();
      const [blue, steel] = links;
      top.clear();
      cell(top.context, sheet, 0, x + blue.x, y + blue.y, size);
      cell(top.context, sheet, 1, x + steel.x, y + steel.y, size);
      cell(top.context, sheet, 2, x + blue.x, y + blue.y, size);
      top.show(restless);
    }
    if (!restless) whole = true;
    frame = restless ? requestAnimationFrame(step) : 0;
  };
  return {
    turns: false,
    down(e) {
      const box = ground.getBoundingClientRect();
      grabbed = e.clientX < box.left + box.width / 2 ? 0 : 1;
      from = [e.clientX, e.clientY];
      pull = [0, 0];
    },
    move(e) {
      pull = [e.clientX - from[0], e.clientY - from[1]];
      if (!frame && Math.hypot(...pull) > 3) {
        view.drag(0);
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    },
    up() {
      grabbed = -1;
      pull = [0, 0];
    },
    leave() {
      cancelAnimationFrame(frame);
      top.canvas.remove();
    },
  };
}

let handwriting = null; // loaded when the seal is first touched

/** Take the seal off the envelope, and there is a note inside. */
function envelope({ ground, object, view }) {
  const SEAL = [0.4825, 0.5244]; // where it sits, as part of the picture
  const sheet = extra("mail-open"); // the envelope without its seal, and the seal
  const top = table(ground, object);
  const note = document.createElement("p");
  note.className = "note";
  note.setAttribute("aria-hidden", "true");
  note.append("You really opened it.", document.createElement("br"), "Write one back?", document.createElement("br"), "Sanket");
  // Under a finger the seal moves, where the rest of the card would scroll the page.
  const grip = document.createElement("i");
  grip.className = "grip";
  grip.style.left = `${object.offsetLeft + SEAL[0] * object.offsetWidth}px`;
  grip.style.top = `${object.offsetTop + SEAL[1] * object.offsetHeight}px`;
  ground.append(grip);

  const seal = { x: 0, y: 0, vx: 0, vy: 0, turn: 0 };
  let state = "closed"; // held, falling, open
  let from = null;
  let pull = [0, 0];
  let slid = 0; // how far the envelope has slid down, 0 to 1
  let speed = 0;
  let frame = 0;
  let last = 0;
  const step = (now) => {
    const dt = Math.min(34, now - last) / 1000;
    last = now;
    const { x, y, size } = top.box();
    if (state === "falling" || state === "open") {
      seal.vy += 2300 * dt;
      seal.x += seal.vx * dt;
      seal.y += seal.vy * dt;
      seal.turn += 5 * dt;
    } else {
      const [ax, ay] = state === "held" ? pull : [0, 0];
      const blend = 1 - Math.exp(-(state === "held" ? 26 : 14) * dt);
      seal.x += (ax - seal.x) * blend;
      seal.y += (ay - seal.y) * blend;
    }
    if (state === "falling" && seal.y > ground.offsetHeight * 0.6) {
      state = "open";
      ground.insertBefore(note, top.canvas); // not before: nothing may give it away
      grip.remove();
      found("seal");
    }
    if (state === "open") {
      speed += (70 * (1 - slid) - 17 * speed) * dt;
      slid += speed * dt;
    }
    if (sheet.ready) {
      const down = slid * size * 0.25;
      top.clear();
      cell(top.context, sheet, 0, x, y + down, size);
      const c = top.context;
      const lifted = state === "held" ? 1.12 : 1;
      c.translate(x + SEAL[0] * size + seal.x, y + SEAL[1] * size + seal.y);
      c.rotate(seal.turn);
      c.scale(lifted, lifted);
      cell(c, sheet, 1, -SEAL[0] * size, -SEAL[1] * size, size);
      // The note stands in the envelope and stays where it is while that slides down.
      note.style.opacity = slid > 0.02 ? 1 : 0;
      note.style.translate = `-50% ${mix(46, 0, clamp(slid))}px`;
      top.show(true);
    }
    const moving = state === "held" || state === "falling" || Math.abs(seal.x) + Math.abs(seal.y) > 0.4 ? state !== "open" || slid < 0.999 : false;
    if (!moving && state === "closed" && sheet.ready) top.show(false);
    frame = moving ? requestAnimationFrame(step) : 0;
  };
  const start = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const trick = {
    turns: true,
    down(e) {
      if (state === "open" || state === "falling") return;
      const r = object.getBoundingClientRect();
      const [dx, dy] = [e.clientX - r.left - SEAL[0] * r.width, e.clientY - r.top - SEAL[1] * r.height];
      if (Math.hypot(dx, dy) > 26) return;
      state = "held";
      trick.turns = false;
      from = [e.clientX, e.clientY];
      pull = [0, 0];
      view.drag(0);
      handwriting.load().catch(() => {});
      start();
    },
    move(e) {
      if (state === "held") pull = [e.clientX - from[0], e.clientY - from[1]];
    },
    up() {
      if (state !== "held") return;
      if (Math.hypot(...pull) > 42) {
        state = "falling";
        seal.vx = pull[0] * 1.2;
        seal.vy = Math.min(0, pull[1] * 2) - 160;
      } else {
        state = "closed";
        trick.turns = true;
      }
    },
    leave() {
      cancelAnimationFrame(frame);
      top.canvas.remove();
      note.remove();
      grip.remove();
    },
  };
  if (!handwriting) document.fonts.add((handwriting = new FontFace("Note", `url(${noteFont})`)));
  return trick;
}

/** A trick that is only fetched when its story opens, so that the page itself stays light. */
const fetched = (load) => (stage) => {
  let trick = null;
  let left = false;
  load().then(
    (make) => left || (trick = make(stage)),
    () => {}, // offline: the object still turns
  );
  const pass = (name) => (e) => trick?.[name]?.(e);
  return {
    get turns() {
      return trick?.turns;
    },
    down: pass("down"),
    move: pass("move"),
    up: pass("up"),
    tap: pass("tap"),
    leave() {
      left = true;
      trick?.leave?.();
    },
  };
};
const heartbeat = fetched(() => import("./heartbeat.js").then((m) => m.heartbeat));
const video = fetched(() => import("./video.js").then((m) => m.video));

export const tricks = { lift: dumbbell, flute, pose, devrev: chain, mail: envelope, aroven: heartbeat, auto: video };
