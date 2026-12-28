/** Switches between the letter and the long version. It names the version it will switch to. */
export default function ViewToggle({ view, onChange }) {
  const next = view === "long" ? "default" : "long";
  const label = next === "long" ? "Long" : "Default";
  return (
    <button type="button" className="view-toggle" aria-label={`${label} version`} onClick={() => onChange(next)}>
      {label}
    </button>
  );
}
