import { work } from "../data/work.js";
import { pathFor } from "../lib/paths.js";

/** Leads to the work page of a company. App.jsx makes it fly. */
export default function WorkLink({ id }) {
  return (
    <a href={pathFor(id)} aria-label={`See my detailed work at ${work[id].company}`}>
      See my detailed work
    </a>
  );
}
