import { useEffect, useRef, useState } from "react";
import { ObjectView } from "../lib/objectView.js";
import { inlineLayout } from "../lib/objects.js";

/** A small 3D object standing in a line of text. `order` staggers how it settles in on load. */
export default function Object3D({ id, tall, order = 0 }) {
  const ref = useRef(null);
  const [settled, setSettled] = useState(false);
  const { slot, picture } = inlineLayout(id, tall);

  useEffect(() => {
    const el = ref.current;
    const view = new ObjectView(el, id, { start: -11 });
    const watch = new ResizeObserver(() => view.resize(el.clientWidth));
    watch.observe(el);
    const timer = setTimeout(() => setSettled(true), 200 + order * 85);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
      view.destroy();
    };
  }, [id, order]);

  return (
    <span className={settled ? "object" : "object settling"} data-object={id} style={slot}>
      {id === "me" ? <img ref={ref} src="/objects/me.webp" alt="" style={picture} /> : <canvas ref={ref} aria-hidden="true" style={picture} />}
    </span>
  );
}
