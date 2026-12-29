import { useEffect, useRef } from "react";
import { ObjectView } from "../lib/objectView.js";
import { inlineLayout } from "../lib/objects.js";

/**
 * A small 3D object standing in a line of text. `order` is its turn in the entrance. The canvas has one pixel until
 * the object is shown and has a size: WebKit goes on showing what was drawn at the size a canvas starts with.
 */
export default function Object3D({ id, tall, order = 0, src = "/objects/me-s.webp", urgent = true }) {
  const ref = useRef(null);
  const { slot, picture } = inlineLayout(id, tall);

  useEffect(() => {
    const el = ref.current;
    const view = new ObjectView(el, id, { start: -11 });
    const watch = new ResizeObserver(() => view.resize(el.clientWidth));
    watch.observe(el);
    return () => {
      watch.disconnect();
      view.destroy();
    };
  }, [id]);

  return (
    <span className="object" data-object={id} style={{ ...slot, "--order": order }}>
      {id === "me" ? <img ref={ref} src={src} alt="" fetchPriority={urgent ? "high" : "low"} style={picture} /> : <canvas ref={ref} width={1} height={1} aria-hidden="true" style={picture} />}
    </span>
  );
}
