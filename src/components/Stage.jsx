import { useEffect, useRef } from "react";
import { capture } from "../lib/capture.js";
import { tricks } from "../lib/eggs/tricks.js";
import { ObjectView } from "../lib/objectView.js";
import { stageLayout } from "../lib/objects.js";
import { smoothCorners } from "../lib/smoothCorners.js";

/** The large object in an open story. Drag to turn it. Some do more, see lib/eggs/tricks.js; `onWin` is for those. */
export default function Stage({ id, alt, onWin }) {
  const ground = useRef(null);
  const object = useRef(null);
  const tally = useRef(null);
  const win = useRef(onWin);
  useEffect(() => {
    win.current = onWin;
  }, [onWin]);

  useEffect(() => {
    const g = ground.current;
    const el = object.current;
    const view = new ObjectView(el, id, { large: true, start: -10 });
    const layout = () => {
      const [w, h] = [g.offsetWidth, g.offsetHeight];
      if (!w) return;
      g.style.clipPath = smoothCorners(w, h, 40);
      const { size, left, top } = stageLayout(id, w, h);
      Object.assign(el.style, { width: `${size}px`, height: `${size}px`, left: `${left}px`, top: `${top}px` });
      view.resize(size);
    };
    layout();
    const watch = new ResizeObserver(layout);
    watch.observe(g);

    const say = (text) => {
      const el = tally.current;
      if (text) el.textContent = text;
      el.classList.toggle("said", Boolean(text));
    };
    const trick = tricks[id]?.({ ground: g, object: el, view, say, win: () => win.current?.() });
    let from = null;
    const down = (e) => {
      if (e.button || e.ctrlKey) return; // on a Mac that opens the menu, and nobody hears of the release
      from = { x: e.clientX, yaw: view.yaw, moved: false };
      capture(g, e.pointerId);
      trick?.down?.(e);
    };
    const move = (e) => {
      if (!from) return;
      if (e.pointerType === "mouse" && !e.buttons) return up(e); // let go where nobody could see it
      from.moved ||= Math.abs(e.clientX - from.x) > 6;
      trick?.move?.(e);
      if (trick?.turns !== false && from.moved) view.drag(from.yaw + (e.clientX - from.x) * 0.13);
    };
    const up = (e) => {
      if (!from) return;
      if (!from.moved && e.type === "pointerup") trick?.tap?.();
      from = null;
      trick?.up?.();
      view.release();
    };
    // Safari would select the text beside the stage when the pointer is dragged out over it.
    const noSelection = (e) => e.preventDefault();
    g.addEventListener("selectstart", noSelection);
    g.addEventListener("mousedown", noSelection); // and the focus stays in the paragraph, so that Escape still closes the story
    g.addEventListener("pointerdown", down);
    g.addEventListener("pointermove", move);
    g.addEventListener("pointerup", up);
    g.addEventListener("pointercancel", up);
    return () => {
      watch.disconnect();
      trick?.leave?.();
      view.destroy();
      g.removeEventListener("selectstart", noSelection);
      g.removeEventListener("mousedown", noSelection);
      g.removeEventListener("pointerdown", down);
      g.removeEventListener("pointermove", move);
      g.removeEventListener("pointerup", up);
      g.removeEventListener("pointercancel", up);
    };
  }, [id]);

  return (
    <div ref={ground} className="ground" data-object={id}>
      {id === "me" ? <img ref={object} src="/objects/me.webp" alt={alt} /> : <canvas ref={object} role="img" aria-label={alt} />}
      <span ref={tally} className="tally" aria-hidden="true" />
    </div>
  );
}
