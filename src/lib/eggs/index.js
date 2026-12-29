// The hidden things that listen to the whole page. Loaded once everything else is done.
import { person } from "../../data/contact.js";
import { running } from "../letters.js";
import { KEYS } from "./flute.js";
import { holdLogo } from "./hold.js";
import { EGGS, found, foundSoFar, subscribe, withinReach } from "./nest.js";
import { listenToThrowing } from "./plane.js";
import { listenToSwitch } from "./bulb.js";
import { listenToShaking } from "./shake.js";
import { onStage } from "./tricks.js";
import { spell, type } from "./words.js";

const HOLD = 420; // ms before a press on the logo counts as holding it

function listenToKeys() {
  const down = new Set();
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const note = KEYS.indexOf(e.key.toLowerCase());
    if (onStage.flute && note >= 0) {
      if (!e.repeat) {
        down.add(note);
        onStage.flute.play(note);
      }
      return;
    }
    if (e.repeat && e.key !== "Backspace") return;
    // Enter and Space on a button are for the button, unless a word is being typed.
    if (type(e.key)) e.preventDefault();
  });
  // The release of a key is never heard when the window loses the focus, nor on a Mac while Command is down.
  const hush = () => {
    if (down.size) onStage.flute?.stop();
    down.clear();
  };
  addEventListener("blur", hush);
  addEventListener("keydown", (e) => e.key === "Meta" && hush());
  addEventListener("keyup", (e) => {
    const note = KEYS.indexOf(e.key.toLowerCase());
    if (!down.delete(note)) return;
    // Back to a key that is still down, as on a real flute.
    if (down.size) onStage.flute?.play([...down].at(-1));
    else onStage.flute?.stop();
  });
}

function listenToLogo() {
  const button = document.querySelector(".logo-button");
  let timer = 0;
  let release = null;
  let swallow = false; // the click that follows holding is not a click
  const up = () => {
    clearTimeout(timer);
    release?.();
    release = null;
  };
  button.addEventListener("pointerdown", (e) => {
    swallow = false;
    if (e.button || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setTimeout(() => {
      if (running.finish) return;
      swallow = true;
      release = holdLogo();
    }, HOLD);
  });
  for (const kind of ["pointerup", "pointercancel", "blur"]) addEventListener(kind, up);
  button.addEventListener(
    "click",
    (e) => {
      if (!swallow) return;
      swallow = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function hideEggs() {
  listenToKeys();
  listenToLogo();
  listenToShaking();
  listenToThrowing();
  listenToSwitch();
  subscribe(() => {
    if (withinReach().every((id) => foundSoFar().includes(id))) setTimeout(() => spell("you found them all"), 3200);
  });
  window.egg = () => {
    found("console");
    return `${EGGS.console.name}. Look at the bottom of the page.`;
  };
  console.log(
    `%cHi. You looked under the hood, so we would probably get along.%c

The code: https://github.com/sanketsonkusare/portfolio
Write to me: ${person.email}

There are a few things hidden on this page. One of them is right here: call egg()`,
    "font: 600 15px system-ui, sans-serif",
    "font: 13px/1.6 system-ui, sans-serif",
  );
}
