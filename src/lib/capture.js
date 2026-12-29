/** Keeps a pointer with this element, also outside of it and outside the window. */
export function capture(el, id) {
  try {
    el.setPointerCapture(id);
  } catch {
    // The pointer is gone already, which only some browsers call an error. Nothing else may stop for that.
  }
}
