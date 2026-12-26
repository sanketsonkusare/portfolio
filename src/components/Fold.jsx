/** Opens and closes its content with a height transition. Closed content is hidden from everyone. */
export default function Fold({ open, id, children, onClosed }) {
  const ended = (e) => {
    if (e.target === e.currentTarget && !open) onClosed?.();
  };
  return (
    <div className={open ? "fold open" : "fold"} id={id} onTransitionEnd={ended}>
      <div>{children}</div>
    </div>
  );
}
