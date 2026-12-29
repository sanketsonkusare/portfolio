import { linkTo } from "../lib/links.js";

/** A text, or a list of parts of which some are links: `{ text, href }`. */
export default function Words({ of }) {
  return [of].flat().map((part) =>
    typeof part === "string" ? (
      part
    ) : (
      <a key={part.href} {...linkTo(part.href)}>
        {part.text}
      </a>
    ),
  );
}
