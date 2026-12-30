// Flip the theme switch five times fast, and the bulb blows. The page goes black, the pointer or finger
// carries a torch, and the switch in the header has to be found to screw in a new bulb.
import { running } from "../letters.js";
import { makeTorch } from "./bulbTorch.js";
import "./bulb.css";
import { found } from "./nest.js";
import { room } from "./sound.js";

const FLIPS = 5; // an odd number, so one more press brings back the theme it all began with
const WITHIN = 2700; // ms
const DIES = 700; // ms from the last flip to darkness
const BLACK = 420; // ms of nothing at all, before the torch comes on
const PATIENCE = 45000; // ms in the dark, then the light comes back by itself
const FRANTIC = 600; // ms. Presses that follow each other faster than this still belong to the flipping.
const REACH = 40; // px a hand has to move off the switch to pick up the torch
const IDLE = 1300; // ms after the finger is gone before the torch wanders off
const TURN = 440; // ms to screw in the bulb
const RETURNS = 640; // ms the light takes over the page

const GLASS = "M9.3 17c0-2.5-3.1-3.7-3.1-7.5a5.8 5.8 0 0 1 11.6 0c0 3.8-3.1 5-3.1 7.5zM10 20.6h4";
const BROKEN = "M10.3 16.6v-5.2l2.3 2.6M13.7 16.6v-1.4";
const WHOLE = "M10.3 16.6v-5.2l1.7 1.5 1.7-1.5v5.2";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const themeNow = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
const middleOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** Counts presses. Returns whether this one, at `now`, is one too many. */
export function strain(flips = FLIPS, within = WITHIN) {
  let times = [];
  return (now) => {
    times = [...times.filter((t) => now - t < within), now];
    if (times.length < flips) return false;
    times = [];
    return true;
  };
}

function drawBulb() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "i-bulb");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path d="${GLASS}"/><path class="filament" d="${WHOLE}"/>`;
  return svg;
}
const wire = (svg, d) => svg.lastChild.setAttribute("d", d);
function sheetOf(kind) {
  const el = document.createElement("div");
  el.className = `blown ${kind}`;
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  return el;
}
/** Fades from what it is to `to`. */
function fade(el, to, duration, easing = "ease-in-out") {
  const from = getComputedStyle(el).opacity;
  el.style.opacity = to;
  return el.animate({ opacity: [from, to] }, { duration, easing });
}

/** The tick of thin glass and a hot wire letting go. Very soft. */
function tick() {
  try {
    const { context, out } = room();
    const start = context.currentTime + 0.1;
    for (const [pitch, loud, dies] of [[3140, 0.05, 0.05], [5230, 0.03, 0.03], [7410, 0.014, 0.09]]) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud, start + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dies);
      tone.connect(gain).connect(out);
      tone.start(start);
      tone.stop(start + dies + 0.02);
    }
  } catch {
    // No sound here; the light goes out all the same.
  }
}

/** Presses the switch for real, but without the slow fade between the themes: nobody sees it, it is dark. */
function flipUnseen(button) {
  const atOnce = (apply) => {
    apply();
    return { ready: Promise.resolve(), finished: new Promise((done) => setTimeout(done, 80)) };
  };
  document.startViewTransition = Object.assign(atOnce, { unseen: true });
  button.click();
  delete document.startViewTransition;
}

/**
 * Blows the bulb. Call it before the last flip reaches the page.
 * @param {HTMLElement} button  the switch  @param {MouseEvent} press  the last flip
 * @param {() => void} over  called when the light is back and nothing is left of all this
 * @returns {{ press: (now: number) => void }}  call `press` for each press of the switch while it lasts
 */
function blow(button, press, over) {
  running.finish?.();
  const root = document.documentElement;
  const calm = still();
  const bulb = drawBulb();
  const listening = new AbortController();
  const timers = new Set();
  const later = (ms, then) => timers.add(setTimeout(then, ms));
  let phase = "dying"; // then "dark", then "returning"
  let pressed = press.timeStamp;
  let torch = null;
  const bar = document.querySelector('meta[name="theme-color"]'); // the browser's own colour around the page
  let barWas = "";

  const glow = calm ? null : sheetOf("glow");
  const black = sheetOf("black");
  const ember = calm ? null : sheetOf("ember");
  root.classList.add("blowing");

  /** Leaves nothing behind, at whatever moment. */
  const end = () => {
    running.finish = null;
    timers.forEach(clearTimeout);
    listening.abort();
    for (const el of [glow, black, ember, bulb, torch]) el?.remove();
    root.classList.remove("blowing", "burnt", "mending");
    if (barWas) bar.content = barWas;
    over();
  };
  later(0, () => (running.finish = end)); // not yet: the flip itself ends whatever is running

  // ---- a wire that gives way: one surge, a dip, a weaker recovery, and it cools down
  later(0, () => button.append(bulb));
  if (calm) {
    wire(bulb, BROKEN);
    fade(black, 1, DIES);
  } else {
    const line = { duration: DIES, easing: "linear" };
    glow.animate({ opacity: [0, 0.62, 0.55, 0.42, 0.5, 0.8], offset: [0, 0.12, 0.18, 0.34, 0.5, 1] }, line); // the cooler, the redder
    black.style.opacity = 1;
    black.animate({ opacity: [0, 0, 0.72, 0.8, 0.42, 0.45, 0.8, 0.95, 1], offset: [0, 0.17, 0.3, 0.36, 0.47, 0.52, 0.7, 0.85, 1] }, line);
    // The last to go dark is the wire itself.
    const spot = middleOf(button);
    Object.assign(ember.style, { left: `${spot.x}px`, top: `${spot.y}px` });
    ember.append(drawBulb());
    // In the first dip the wire breaks, in the switch and in its glow.
    later(DIES * 0.32, () => [bulb, ember.firstChild].forEach((svg) => wire(svg, BROKEN)));
    ember.animate({ opacity: [0, 0, 1, 0.55, 0.16, 0], offset: [0, 0.2, 0.42, 0.62, 0.82, 1] }, { duration: DIES + 380, easing: "linear" });
  }
  tick();

  const goDark = () => {
    phase = "dark";
    running.finish = null; // from here on everything else on the page works, under the torch
    glow?.remove();
    root.classList.replace("blowing", "burnt");
    if (bar) {
      barWas = bar.content;
      bar.content = "#000000";
    }
    // Whoever holds a mouse is still on the switch, so the torch waits in the middle to be picked up.
    torch = makeTorch(themeNow(), press.detail === 0 ? middleOf(button) : { x: innerWidth / 2, y: innerHeight * 0.44 });
    later(calm ? 0 : BLACK, () => {
      ember?.remove();
      fade(black, 0, calm ? 500 : 260, "ease-out");
      carry();
    });
    later(PATIENCE, () => lightReturns(false));
  };

  /** The pointer, the finger or the keyboard's focus holds the torch. */
  const carry = () => {
    const listen = (kind, does) => addEventListener(kind, does, { passive: true, signal: listening.signal });
    let held = false;
    let idle = 0;
    listen("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      if (!held && Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < REACH) return;
      torch.point(e.clientX, e.clientY, !held);
      held = true;
    });
    // Touch events go on while the page scrolls, pointer events do not.
    for (const kind of ["touchstart", "touchmove"])
      listen(kind, (e) => {
        const { clientX, clientY } = e.touches[0];
        clearTimeout(idle);
        torch.point(clientX, clientY - 26, kind === "touchstart"); // a little ahead, not under the finger
      });
    const wander = () => {
      if (calm || phase !== "dark") return;
      timers.add((idle = setTimeout(() => torch.drift(), IDLE)));
    };
    for (const kind of ["touchend", "touchcancel"]) listen(kind, wander);
    listen("focusin", (e) => {
      if (!e.target.matches?.(":focus-visible")) return;
      const { x, y } = middleOf(e.target);
      held = false;
      torch.point(x, y, true);
    });
    listen("resize", () => torch.resize());
    listen("keydown", (e) => e.key === "Escape" && lightReturns(false, true));
    if (matchMedia("(hover: none)").matches) wander();
  };

  /** `mended` when the switch was pressed. Otherwise the light just comes back. */
  const lightReturns = (mended, gaveUp = false) => {
    if (phase !== "dark") return;
    phase = "returning";
    running.finish?.();
    listening.abort();
    timers.forEach(clearTimeout);
    const spot = middleOf(button);
    const shows = mended && !calm;
    let flipped = false;
    const flip = () => {
      if (flipped) return;
      flipped = true;
      running.finish = null; // the page ends any animation when the theme changes; not this one
      if (barWas) bar.content = barWas; // the flip sets it anew
      barWas = "";
      flipUnseen(button);
      running.finish = finish;
    };
    const finish = () => {
      flip();
      end();
      if (shows) for (const icon of button.children) icon.animate({ opacity: [0, 1] }, 220);
      if (mended || gaveUp) found("bulb");
    };
    running.finish = finish;

    if (shows) {
      torch.point(spot.x, spot.y);
      bulb.animate(
        { transform: ["translateY(-3px) rotateY(0deg)", "translateY(0) rotateY(360deg)"] },
        { duration: TURN, easing: "cubic-bezier(0.3, 0.1, 0.3, 1)" },
      );
      later(TURN * 0.21, () => wire(bulb, WHOLE)); // while it is seen from its edge
    }
    later(shows ? TURN - 60 : 0, () => {
      fade(black, 1, shows ? 150 : 320).onfinish = () => {
        flip();
        // The new theme is worked out behind the dark; the light starts on a free frame.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (!running.finish) return; // it was cut short
            root.classList.add("mending");
            if (shows) {
              torch.spread(spot.x, spot.y, RETURNS, themeNow());
              fade(black, 0, 200, "ease-out");
              later(RETURNS, finish);
            } else {
              torch.remove();
              fade(black, 0, 700).onfinish = finish;
            }
          }),
        );
      };
    });
  };

  later(DIES, goDark);
  return {
    press(now) {
      const frantic = now - pressed < FRANTIC;
      pressed = now;
      if (!frantic) lightReturns(true);
    },
  };
}

/** The switch, if this press was meant for it. While a change of theme fades, the browser gives all presses to <html>. */
function switchUnder(e) {
  const button = e.target.closest?.(".theme-toggle");
  if (button || e.target !== document.documentElement) return button;
  const pressed = document.querySelector(".theme-toggle");
  const r = pressed.getBoundingClientRect();
  return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? pressed : null;
}

/** Flip the theme switch too often, and the light burns out. */
export function listenToSwitch() {
  const tooMuch = strain();
  let blown = null;
  let passing = false; // while a press is handed on to the switch
  addEventListener(
    "click",
    (e) => {
      const button = !passing && !document.startViewTransition?.unseen && switchUnder(e);
      if (!button) return;
      if (blown) {
        e.preventDefault();
        e.stopImmediatePropagation();
        blown.press(e.timeStamp);
        return;
      }
      // Only presses by hand count; a typed word presses it too, see words.js.
      if (e.isTrusted && tooMuch(e.timeStamp)) blown = blow(button, e, () => (blown = null));
      if (button.contains(e.target)) return;
      passing = true;
      button.click();
      passing = false;
    },
    true,
  );
}
