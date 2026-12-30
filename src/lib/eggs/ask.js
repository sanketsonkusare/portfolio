// Press the large play button, and the page can be asked things, as AutoVoyce can be asked about a video. The page goes
// dim, the names that have something to say stay lit, and the letters of each answer fly out of the sentence it is about.
// It all happens in the story's own place. There is no AI in it: see data/questions.js and answers.js.
//
// The words on the page are never touched. A veil in the colour of the page lies over them, thinner where there is light.
import { opening, questions, starters, unknown } from "../../data/questions.js";
import "./ask.css";
import { clamp, mix, pen } from "../letters.js";
import { flyWords } from "../morph.js";
import { about, complete, follow, understand } from "./answers.js";
import { found } from "./nest.js";

const ENOUGH = 3; // different questions answered, and it counts
const DARKEN = 0.6; // seconds until the page is dim, and until it is as before
const SHINE = 3200; // ms the sentence of an answer stays lit
const FLASH = 9; // 1/s, how fast a light changes
// How much of the ink shows. At these strengths the veil mixes with the dark page without a rounding error;
// at others a word would stand in a box, one step darker than the page.
const [DIM, FAINT, LIT] = [1 - 204 / 255, 1 - 121 / 255, 1 - 68 / 255];
const TYPING = { letter: 36, erase: 13, wait: 2300, begin: 500 }; // ms, how the empty line writes its suggestions

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const byTouch = () => matchMedia("(hover: none) and (pointer: coarse)").matches;
const smooth = (x) => x * x * (3 - 2 * x);
const rgb = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number);
const get = (id) => questions.find((q) => q.id === id);

/** Where the ink of the letter is, in the page's own pixels, word by word; `name` says it is in full ink also as usual. */
function readInk(letter) {
  const range = document.createRange();
  const parts = [];
  const add = (r, rest) => parts.push({ x: r.left + scrollX, y: r.top + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY, ...rest });
  for (const p of letter.querySelectorAll(".paragraph > p")) {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const topic = (node.parentElement.closest(".phrase")?.querySelector(".object") ?? null)?.dataset.object ?? null;
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (!node.matches(".object")) continue;
        const [r, em] = [node.getBoundingClientRect(), parseFloat(getComputedStyle(node).fontSize)];
        // Its slot is smaller than the picture, which stands taller and has a shadow below.
        add({ left: r.left - 0.26 * em, right: r.right + 0.08 * em, top: r.bottom - 1.32 * em, bottom: r.bottom + 0.68 * em }, { p, topic, name: true });
        continue;
      }
      const name = Boolean(node.parentElement.closest("u"));
      for (const { 0: run, index } of node.data.matchAll(/\S+/g)) {
        range.setStart(node, index);
        range.setEnd(node, index + run.length);
        // Two of them if the word is broken over two lines. Slanting letters lean out a little.
        for (const r of range.getClientRects()) if (r.width) add({ left: r.left - (index || !topic ? 1.5 : 0), right: r.right + 1.5, top: r.top, bottom: r.bottom }, { p, topic, name });
      }
    }
  }
  return parts;
}

/** The veil: one canvas over the whole page. It moves with the page, so scrolling costs nothing. */
function hangVeil(letter, story) {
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
  const usual = ink.reduce((all, c, i) => all + (quiet[i] - paper[i]) / (c - paper[i]), 0) / 3;
  let parts = [];
  let hole = null; // the story itself is not covered
  let around = -1;
  let dark = 0;
  let goal = 1; // how dark it shall be
  let light = () => DIM; // how brightly a part shall shine
  let frame = 0;
  let last = 0;
  let over = null;

  const paint = () => {
    const thick = (shown) => Math.round((1 - shown) * 255);
    const fill = (alpha, x, y, w, h) => {
      context.clearRect(x, y, w, h);
      if (!alpha) return;
      context.globalAlpha = alpha / 255;
      context.fillRect(x, y, w, h);
    };
    const d = smooth(dark);
    const outside = thick(mix(1, DIM, d));
    const all = outside !== around;
    if (all) {
      fill((around = outside), 0, 0, canvas.width, canvas.height);
      context.clearRect(hole.x, hole.y, hole.w, hole.h);
    }
    for (const p of parts) {
      const alpha = thick(mix(p.name ? 1 : usual, p.now, d));
      if (all || alpha !== p.was) fill((p.was = alpha), p.x, p.y, p.w, p.h);
    }
  };
  const step = (now) => {
    const dt = still() ? 10 : Math.min(34, Math.max(0, now - last)) / 1000;
    last = now;
    dark = clamp(dark + Math.sign(goal - dark) * (dt / DARKEN));
    if (Math.abs(goal - dark) < 0.001) dark = goal;
    let busy = dark !== goal;
    for (const p of parts) {
      const to = light(p);
      p.now += (to - p.now) * (1 - Math.exp(-FLASH * dt));
      if (Math.abs(to - p.now) < 0.003) p.now = to;
      else busy = true;
    }
    paint();
    if (!goal && !dark) return over?.();
    frame = busy ? requestAnimationFrame(step) : 0;
  };
  const go = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  return {
    measure() {
      const [w, h] = [root.clientWidth, root.scrollHeight];
      Object.assign(canvas, { width: w, height: h }); // the edges fall between words, so it need not be fine
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
      context.fillStyle = page;
      around = -1;
      const box = story.getBoundingClientRect();
      hole = { x: Math.floor(box.left + scrollX) - 14, y: Math.floor(box.top + scrollY), w: Math.ceil(box.width) + 28, h: Math.ceil(box.height) };
      const before = parts;
      parts = readInk(letter).map((p, i) => {
        const [x, y] = [Math.round(p.x), Math.floor(p.y)];
        return { ...p, x, y, w: Math.ceil(p.right) - x, h: Math.ceil(p.bottom) - y, now: before[i]?.now ?? (p.name ? 1 : usual), was: -1 };
      });
      paint();
    },
    /** @param {(part: { p: HTMLElement, topic: string | null, name: boolean }) => number} how */
    light(how) {
      light = how;
      go();
    },
    lift(then) {
      goal = 0;
      over = then;
      go();
    },
    remove() {
      cancelAnimationFrame(frame);
      canvas.remove();
    },
  };
}

/** The line one asks in. While it is empty it writes suggestions by itself; a question that is begun it completes. */
function buildLine({ onAsk, onType }) {
  const form = document.createElement("form");
  form.className = "ask-line";
  form.innerHTML = `<span class="ask-ghost" aria-hidden="true"><i></i><b></b></span>
    <input type="text" aria-label="${opening}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="70">
    <button type="submit">Ask</button>`;
  const input = form.querySelector("input");
  const [typed, rest] = form.querySelectorAll(".ask-ghost > *");
  let offers = []; // questions it suggests, in turn
  let at = 0;
  let shown = 0; // letters of the suggestion written so far
  let timer = 0;

  const offer = () => offers[at % offers.length];
  const write = () => {
    typed.textContent = "";
    rest.textContent = input.value ? "" : offer().ask.slice(0, shown);
  };
  const next = (ms, then) => {
    clearTimeout(timer);
    timer = setTimeout(then, ms);
  };
  const grow = () => {
    shown++;
    write();
    if (shown < offer().ask.length) next(TYPING.letter * (offer().ask[shown - 1] === " " ? 1.5 : 1), grow);
    else if (offers.length > 1) next(TYPING.wait, shrink);
  };
  const shrink = () => {
    shown--;
    write();
    if (shown > 0) return next(TYPING.erase, shrink);
    at++;
    next(260, grow);
  };
  const suggest = (list, wait = TYPING.begin) => {
    offers = list;
    [at, shown] = [0, 0];
    if (still()) shown = offers[0].ask.length;
    write();
    if (!still()) next(wait, grow);
  };
  /** The question that goes on as the text begins, if all of it fits in the line. */
  const goesOn = () => (input.value.trim().length > 1 && input.scrollWidth <= input.clientWidth ? complete(input.value, questions) : null);

  input.addEventListener("input", () => {
    clearTimeout(timer);
    if (!input.value) suggest(offers, 900);
    else {
      typed.textContent = input.value;
      rest.textContent = goesOn()?.ask.slice(input.value.replace(/^\s+/, "").length) ?? "";
    }
    onType(input.value);
  });
  input.addEventListener("keydown", (e) => {
    const end = input.selectionStart === input.value.length;
    if ((e.key !== "Tab" || e.shiftKey) && !(e.key === "ArrowRight" && end)) return;
    if (!input.value || !rest.textContent) return;
    e.preventDefault();
    input.value = goesOn().ask;
    input.dispatchEvent(new Event("input"));
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    const meant = text ? (goesOn() ?? undefined) : offer();
    input.value = "";
    onAsk(text, meant);
  });
  return { form, input, suggest, stop: () => clearTimeout(timer) };
}

/** Opens the conversation in the story of `ground`. `onOver` is called when it is over and nothing is left of it. */
function talk(ground, onOver) {
  const root = document.documentElement;
  const story = ground.closest(".story");
  const letter = ground.closest(".letter");
  const place = story.querySelector(".story-text");
  const touch = byTouch();
  const phraseOf = (topic) => letter.querySelector(`.phrase [data-object="${topic}"]`)?.closest(".phrase");
  const lineOf = (topic) => phraseOf(topic)?.closest("p") ?? null;

  const box = document.createElement("div");
  box.className = "ask";
  const asked = document.createElement("p");
  asked.className = "ask-asked";
  const said = document.createElement("div");
  said.className = "ask-said";
  said.setAttribute("aria-live", "polite");
  const answer = document.createElement("p");
  answer.textContent = opening;
  said.append(answer);

  const veil = hangVeil(letter, story);
  const seen = new Set();
  let last = null; // the question answered last
  let sentence = null; // the paragraph that is lit
  let shining = 0;
  let leaving = false;
  let acting = 0;

  /** The names that can be asked about are lit; while one types, only the one that is meant. */
  const relight = (meant) =>
    veil.light((part) => {
      if (part.p === sentence) return 1;
      if (!part.topic) return DIM;
      if (meant) return part.topic === meant.topic ? 1 : FAINT;
      return part.name ? LIT : FAINT;
    });

  const reply = (question, text) => {
    clearTimeout(acting);
    clearTimeout(shining);
    const parts = [question?.answer ?? unknown].flat();
    const from = question?.topic ? lineOf(question.topic) : null;
    sentence = from;
    relight();
    flyWords(said, from ? [from, letter] : [letter], () => {
      asked.textContent = question && question.ask !== "Hello" ? question.ask : text;
      answer.replaceChildren(
        ...parts.map((part) => (typeof part === "string" ? part : Object.assign(document.createElement("a"), { textContent: part.text, href: part.href, target: "_blank", rel: "noopener noreferrer" }))),
      );
    });
    shining = setTimeout(() => {
      sentence = null;
      relight();
    }, SHINE);
    if (question) {
      seen.add(question.id);
      last = question;
      if (seen.size === ENOUGH) found("ask");
    }
    if (question?.does === "write") acting = setTimeout(writeToMe, still() ? 1200 : 1900);
    line.suggest([question ? follow(question, questions, seen) : follow(last ?? get("auto"), questions, seen)], 1000);
    if (touch) line.input.blur(); // the keyboard would cover the answer
    else line.input.focus({ preventScroll: true });
  };
  const writeToMe = () => {
    leave();
    letter.querySelector('.phrase[href="#mail"][aria-expanded="false"]')?.click();
  };

  const line = buildLine({
    onAsk: (text, meant) => reply(meant ?? understand(text, questions, last), text),
    onType(text) {
      clearTimeout(acting);
      relight(text.trim().length > 2 ? (complete(text, questions) ?? understand(text, questions, last)) : null);
    },
  });
  box.append(asked, said, line.form);

  // ---- what the visitor does meanwhile
  const listening = new AbortController();
  const listen = (target, kind, does, capture = true) => target.addEventListener(kind, does, { capture, signal: listening.signal });
  // Keys pressed here are for this line, not for the page: no words are spelled, no story closes.
  for (const kind of ["keydown", "keyup"])
    listen(window, kind, (e) => {
      if (e.key === "Escape" && kind === "keydown") {
        e.stopPropagation();
        return leave();
      }
      if (box.contains(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length > 1 || e.target.closest?.("a, button") && e.key === " ") return;
      e.stopPropagation();
      if (kind === "keydown") line.input.focus({ preventScroll: true }); // and the letter lands in it
    });
  listen(box, "keydown", (e) => e.stopPropagation(), false);
  listen(box, "keyup", (e) => e.stopPropagation(), false);

  const nameAt = (e) => {
    const phrase = e.target.closest?.(".letter .phrase");
    const topic = phrase?.querySelector(".object")?.dataset.object;
    return topic && topic !== "cv" ? about(topic, questions, seen) : null; // the résumé is a real link, also now
  };
  listen(window, "click", (e) => {
    const question = nameAt(e);
    if (!question) return;
    e.preventDefault();
    e.stopPropagation();
    line.input.value = "";
    reply(question, "");
  });
  // The focus stays where it is, or a name would keep a ring around it, and what is typed next would go to the button.
  listen(window, "mousedown", (e) => (nameAt(e) || e.target.closest?.(".ask-line button")) && e.preventDefault());
  let pressed = null;
  listen(window, "pointerdown", (e) => {
    pressed = !e.button && !box.contains(e.target) && !ground.contains(e.target) && !nameAt(e) ? { x: e.clientX, y: e.clientY } : null;
  });
  // A click elsewhere ends it. Scrolling with a finger or selecting text is not a click.
  listen(window, "pointerup", (e) => pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8 && leave());
  listen(window, "resize", () => veil.measure());
  let first = true;
  const watch = new ResizeObserver(() => (first ? (first = false) : veil.measure()));
  watch.observe(letter);

  /** The conversation gives way to the story, and the light comes back. */
  function leave() {
    if (leaving) return;
    leaving = true;
    line.stop();
    clearTimeout(acting);
    clearTimeout(shining);
    listening.abort();
    root.classList.remove("asking-now");
    box.inert = true;
    sentence = null;
    veil.lift(end);
  }
  function end() {
    leaving = true;
    line.stop();
    clearTimeout(acting);
    clearTimeout(shining);
    listening.abort();
    watch.disconnect();
    veil.remove();
    box.remove();
    root.classList.remove("asking", "asking-now");
    onOver();
  }

  veil.measure();
  root.classList.add("asking");
  place.append(box);
  requestAnimationFrame(() => leaving || root.classList.add("asking-now"));
  relight();
  line.suggest(starters.map(get), still() ? 0 : 900);
  if (!touch) line.input.focus({ preventScroll: true });
  return { leave, end };
}

/** The large button gives way under the finger, and stays in a little while it can be asked. */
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

/** Press play, and ask. */
export function ask({ ground, object }) {
  const button = pushButton(object);
  let talking = null;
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
      if (talking) return talking.leave();
      button.latch(true);
      talking = talk(ground, () => {
        talking = null;
        button.latch(false);
      });
    },
    leave() {
      talking?.end();
      button.leave();
    },
  };
}
