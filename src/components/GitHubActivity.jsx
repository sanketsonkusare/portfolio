import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useContributions } from "../hooks/useContributions.js";
import { describeDay, emptyYear, monthLabels, toWeeks } from "../lib/contrib.js";

const CELL = 10;
const STEP = 13;
const LEFT = 30;
const TOP = 20;
const WEEKDAYS = [
  [1, "Mon"],
  [3, "Wed"],
  [5, "Fri"],
];

const SOME_YEAR = emptyYear(new Date("2026-01-03"));
const never = () => () => {};

/**
 * The last year of GitHub contributions. It loads once `load` is true; `open` says whether it is on screen.
 * `data` ({ total, days }) skips the network; tests use it.
 */
export default function GitHubActivity({ username, open = true, load = true, data }) {
  const live = useContributions(username, Boolean(data) || !load);
  const { status, total, days: loaded } = data ? { status: "ready", ...data } : live;
  // The page is built on one day and opened on another, so the grid only gets its dates in the browser.
  const dated = useSyncExternalStore(never, () => true, () => false);
  const days = useMemo(() => (loaded.length ? loaded : dated ? emptyYear() : SOME_YEAR), [loaded, dated]);
  const weeks = useMemo(() => toWeeks(days), [days]);
  const months = useMemo(() => (dated || data ? monthLabels(weeks) : []), [weeks, dated, data]);
  const scroller = useRef(null);
  const ready = status === "ready";

  // On phones the graph scrolls sideways: start at the most recent weeks.
  useEffect(() => {
    const el = scroller.current;
    if (el && open) el.scrollLeft = el.scrollWidth;
  }, [status, open]);

  // A hidden thing: the days can be played, see lib/eggs/piano.js.
  const graph = useRef(null);
  useEffect(() => {
    if (!ready || !open || !graph.current) return;
    let undo = null;
    let left = false;
    import("../lib/eggs/piano.js").then(
      ({ piano }) => left || (undo = piano(graph.current, scroller.current, days)),
      () => {},
    );
    return () => {
      left = true;
      undo?.();
    };
  }, [ready, open, days]);

  // An empty grid would look like a year without work, so say what happened instead.
  if (status === "error") return <p className="activity-note">The graph did not load. My profile has the same one.</p>;

  const width = LEFT + weeks.length * STEP - (STEP - CELL);
  const height = TOP + 7 * STEP - (STEP - CELL);
  return (
    <div className="activity">
      <div className="activity-scroll" ref={scroller}>
        <svg
          ref={graph}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ready ? `${total} GitHub contributions in the last year` : "GitHub contributions, loading"}
        >
          {months.map((m) => (
            <text key={m.col} x={LEFT + m.col * STEP} y={9}>
              {m.label}
            </text>
          ))}
          {WEEKDAYS.map(([row, name]) => (
            <text key={name} x={0} y={TOP + row * STEP + 8.5}>
              {name}
            </text>
          ))}
          {weeks.map((week, col) =>
            week.map(
              (d, row) =>
                d && (
                  <rect key={d.date} className={`level-${d.level}`} x={LEFT + col * STEP} y={TOP + row * STEP} width={CELL} height={CELL} rx={3}>
                    {ready && <title>{describeDay(d)}</title>}
                  </rect>
                ),
            ),
          )}
        </svg>
      </div>
      <div className="activity-foot">
        <span>{ready ? `${total} contributions in the last year` : "Loading"}</span>
        <span className="legend" aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} className={`level-${n}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
