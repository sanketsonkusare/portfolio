import "./heartbeat.css";
import { mix, running } from "../letters.js";
import { dubAfter, forerunner, promising, spike, tempoOf, zoneOf } from "./heartbeatMath.js";
import { thump } from "./heartbeatSound.js";
import { drawTrace } from "./heartbeatTrace.js";
import { liftPage } from "./heartbeatWave.js";
import { found, foundSoFar } from "./nest.js";
import { room } from "./sound.js";

const TRAVEL = 6; // px a pointer may move and still tap
const FORGET = 1800; // ms without a tap after which a rhythm starts anew
const ALONE = 8; // beats it goes on by itself
const MOMENT = 420; // ms the page lies still for the egg
const REST = 60; // bpm it calms down to
const LATE = 1.1; // it leaves a tapping finger a little more than a beat before it beats by itself
const SAME = 0.3; // a tap this soon after a beat, as part of one, is meant to be that beat

const STIFF = 31; // 1/s, the spring that brings the logo back to its size
const DAMPING = 0.72;
const SQUEEZE = 3.4; // 1/s, how fast a beat closes it: about six per cent at the most
const [SMALLER, HIGHER] = [0.1, 11]; // how the logo makes room for the trace: a share of its size, px

// The red of the logo on either ground, from a heart at rest to one that gives everything.
const REDS = { dark: [[196, 92, 102], [255, 98, 108]], light: [[193, 88, 100], [212, 22, 50]] };
const HEADS = { dark: "#ffe4e2", light: "#a3132c" };

/** Tap the Aroven logo in a steady rhythm, and the page beats along. */
export function heartbeat({ ground, object }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fold = ground.closest(".fold");
  const label = (kind) => {
    const el = document.createElement("span");
    const [top, rest] = [document.createElement("b"), document.createTextNode("")];
    el.className = `heart-rate ${kind}`;
    el.setAttribute("aria-hidden", "true");
    el.append(top, rest);
    return { el, alpha: 0, text: "", bpm: 0, write: (a, b) => ([top.textContent, rest.data] = [a, b]) };
  };
  const rate = label("now");
  const zone = label("zone");

  let taps = []; // ms
  let period = 0; // ms between beats, 0 until there is a rhythm
  let next = Infinity;
  let alone = 0; // beats since the last tap
  let count = 0; // beats since it locked on
  let strength = 0; // of the beats on the page, 0 to 1
  let calming = false;
  let beats = []; // the last few: { at, strength, dub }
  let before = null; // all of this before the current press, should it turn out to be a drag
  let press = null;

  let frame = 0;
  let last = 0;
  let squeeze = { x: 0, v: 0, dub: Infinity, hard: 0 };
  let space = { x: 0, v: 0 }; // how far the logo has made room
  let shown = 0; // how much of the trace
  let trace = null;
  let omen = 0; // the small wave before a beat
  let number = 0; // the tempo on display
  let tint = 0;
  let skin = null; // the lifted page
  let leaveBe = 0; // ms, until when the page is not lifted
  let busy = false; // the mouse is on something it can press

  const rhythm = () => period > 0;
  /** The story is folding away, or the other view has taken its place. */
  const gone = () => !fold.classList.contains("open") || Boolean(fold.closest("[hidden]"));

  function beat(at, hard, wait) {
    const dub = dubAfter((period || 850) / 1000);
    beats = [...beats.slice(-5), { at, dub, strength: rhythm() ? strength : 0, height: hard }];
    squeeze.v -= SQUEEZE * hard;
    squeeze.dub = at + dub * 1000;
    squeeze.hard = hard;
    // One click on the logo stays silent.
    if (rhythm() || taps.length > 1) thump(wait / 1000, dub, rhythm() ? mix(0.35, 1, strength) * hard : 0.4);
    if (!rhythm()) return;
    count++;
    if (count === 4 && !foundSoFar().includes("heart")) {
      lower(MOMENT); // the egg only shows on the real page
      found("heart");
    }
    if (!calming) strength += (1 - strength) * 0.45;
  }

  /** @param {number} now  @param {number} felt  when the finger came down, a little earlier on a busy machine */
  function tap(now, felt) {
    if (felt - taps.at(-1) > FORGET) taps = [];
    taps = [...taps.slice(-8), felt];
    const since = now - (beats.at(-1)?.at ?? -Infinity);
    const same = rhythm() && alone > 0 && since < period * SAME;
    const bpm = tempoOf(taps);
    const gap = felt - taps.at(-2);
    if (bpm) {
      if (!rhythm()) [strength, count, number] = [0.5, 0, 0];
      period = 60000 / bpm;
    } else if (rhythm() && gap > period * 0.6 && gap < period * 1.6) period += (gap - period) * 0.35;
    if (calming) strength = Math.max(strength, 0.5);
    calming = false;
    alone = 0;
    if (rhythm()) next = felt + period * LATE;
    if (same) squeeze.v -= SQUEEZE * 0.35;
    else beat(now, 1, 0);
  }

  /** That was no tap but a drag, or a finger that scrolls. */
  function untap() {
    if (!before) return;
    ({ taps, period, next, alone, count, strength, calming } = before);
    before = null;
    const now = performance.now();
    while (next < now) next += period;
  }

  /** The beats that come by themselves. */
  function goOn(now) {
    if (!rhythm() || now < next - 8) return;
    if (++alone > ALONE) {
      calming = true;
      strength *= 0.74;
      const bpm = 60000 / period;
      if (bpm > REST) period = 60000 / mix(bpm, REST, 0.27);
    }
    if (strength < 0.1) {
      [period, next, taps] = [0, Infinity, []];
      return;
    }
    const at = next;
    next = at + period;
    beat(at, calming ? mix(0.35, 1, strength) : 1, Math.max(0, at - now) + 10);
  }

  // ---- what there is to see
  const heightAt = (time) => {
    let value = 0;
    for (const b of beats) value += b.height * spike((time - b.at) / 1000, (period || 850) / 1000);
    const coming = rhythm() ? forerunner((next - time) / 1000, period / 1000) * mix(0.4, 1, strength) : 0;
    omen += (coming - omen) * 0.18; // a tap may come before its time, and then it dies away instead of breaking off
    return value + omen;
  };

  function moveLogo(now, dt) {
    if (now >= squeeze.dub) {
      squeeze.v -= SQUEEZE * 0.42 * squeeze.hard;
      squeeze.dub = Infinity;
    }
    const wanted = awake(now) && (rhythm() || taps.length > 1) ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      const t = dt / 4;
      squeeze.v += (-STIFF * STIFF * squeeze.x - 2 * DAMPING * STIFF * squeeze.v) * t;
      squeeze.x += squeeze.v * t;
      space.v += (64 * (wanted - space.x) - 16 * space.v) * t;
      space.x += space.v * t;
    }
    const size = 1 - SMALLER * space.x;
    object.style.scale = `${(size * (1 + squeeze.x)).toFixed(4)} ${(size * (1 + squeeze.x * 0.7)).toFixed(4)}`;
    object.style.translate = `0 ${(-HIGHER * space.x).toFixed(2)}px`;
    return Math.abs(squeeze.x) > 0.0003 || Math.abs(squeeze.v) > 0.01 || Math.abs(space.x - wanted) > 0.002;
  }

  function writeRate(dt) {
    const bpm = rhythm() ? 60000 / period : 0;
    if (bpm) number = number ? number + (bpm - number) * (1 - Math.exp(-5 * dt)) : bpm * 0.8; // it rolls up to the first one
    if (Math.abs(bpm - zone.bpm) > 1.5) zone.bpm = bpm; // no flicker on a border
    const { zone: at, name } = zoneOf(zone.bpm);
    const texts = bpm ? [String(Math.round(number)), at ? `Zone ${at}|${name}` : `${name}|`] : taps.length > 1 ? ["|Keep\nthe rhythm", ""] : ["", ""];
    [rate, zone].forEach((l, i) => {
      const text = texts[i];
      // A number replaces a number at once; words fade over.
      const swap = l.text && text !== l.text && !(Number(text) && Number(l.text));
      l.alpha += ((text && !swap ? 1 : 0) - l.alpha) * (1 - Math.exp(-(swap ? 22 : 9) * dt));
      if (text && text !== l.text && (!swap || l.alpha < 0.08)) {
        l.text = text;
        l.write(...(Number(text) ? [text, "bpm"] : text.split("|")));
      }
      l.el.style.opacity = l.alpha.toFixed(3);
    });
    return Math.max(rate.alpha, zone.alpha) > 0.01;
  }

  function drawHeart(now, dt) {
    const dark = document.documentElement.dataset.theme !== "light";
    const reds = REDS[dark ? "dark" : "light"];
    tint += ((rhythm() ? Math.min(1, Math.max(0, (number - 80) / 90)) : 0.35) - tint) * (1 - Math.exp(-3 * dt));
    const color = `rgb(${reds[0].map((from, i) => Math.round(mix(from, reds[1][i], tint))).join()})`;
    shown += ((awake(now) && !press?.fresh ? 1 : 0) - shown) * (1 - Math.exp(-(awake(now) ? 12 : 4.5) * dt));
    trace.canvas.style.opacity = shown.toFixed(3);
    trace.draw(now, color, HEADS[dark ? "dark" : "light"]);
    return shown > 0.01;
  }

  function moveSkin(now) {
    const since = now - beats.at(-1).at;
    // Lifting takes a moment, so it is best done before the tap that starts it all, while the logo is at rest.
    const wanted = rhythm() ? !calming : since > 260 && since < 900 && promising(taps);
    if (skin && !rhythm() && since > 1500) lower(0);
    else if (!skin && wanted && now > leaveBe && !busy && !running.finish && getSelection()?.isCollapsed)
      skin = liftPage(ground, object, now, () => {
        skin = null;
        leaveBe = performance.now() + 900;
      });
    skin?.draw(beats, now);
    return Boolean(skin);
  }
  /** Gives the page back, for at least so many ms. */
  function lower(ms) {
    leaveBe = Math.max(leaveBe, performance.now() + ms);
    skin?.lower();
    skin = null;
  }

  const awake = (now) => rhythm() || now - (taps.at(-1) ?? -Infinity) < FORGET;

  function step(now) {
    const dt = Math.min(34, Math.max(1, now - last)) / 1000;
    last = now;
    if (gone() || now - next > 1500) return stop(); // folded away, or the tab was asleep
    goOn(now);
    if (!awake(now)) taps = [];
    let moves = writeRate(dt);
    if (!still) for (const part of [moveLogo, drawHeart, moveSkin]) moves = part(now, dt) || moves;
    if (awake(now) || moves) frame = requestAnimationFrame(step);
    else stop();
  }

  const onScroll = () => lower(260);
  const onResize = () => lower(500);
  const onOver = (e) => {
    busy = e.pointerType === "mouse" && Boolean(e.target.closest?.("a, button"));
    if (busy) lower(0);
  };
  const onPress = (e) => !ground.contains(e.target) && lower(700);
  const whileBeating = [
    ["scroll", onScroll],
    ["resize", onResize],
    ["pointerover", onOver],
    ["pointerdown", onPress],
  ];

  function start(now) {
    if (frame) return;
    last = now;
    ground.append(rate.el, zone.el);
    if (!still) {
      trace = drawTrace(ground, object, now, heightAt);
      object.style.willChange = "scale, translate";
      for (const [kind, act] of whileBeating) addEventListener(kind, act, { passive: true });
    }
    frame = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lower(0);
    trace?.remove();
    trace = null;
    for (const l of [rate, zone]) {
      l.el.remove();
      [l.alpha, l.text] = [0, ""];
    }
    for (const [kind, act] of whileBeating) removeEventListener(kind, act);
    Object.assign(object.style, { scale: "", translate: "", willChange: "" });
    [taps, beats, period, next, shown, omen, number, tint] = [[], [], 0, Infinity, 0, 0, 0, 0];
    squeeze = { x: 0, v: 0, dub: Infinity, hard: 0 };
    space = { x: 0, v: 0 };
  }

  // The browser takes the finger over for scrolling; the stage does not tell why a press ends.
  ground.addEventListener("pointercancel", untap);

  return {
    down(e) {
      const now = performance.now();
      before = { taps, period, next, alone, count, strength, calming };
      press = { x: e.clientX, y: e.clientY, fresh: !awake(now) };
      tap(now, now - e.timeStamp > 0 && now - e.timeStamp < 1000 ? e.timeStamp : now);
      start(now);
    },
    move(e) {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TRAVEL) untap();
    },
    up() {
      if (taps.length) room(); // a phone only allows sound when the finger lifts
      press = null;
      before = null;
    },
    leave() {
      stop();
      ground.removeEventListener("pointercancel", untap);
    },
  };
}
