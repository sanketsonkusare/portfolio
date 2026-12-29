// What the letter animations share: reading the letters off the page, and the maths of moving them.

export const HANDOVER = 90; // ms a canvas takes to give way to the real text

/** The animation under way, if any. `finish` ends it at once and leaves the page as it should be. */
export const running = { finish: null };

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const glide = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2); // slow, fast, slow; never overshoots

export const pen = () => document.createElement("canvas").getContext("2d");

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
    const area = range.getBoundingClientRect();
    if (!area.width || (onScreen && (area.bottom < 0 || area.top > innerHeight))) continue;

    if (!styles.has(parent)) {
      const css = getComputedStyle(parent);
      const size = parseFloat(css.fontSize);
      context.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
      styles.set(parent, {
        size,
        weight: css.fontWeight,
        family: css.fontFamily,
        color: css.color.match(/[\d.]+/g).slice(0, 3).map(Number),
        ascent: context.measureText("x").fontBoundingBoxAscent,
      });
    }
    const style = styles.get(parent);
    for (let i = 0; i < node.data.length; i++) {
      const char = node.data[i];
      if (/\s/.test(char)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      // Beside a hyphenated break there is a second box, for the hyphen: after the letter on the
      // same line, or before it on the line above.
      const boxes = [...range.getClientRects()];
      const r = boxes.find((box) => box.top === boxes.at(-1).top);
      if (r?.width && (!onScreen || (r.bottom > 0 && r.top < innerHeight))) letters.push({ char, x: r.left, y: r.top + style.ascent, width: r.width, style });
    }
  }
  return letters;
}

/** Pictures of the letters, each drawn once: moving pictures is cheap and glides between pixels.
 * They are drawn `fine` times larger than shown, so a letter that comes near stays sharp. */
export function printer(dpr, fine = 1.5) {
  const prints = new Map();
  return ({ char, style }) => {
    const key = `${char} ${style.weight} ${style.size} ${style.color}`;
    if (!prints.has(key)) {
      const context = pen();
      const side = Math.ceil(style.size * 2);
      const { canvas } = context;
      canvas.width = canvas.height = side * dpr * fine;
      context.scale(dpr * fine, dpr * fine);
      context.font = `${style.weight} ${style.size}px ${style.family}`;
      context.fillStyle = `rgb(${style.color.join()})`;
      context.textAlign = "center";
      context.fillText(char, side / 2, side / 2 + style.size * 0.35);
      prints.set(key, { canvas, w: side, h: side });
    }
    return prints.get(key);
  };
}
