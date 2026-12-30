// Everything on the page as loose pieces that can fly: the letters, the 3D objects, the icons, the eggs, and the
// thin lines, which come apart into short strokes. Each piece knows its middle and how to look.
import { broken, lettersIn, pen, printer, running, stamp } from "./letters.js";
import { extra, fronts } from "./pictures.js";

const STROKE = 26; // px, how long the pieces of a line are
const EDGE = 3; // px around an egg, for what sticks out of it

/** Draws a simple SVG, shape by shape, into the box x, y, w, h. */
function drawSvg(context, svg, x, y, w, h) {
  const view = svg.viewBox.baseVal;
  const scale = Math.min(w / view.width, h / view.height);
  context.save();
  context.translate(x + (w - view.width * scale) / 2, y + (h - view.height * scale) / 2);
  context.scale(scale, scale);
  context.translate(-view.x, -view.y);
  for (const shape of svg.querySelectorAll("path, rect, circle, polygon, text")) {
    const css = getComputedStyle(shape);
    const turned = shape.transform.baseVal.consolidate()?.matrix;
    context.save();
    if (turned) context.transform(turned.a, turned.b, turned.c, turned.d, turned.e, turned.f);
    context.fillStyle = css.fill;
    if (shape.tagName === "text") {
      context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      context.textAlign = "center";
      context.fillText(shape.textContent, shape.x.baseVal[0].value, shape.y.baseVal[0].value);
      context.restore();
      continue;
    }
    const path = new Path2D();
    const at = (name) => shape[name].baseVal.value;
    if (shape.tagName === "path") path.addPath(new Path2D(shape.getAttribute("d")));
    else if (shape.tagName === "circle") path.arc(at("cx"), at("cy"), at("r"), 0, 2 * Math.PI);
    else if (shape.tagName === "rect") path.roundRect(at("x"), at("y"), at("width"), at("height"), at("rx"));
    else path.addPath(new Path2D(`M${shape.getAttribute("points").trim().split(/\s+/).join("L")}Z`));
    if (css.fill !== "none") context.fill(path);
    if (css.stroke !== "none") {
      Object.assign(context, { strokeStyle: css.stroke, lineWidth: parseFloat(css.strokeWidth), lineCap: css.strokeLinecap, lineJoin: css.strokeLinejoin });
      context.stroke(path);
    }
    context.restore();
  }
  context.restore();
}

/** A picture of an outline icon. */
function drawIcon(svg, box, dpr) {
  const FINE = 1.5;
  const context = pen();
  const { canvas } = context;
  canvas.width = Math.ceil(box.width * dpr * FINE);
  canvas.height = Math.ceil(box.height * dpr * FINE);
  drawSvg(context, svg, 0, 0, canvas.width, canvas.height);
  return { canvas, w: box.width, h: box.height };
}

/** Brighter, as the CSS filter does it. Safari's canvas has no filters. */
function brighten(context, side, factor) {
  const data = context.getImageData(0, 0, side, side);
  for (let i = 0; i < data.data.length; i++) if (i % 4 < 3) data.data[i] *= factor; // it clamps by itself
  context.putImageData(data, 0, 0);
}

/**
 * An egg of the nest as it is now, whole or broken with what it holds, layer upon layer as in Nest.jsx.
 * It sits on whole pixels, so nobody sees it take the place of the real one.
 */
function eggPiece(egg, dpr) {
  const box = egg.querySelector(".shell").getBoundingClientRect();
  const snap = (n) => Math.round(n * dpr);
  const [left, top] = [snap(box.left - EDGE), snap(box.top - EDGE)];
  const side = snap(box.width + 2 * EDGE);
  const context = pen();
  const { canvas } = context;
  canvas.width = canvas.height = side;
  context.imageSmoothingQuality = "high";
  const lay = (context, { image }, at, r) => {
    const cell = image.naturalHeight;
    const [x, y] = [snap(r.left) - left, snap(r.top) - top];
    context.drawImage(image, at * cell, 0, cell, cell, x, y, snap(r.right) - left - x, snap(r.bottom) - top - y);
  };
  const shells = extra("eggs");
  const inside = egg.querySelector(".inside");
  if (!inside) lay(context, shells, 0, box);
  else {
    lay(context, shells, 1, box); // the back wall, what stands in it, and the front wall
    const svg = inside.querySelector("svg");
    const r = (svg ?? inside).getBoundingClientRect();
    if (svg) drawSvg(context, svg, r.left * dpr - left, r.top * dpr - top, r.width * dpr, r.height * dpr);
    else {
      const thing = pen();
      thing.canvas.width = thing.canvas.height = side;
      thing.imageSmoothingQuality = "high";
      lay(thing, fronts(), Number(inside.style.getPropertyValue("--at")), r);
      const light = getComputedStyle(inside).filter.match(/brightness\(([\d.]+)\)/);
      if (light) brighten(thing, side, Number(light[1]));
      context.drawImage(thing.canvas, 0, 0);
    }
    lay(context, shells, 2, box);
  }
  return { kind: "egg", x: (left + side / 2) / dpr, y: (top + side / 2) / dpr, picture: { canvas, w: side / dpr, h: side / dpr } };
}

/** One pixel-high stroke of a line, in the line's colour. */
function drawStroke(length, thick, color) {
  const context = pen();
  context.canvas.width = context.canvas.height = 2;
  context.fillStyle = color;
  context.fillRect(0, 0, 2, 2);
  return { canvas: context.canvas, w: length, h: thick };
}

const calm = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1000 }) : setTimeout(go, 60)));

/** Measures and prints the letters of the page a bit at a time while nothing else happens, so that lifting them off later is quick. */
export async function rehearse() {
  const print = printer(Math.min(devicePixelRatio || 1, 2));
  const paper = pen(); // a picture takes longest the first time it is drawn
  for (const part of document.querySelectorAll(".bar, .view:not([hidden]) :is(p, h2, h3, .line)")) {
    await calm();
    if (!running.finish && part.isConnected) lettersIn(part, true).forEach((l) => stamp(paper, print(l)));
  }
}

/**
 * All the pieces on screen. Call it while the page still shows them.
 * @param {HTMLElement} page  @param {boolean} [logo]  the logo too, if it does not stay
 * @returns {{ kind: "letter" | "object" | "icon" | "egg" | "line", x: number, y: number, picture: { canvas, w, h }, char?: string, style?: object }[]}
 */
export function piecesOf(page, logo = false) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const print = printer(dpr);
  const onScreen = (r) => r.width && r.bottom > 0 && r.top < innerHeight;
  const middle = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const pieces = lettersIn(page, true).map((l) => ({ kind: "letter", char: l.char, style: l.style, x: l.x + l.width / 2, y: l.y - l.style.size * 0.35, picture: print(l) }));

  for (const el of page.querySelectorAll(".object > *, .ground > :first-child")) {
    const r = el.getBoundingClientRect();
    if (onScreen(r) && !broken(el)) pieces.push({ kind: "object", ...middle(r), picture: { canvas: el, w: r.width, h: r.height } });
  }
  for (const svg of page.querySelectorAll(`header .theme-toggle svg, footer nav svg, .story svg${logo ? ", header .logo" : ""}`)) {
    const r = svg.getBoundingClientRect();
    if (onScreen(r)) pieces.push({ kind: "icon", ...middle(r), picture: drawIcon(svg, r, dpr) });
  }
  const color = getComputedStyle(document.documentElement).getPropertyValue("--line");
  for (const bar of page.querySelectorAll(".bar")) {
    const r = bar.getBoundingClientRect();
    const under = bar.tagName === "HEADER";
    const y = under ? r.bottom - 0.5 : r.top + 0.5;
    if (y < 0 || y > innerHeight) continue;
    const count = Math.ceil(r.width / STROKE);
    const picture = drawStroke(r.width / count + 0.5, 1, color);
    for (let i = 0; i < count; i++) pieces.push({ kind: "line", x: r.left + (r.width * (i + 0.5)) / count, y, picture });
  }
  // The nest at the foot. If its pictures are not there yet, it stays on the page, see `data-lifted` in index.css.
  const nest = page.querySelector(".nest");
  if (nest) {
    const ready = extra("eggs").ready && fronts().ready;
    nest.toggleAttribute("data-lifted", ready);
    if (ready) for (const egg of nest.querySelectorAll(".egg")) if (onScreen(egg.getBoundingClientRect())) pieces.push(eggPiece(egg, dpr));
  }
  return pieces;
}
