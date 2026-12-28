import { useRef } from "react";

const VIEWS = [
  { id: "default", label: "Default" },
  { id: "long", label: "Long" },
];

/** Switches between the letter and the long version. Left and right arrow keys work too. */
export default function Tabs({ view, onChange }) {
  const list = useRef(null);
  const onKeyDown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = VIEWS.findIndex((v) => v.id !== view);
    onChange(VIEWS[next].id);
    list.current.children[next].focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label="Version" ref={list} onKeyDown={onKeyDown}>
      {VIEWS.map((v) => (
        <button
          key={v.id}
          type="button"
          role="tab"
          id={`tab-${v.id}`}
          aria-controls={`view-${v.id}`}
          aria-selected={v.id === view}
          tabIndex={v.id === view ? 0 : -1}
          onClick={() => onChange(v.id)}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}
