/** Opens and closes its content with a height transition. Closed content is hidden from everyone. */
export default function Fold({ open, id, children, onClosed }) {
  const ended = (e) => {
    // Browsers from before 2023 change the height at once, so there only the content's hiding (its child) ends.
    if ((e.target === e.currentTarget || e.target.parentElement === e.currentTarget) && !open) onClosed?.();
  };
  return (
    <div className={open ? "fold open" : "fold"} id={id} onTransitionEnd={ended}>
      <div>{children}</div>
    </div>
  );
}
