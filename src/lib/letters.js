// What the letter animations share: reading the letters off the page, and the maths of moving them.

export const HANDOVER = 90; // ms a canvas takes to give way to the real text

/** The animation under way, if any. `finish` ends it at once and leaves the page as it should be. */
export const running = { finish: null };

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const glide = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2); // slow, fast, slow; never overshoots

/** A picture that did not load. Drawing it on a canvas is an error. */
export const broken = (picture) => picture.complete && !picture.naturalWidth;

export const pen = () => document.createElement("canvas").getContext("2d");

// What was measured and printed before is used again, as long as it still fits.
let measured = new WeakMap(); // for each text on the page: its lines, and where in them each letter is
let ascents = new Map(); // for each font
let prints = new Map();
globalThis.document?.fonts?.addEventListener("loadingdone", () => {
  measured = new WeakMap();
  ascents = new Map();
  prints = new Map();
});

/** Where each letter of a text is, from the corner of its first line. Asking the browser takes long, so it is asked once. */
function lettersOf(node, lines, range) {
  const { left, top } = lines[0];
  const same = (a, b) => Math.abs(a - b) < 0.02;
  const known = measured.get(node);
  if (known?.data === node.data && known.lines.length === lines.length && known.lines.every((l, i) => same(l.x, lines[i].left - left) && same(l.y, lines[i].top - top) && same(l.width, lines[i].width) && same(l.height, lines[i].height)))
    return known.letters;
  const letters = [];
  for (let i = 0; i < node.data.length; i++) {
    const char = node.data[i];
    if (/\s/.test(char)) continue;
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    // Beside a hyphenated break there is a second box, for the hyphen: after the letter on the
    // same line, or before it on the line above.
    const boxes = [...range.getClientRects()];
    const r = boxes.find((box) => box.top === boxes.at(-1).top);
    if (r?.width) letters.push({ char, x: r.left - left, y: r.top - top, width: r.width, height: r.height });
  }
  measured.set(node, { data: node.data, lines: lines.map((l) => ({ x: l.left - left, y: l.top - top, width: l.width, height: l.height })), letters });
  return letters;
}

/** Red, green and blue, each to 255. A mixed colour comes from the browser as "color(srgb 0.54 0.53 0.51)". */
export const rgbOf = (css) => css.match(/[\d.]+/g).slice(0, 3).map((n) => (css.startsWith("color(") ? Math.round(n * 255) : Number(n)));

/**
 * Every visible letter in `root`, with where its baseline starts and how it looks.
 * With `onScreen`, letters outside the window are left out.
 */
export function lettersIn(root, onScreen = false) {
  const letters = [];
  const styles = new Map();
  const context = pen();
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!node.data.trim() || parent.closest("svg, [role=status], dt, .note")) continue;
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()];
    if (!lines.some((l) => l.width) || (onScreen && !lines.some((l) => l.bottom >= 0 && l.top <= innerHeight))) continue;

    if (!styles.has(parent)) {
      const css = getComputedStyle(parent);
      const size = parseFloat(css.fontSize);
      const font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
      if (!ascents.has(font)) {
        context.font = font;
        ascents.set(font, context.measureText("x").fontBoundingBoxAscent ?? size * 1.015); // Firefox before 116 does not tell; this is Host Grotesk's
      }
      styles.set(parent, { size, weight: css.fontWeight, family: css.fontFamily, color: rgbOf(css.color), ascent: ascents.get(font) });
    }
    const style = styles.get(parent);
    const { left, top } = lines[0];
    for (const { char, x, y, width, height } of lettersOf(node, lines, range)) {
      if (!onScreen || (top + y + height > 0 && top + y < innerHeight)) letters.push({ char, x: left + x, y: top + y + style.ascent, width, style });
    }
  }
  return letters;
}

const PRINTS = 800; // how many are kept for the next animation; a page in one theme needs about 150
let ruler = null; // only measures

/** Pictures of the letters, each drawn once: moving pictures is cheap and glides between pixels.
 * They are drawn `fine` times larger than shown, so a letter that comes near stays sharp. Draw them with `stamp`. */
export function printer(dpr, fine = 1.5) {
  const scale = dpr * fine;
  return ({ char, style }) => {
    const { size, weight, family, color } = style;
    const key = `${char} ${weight} ${size} ${color} ${scale} ${family}`;
    const made = prints.get(key);
    if (made) return made;
    const side = Math.ceil(size * 2);
    const full = Math.trunc(side * scale);
    // Only the part with ink is kept: most of the square is empty, and drawing nothing takes time too.
    ruler ??= pen();
    ruler.font = `${weight} ${size}px ${family}`;
    ruler.textAlign = "center";
    const ink = ruler.measureText(char);
    const [middle, base] = [side / 2, side / 2 + size * 0.35];
    const from = (v) => Math.max(0, Math.floor(v * scale) - 2);
    const to = (v) => Math.min(full, Math.ceil(v * scale) + 2);
    const [x, y] = [from(middle - ink.actualBoundingBoxLeft), from(base - ink.actualBoundingBoxAscent)];
    const [w, h] = [Math.max(1, to(middle + ink.actualBoundingBoxRight) - x), Math.max(1, to(base + ink.actualBoundingBoxDescent) - y)];
    const context = pen();
    const { canvas } = context;
    canvas.width = w;
    canvas.height = h;
    context.setTransform(scale, 0, 0, scale, -x, -y);
    context.font = ruler.font;
    context.fillStyle = `rgb(${color.join()})`;
    context.textAlign = "center";
    context.fillText(char, middle, base);
    const unit = side / full;
    const print = { canvas, w: w * unit, h: h * unit, left: x * unit - middle, top: y * unit - middle };
    if (prints.size >= PRINTS) prints = new Map();
    prints.set(key, print);
    return print;
  };
}

/** Draws a picture with its middle at x, y. A print holds only the inked part of its letter, so it says where that is. */
export function stamp(context, { canvas, w, h, left = -w / 2, top = -h / 2 }, x = 0, y = 0) {
  context.drawImage(canvas, x + left, y + top, w, h);
}
