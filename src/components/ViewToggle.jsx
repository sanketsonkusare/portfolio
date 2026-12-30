/** Switches between the letter and the long version. It names the version it will switch to. */
export default function ViewToggle({ next, onChange }) {
  const label = next === "long" ? "Long" : "Short";
  return (
    <button type="button" className="view-toggle" aria-label={`${label} version`} onClick={() => onChange(next)}>
      {label}
    </button>
  );
}
