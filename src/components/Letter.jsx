import { useCallback, useRef } from "react";
import { letter } from "../data/letter.js";
import Paragraph from "./Paragraph.jsx";

const objectsBefore = (n) => letter.slice(0, n).flat().filter((p) => typeof p !== "string").length;

export default function Letter() {
  // Only one story is open at a time: each paragraph hands in how to close its own, and closes the last.
  const closeLast = useRef(null);
  const onOpen = useCallback((close) => {
    if (closeLast.current !== close) closeLast.current?.();
    closeLast.current = close;
  }, []);
  return (
    <div className="letter">
      {letter.map((parts, i) => (
        <Paragraph key={i} parts={parts} firstOrder={objectsBefore(i)} onOpen={onOpen} />
      ))}
    </div>
  );
}
