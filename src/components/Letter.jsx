import { letter } from "../data/letter.js";
import Paragraph from "./Paragraph.jsx";

const objectsBefore = (n) => letter.slice(0, n).flat().filter((p) => typeof p !== "string").length;

export default function Letter() {
  return (
    <div className="letter">
      {letter.map((parts, i) => (
        <Paragraph key={i} parts={parts} firstOrder={objectsBefore(i)} />
      ))}
    </div>
  );
}
