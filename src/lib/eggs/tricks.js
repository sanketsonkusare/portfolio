// What the large objects do besides turning. Each gets the stage it stands on and answers to the pointer.
import { large } from "../pictures.js";
import { blow, KEYS, NAMES, rest } from "./flute.js";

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
  const fall = (now) => {
    const dt = Math.min(34, now - last) / 1000;
    last = now;
    speed += WEIGHT * dt;
    y += speed * dt;
    if (y >= 0) y = speed = 0;
    object.style.translate = `0 ${y}px`;
    object.style.rotate = `${y * 0.09}deg`;
    frame = y < 0 ? requestAnimationFrame(fall) : 0;
    if (!frame && count === REPS) setTimeout(win, 260);
  };
  return {
    tap() {
      if (count >= REPS) return;
      count++;
      if (count === 6) large("medal"); // so that it is there in time
      say(count === REPS - 2 ? `${count}, two more` : count === REPS - 1 ? `${count}, last one` : String(count));
      if (still) {
        if (count === REPS) setTimeout(win, 260);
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
  const play = (i) => {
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

export const tricks = { lift: dumbbell, flute };
