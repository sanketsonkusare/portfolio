// Everything on the page as loose pieces that can fly: the letters, the 3D objects, the icons, and the
// thin lines, which come apart into short strokes. Each piece knows its middle and how to look.
import { lettersIn, pen, printer } from "./letters.js";

const STROKE = 26; // px, how long the pieces of a line are

/** A picture of an outline icon. The icons are simple SVG, so their shapes can be drawn directly. */
function drawIcon(svg, box, dpr) {
  const FINE = 1.5;
  const context = pen();
  const { canvas } = context;
  canvas.width = Math.ceil(box.width * dpr * FINE);
  canvas.height = Math.ceil(box.height * dpr * FINE);
  const view = svg.viewBox.baseVal;
  const scale = Math.min(canvas.width / view.width, canvas.height / view.height);
  context.setTransform(scale, 0, 0, scale, (canvas.width - view.width * scale) / 2 - view.x * scale, (canvas.height - view.height * scale) / 2 - view.y * scale);
  for (const shape of svg.querySelectorAll("path, rect, circle, polygon")) {
    const css = getComputedStyle(shape);
    const path = new Path2D();
    const at = (name) => shape[name].baseVal.value;
    if (shape.tagName === "path") path.addPath(new Path2D(shape.getAttribute("d")));
    else if (shape.tagName === "circle") path.arc(at("cx"), at("cy"), at("r"), 0, 2 * Math.PI);
    else if (shape.tagName === "rect") path.roundRect(at("x"), at("y"), at("width"), at("height"), at("rx"));
    else path.addPath(new Path2D(`M${shape.getAttribute("points").trim().split(/\s+/).join("L")}Z`));
    const turned = shape.transform.baseVal.consolidate()?.matrix;
    context.save();
    if (turned) context.transform(turned.a, turned.b, turned.c, turned.d, turned.e, turned.f);
    if (css.fill !== "none") {
      context.fillStyle = css.fill;
      context.fill(path);
    }
    if (css.stroke !== "none") {
      Object.assign(context, { strokeStyle: css.stroke, lineWidth: parseFloat(css.strokeWidth), lineCap: css.strokeLinecap, lineJoin: css.strokeLinejoin });
      context.stroke(path);
    }
    context.restore();
  }
  return { canvas, w: box.width, h: box.height };
}

/** One pixel-high stroke of a line, in the line's colour. */
function drawStroke(length, thick, color) {
  const context = pen();
  context.canvas.width = context.canvas.height = 2;
  context.fillStyle = color;
  context.fillRect(0, 0, 2, 2);
  return { canvas: context.canvas, w: length, h: thick };
}

/**
 * All the pieces on screen. Call it while the page still shows them.
 * @param {HTMLElement} page  @param {boolean} [logo]  the logo too, if it does not stay
 * @returns {{ kind: "letter" | "object" | "icon" | "line", x: number, y: number, picture: { canvas, w, h }, char?: string, style?: object }[]}
 */
export function piecesOf(page, logo = false) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const print = printer(dpr);
  const onScreen = (r) => r.width && r.bottom > 0 && r.top < innerHeight;
  const middle = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const pieces = lettersIn(page, true).map((l) => ({ kind: "letter", char: l.char, style: l.style, x: l.x + l.width / 2, y: l.y - l.style.size * 0.35, picture: print(l) }));

  for (const el of page.querySelectorAll(".object > *, .ground > :first-child")) {
    const r = el.getBoundingClientRect();
    if (onScreen(r)) pieces.push({ kind: "object", ...middle(r), picture: { canvas: el, w: r.width, h: r.height } });
  }
  for (const svg of page.querySelectorAll(`header .theme-toggle svg, footer nav svg, .story svg${logo ? ", .logo" : ""}`)) {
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
  return pieces;
}
