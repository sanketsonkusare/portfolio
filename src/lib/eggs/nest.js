// Keeps count of the hidden things a visitor has found. See components/Nest.jsx for how it shows.
import { running } from "../letters.js";

/** Every hidden thing: what it is called once found, a hint before that, and what sits in its shell. */
export const EGGS = {
  word: { name: "The page can spell", hint: "Try typing something.", keyboard: true },
  reps: { name: "A full set", hint: "Twelve makes a set.", object: "lift" },
  hold: { name: "Held too long", hint: "Some things should not be held for long." },
  flute: { name: "Sa Re Ga", hint: "It is not only for looking at.", object: "flute" },
  pose: { name: "Perfectly still", hint: "Hold the pose. Really hold it.", object: "pose" },
  seal: { name: "The seal is broken", hint: "Not every letter should stay closed.", object: "mail" },
  chain: { name: "Two links, one chain", hint: "How strong is a chain, really?", object: "devrev" },
  plane: { name: "Paper plane", hint: "Paper can do more than lie there.", object: "cv" },
  bulb: { name: "Lights out", hint: "That switch was not made for this much switching." },
  heart: { name: "In rhythm", hint: "Every athlete has a pulse.", object: "aroven" },
  ask: { name: "Asked and answered", hint: "That play button takes questions.", object: "auto" },
  piano: { name: "A year in notes", hint: "On the long page, some days sound better than others." },
  shake: { name: "All shaken up", hint: "Grab it, and give it a good shake." },
  console: { name: "Under the hood", hint: "Developers know where to look.", keyboard: true },
};

const KEY = "eggs";
const listeners = new Set();
const NONE = [];
let list = null;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((id) => id in EGGS) : NONE;
  } catch {
    return NONE;
  }
}

export const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
/** The ids found so far, first find first. */
export const foundSoFar = () => (list ??= load());
export const foundOnServer = () => NONE;

/** A phone has no keys to type on, and no console. */
export const canType = () => !matchMedia("(hover: none) and (pointer: coarse)").matches;

/** The ids this visitor can find. */
export function withinReach() {
  return Object.keys(EGGS).filter((id) => canType() || !EGGS[id].keyboard || foundSoFar().includes(id));
}

const waiting = new Set();
/** Notes a find. It shows once nothing is flying, because the nest changes the height of the page. */
export function found(id) {
  if (foundSoFar().includes(id) || waiting.has(id)) return;
  waiting.add(id);
  const show = () => {
    if (running.finish) return setTimeout(show, 150);
    waiting.delete(id);
    list = [...foundSoFar(), id];
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      // Storage can be blocked; the nest then lasts until the page is closed.
    }
    listeners.forEach((f) => f(id));
  };
  setTimeout(show, 350);
}
