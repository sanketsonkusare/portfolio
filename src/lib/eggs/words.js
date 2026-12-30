// Type anywhere, and the page's own letters come together to spell it. Some words do more.
import { pen, printer, running } from "../letters.js";
import { letLoose } from "./flock.js";
import { found } from "./nest.js";

const PAUSE = 1500; // ms without a key before the letters go home
const LONGEST = 22;

const press = (selector) => document.querySelector(selector)?.click();
const theme = (wanted) => () => document.documentElement.dataset.theme !== wanted && press(".theme-toggle");
const view = (wanted) => () => dispatchEvent(new CustomEvent("travel", { detail: wanted })); // to App.jsx
/** Opens the story of a phrase, going back to the short page first if need be. */
const story = (id) => () => {
  const away = document.getElementById("view-short").hidden;
  view("short")();
  setTimeout(() => press(`.phrase[href="#${id}"][aria-expanded="false"]`), away ? 760 : 0);
};

/** What a word does once its letters are home: `run`; or before that: `say` something back, or `rise`. */
export const SECRETS = {
  hire: { run: story("mail") },
  "hire me": { say: "gladly", run: story("mail") },
  mail: { run: story("mail") },
  sanket: { run: story("me") },
  devrev: { run: story("devrev") },
  yoga: { run: story("pose") },
  aroven: { run: story("aroven") },
  autovoyce: { run: story("auto") },
  lift: { run: story("lift") },
  gym: { run: story("lift") },
  flute: { run: story("flute") },
  dark: { run: theme("dark") },
  light: { run: theme("light") },
  long: { run: view("long") },
  short: { run: view("short") },
  hello: { say: "hi there" },
  hi: { say: "hello" },
  thanks: { say: "any time" },
  arise: { rise: true },
};

let text = "";
let flock = null;
let used = []; // the letter standing at each place of the word
let timer = 0;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ink = () => getComputedStyle(document.querySelector(".logo-button")).color.match(/[\d.]+/g).slice(0, 3).map(Number);
let color = [];
let violet = null; // prints for "arise"

/** Puts the word in the middle of the screen, as large as fits. */
function arrange() {
  const context = pen();
  const family = flock.letters[0].style.family;
  const size = Math.min(110, flock.h * 0.2);
  context.font = `500 ${size}px ${family}`;
  const full = context.measureText(text).width;
  const S = size * Math.min(1, (flock.w * 0.84) / full);
  context.font = `500 ${S}px ${family}`;
  const left = flock.w / 2 - context.measureText(text).width / 2;
  [...text].forEach((char, i) => {
    if (char === " ") return;
    const width = context.measureText(char).width;
    const x = left + context.measureText(text.slice(0, i + 1)).width - width / 2;
    const l = (used[i] ??= pick(char, x, flock.h / 2));
    l.to = { x, y: flock.h / 2, size: S / l.style.size, alpha: 1, tilt: 0, large: 1 };
  });
  for (const l of flock.letters) if (!used.includes(l)) l.to = { ...l.home, size: 1, alpha: l.guest ? 0 : 0.12, tilt: 0, large: 0 };
}

/** The nearest free letter of the page that fits, or a new one if the page has none left. */
function pick(char, x, y) {
  const far = (l) => Math.hypot(l.x - x, l.y - y) + (l.char === char ? 0 : 4000);
  const free = flock.letters.filter((l) => !used.includes(l) && l.char.toLowerCase() === char.toLowerCase() && !l.guest);
  let l = free.sort((a, b) => far(a) - far(b))[0];
  if (!l) {
    const { style } = flock.letters[0];
    l = flock.birth({ char, style, home: { x, y }, guest: true, alpha: 0, print: flock.printLarge({ char, style: { ...style, color } }) });
    flock.letters.push(l);
  }
  l.big = flock.printLarge({ char, style: { ...l.style, weight: 500, color } });
  return l;
}

function forget() {
  clearTimeout(timer);
  text = "";
  used = [];
  flock = null;
}

/** "Arise": the letters sink into the dark, then come up again out of violet smoke. */
function arise(done) {
  const mine = flock;
  const shade = printer(1, 2);
  violet = (l) => shade({ char: l.char, style: { ...l.style, color: [139, 108, 255] } });
  document.documentElement.classList.add("arising");
  let time = 0;
  const DOWN = 0.95;
  for (const [i, l] of mine.letters.entries()) {
    l.wait = ((i * 0.618) % 1) * 0.3;
    l.up = DOWN + Math.abs(l.home.x / mine.w - 0.5) * 0.6 + ((i * 0.382) % 1) * 0.35;
    l.smoke = 0;
  }
  mine.tick = (dt) => {
    time += dt;
    if (time > DOWN + 2 && !mine.risen) {
      mine.risen = true;
      document.documentElement.classList.remove("arising");
      mine.home(done);
    }
  };
  mine.move = (l, dt) => {
    if (time < l.wait) return false;
    if (time < l.up) {
      // Falling, not sent: it gathers speed as anything does.
      l.v.y += 2600 * dt;
      l.y += l.v.y * dt;
      l.to = { ...l.to, alpha: 0, large: 0, size: 1, tilt: (l.wait - 0.17) * 5 };
      if (l.y > mine.h + 60) Object.assign(l, { x: l.home.x, y: mine.h + 60, v: { x: 0, y: 0 } });
      return true;
    }
    if (!l.woken) {
      Object.assign(l, { woken: true, x: l.home.x, y: Math.min(mine.h + 40, l.home.y + 260), v: { x: 0, y: 0 }, tilt: 0, smoke: 1, size: 1, large: 0 });
      l.to = { ...l.home, size: 1, alpha: l.guest ? 0 : 1, tilt: 0, large: 0 };
    }
    l.smoke = Math.max(0, l.smoke - dt * 0.95);
    l.v.y += (30 * (l.to.y - l.y) - 11 * l.v.y) * dt; // slowly, as if it were heavy
    l.y += l.v.y * dt;
    return true;
  };
  mine.under = (context, sharp, put) => {
    for (const l of mine.letters) {
      if (!l.smoke || l.guest) continue;
      const picture = violet(l);
      const thin = mine.level ? 2 : 1; // less of it on a slow computer
      for (let k = thin; k <= 5; k += thin) put(picture, { ...l, y: l.y + k * 11 * l.smoke, size: 1 + k * 0.09 }, l.alpha * l.smoke * 0.5 * thin * (1 - k / 6));
    }
  };
}

function finishWord() {
  if (text.trim().length > 2) found("word");
  const secret = SECRETS[text.trim().toLowerCase()];
  const mine = flock;
  if (still() || !mine) {
    forget();
    secret?.run?.();
    return;
  }
  const leave = () => {
    forget();
    mine.home(secret?.run);
  };
  if (secret?.rise) {
    arise();
    forget();
  } else if (secret?.say) {
    // The answer uses the same letters where it can.
    const old = used;
    used = [];
    text = secret.say;
    used = [...text].map((char) => {
      const at = old.findIndex((l) => l && l.big && l.char.toLowerCase() === char);
      return at < 0 ? undefined : old.splice(at, 1)[0];
    });
    used = [...text].map((char, i) => (char === " " ? undefined : used[i]));
    arrange();
    timer = setTimeout(leave, 1500);
  } else leave();
}

/** Takes one key. Returns whether it became part of a word. */
export function type(key) {
  if (flock?.over) forget(); // something else took over the page
  if (key === "Escape" || key === "Enter") {
    if (!text) return false;
    clearTimeout(timer);
    finishWord();
    return true;
  }
  if (key === "Backspace") {
    if (!text) return false;
    text = text.slice(0, -1);
    used.length = text.length;
  } else {
    if (!/^[\p{L}\p{N} ]$/u.test(key) || (key === " " && !text) || text.length >= LONGEST) return false;
    text += key;
  }
  if (!still()) {
    if (!flock) {
      color = ink();
      flock = letLoose("spelling");
    }
    arrange();
  }
  clearTimeout(timer);
  timer = setTimeout(finishWord, text && SECRETS[text.toLowerCase()] ? 800 : text ? PAUSE : 200);
  return true;
}

/** Spells something on the page's own account. */
export function spell(words) {
  if (still() || flock || running.finish) return;
  color = ink();
  flock = letLoose("spelling");
  text = words;
  arrange();
  timer = setTimeout(() => {
    const mine = flock;
    forget();
    mine?.home();
  }, 2400);
}
