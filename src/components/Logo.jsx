import { MARK, MARK_BOX, MARK_CENTRE } from "../lib/mark.js";

/** The mark. Its colour is the text colour around it. */
export default function Logo() {
  const { x, y, w, h } = MARK_BOX;
  return (
    <svg className="logo" viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false">
      <polygon points={MARK} />
      <polygon points={MARK} transform={`rotate(180 ${MARK_CENTRE.join(" ")})`} />
    </svg>
  );
}
