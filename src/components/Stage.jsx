import { useEffect, useRef } from "react";
import { ObjectView } from "../lib/objectView.js";
import { stageLayout } from "../lib/objects.js";
import { smoothCorners } from "../lib/smoothCorners.js";

/** The large object in an open story. Drag to turn it. */
export default function Stage({ id, alt }) {
  const ground = useRef(null);
  const object = useRef(null);

  useEffect(() => {
    const g = ground.current;
    const el = object.current;
    const view = new ObjectView(el, id, { large: true, start: -10 });
    const layout = () => {
      const [w, h] = [g.offsetWidth, g.offsetHeight];
      if (!w) return;
      g.style.clipPath = smoothCorners(w, h, 58);
      const { size, left, top } = stageLayout(id, w, h);
      Object.assign(el.style, { width: `${size}px`, height: `${size}px`, left: `${left}px`, top: `${top}px` });
      view.resize(size);
    };
    layout();
    const watch = new ResizeObserver(layout);
    watch.observe(g);

    let from = null;
    const down = (e) => {
      if (e.button) return;
      from = { x: e.clientX, yaw: view.yaw };
      g.setPointerCapture(e.pointerId);
    };
    const move = (e) => from && view.drag(from.yaw + (e.clientX - from.x) * 0.13);
    const up = () => {
      if (!from) return;
      from = null;
      view.release();
    };
    g.addEventListener("pointerdown", down);
    g.addEventListener("pointermove", move);
    g.addEventListener("pointerup", up);
    g.addEventListener("pointercancel", up);
    return () => {
      watch.disconnect();
      view.destroy();
      g.removeEventListener("pointerdown", down);
      g.removeEventListener("pointermove", move);
      g.removeEventListener("pointerup", up);
      g.removeEventListener("pointercancel", up);
    };
  }, [id]);

  return (
    <div ref={ground} className="ground" data-object={id}>
      {id === "me" ? <img ref={object} src="/objects/me.webp" alt={alt} /> : <canvas ref={object} role="img" aria-label={alt} />}
    </div>
  );
}
