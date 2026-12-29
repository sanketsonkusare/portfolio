import { useEffect, useRef, useState } from "react";
import { stories } from "../data/letter.js";
import { linkTo } from "../lib/links.js";
import { morphStory } from "../lib/morph.js";
import { preload } from "../lib/objectView.js";
import Fold from "./Fold.jsx";
import Object3D from "./Object3D.jsx";
import Story from "./Story.jsx";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One paragraph of the letter, with room under it for the story of whichever phrase is pressed. */
export default function Paragraph({ parts, firstOrder }) {
  const [active, setActive] = useState(null); // the pressed phrase
  const [shown, setShown] = useState(null); // the story on the page, kept while it closes
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const phrases = useRef({});

  // Swap or show the story, then open it one frame later so the height can animate.
  useEffect(() => {
    if (!active) {
      setOpen(false);
      if (still()) setShown(null);
      return;
    }
    setShown(active);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    return () => cancelAnimationFrame(frame);
  }, [active]);

  // Bring the story into view if it opened below the fold. The page may still be too short to
  // scroll that far, so look again once the story has unfolded.
  useEffect(() => {
    if (!open) return;
    const el = root.current;
    const reveal = () => {
      const fold = el.querySelector(".fold");
      const below = fold.getBoundingClientRect().top + fold.firstElementChild.scrollHeight + 20 - innerHeight;
      const above = el.getBoundingClientRect().top - 20;
      if (below > 0 && above > 0) scrollBy({ top: Math.min(below, above), behavior: still() ? "auto" : "smooth" });
    };
    reveal();
    const again = setTimeout(reveal, 640);
    return () => clearTimeout(again);
  }, [open, shown]);

  const change = (id) =>
    morphStory(root.current, phrases.current[id ?? active], Boolean(id), () => {
      setActive(id);
      if (id) setShown(id);
    });
  const close = () => {
    phrases.current[active]?.focus({ preventScroll: true });
    change(null);
  };
  // A full set with the dumbbell: its story turns into the medal's.
  const win = () => morphStory(root.current, phrases.current[active], true, () => setShown("medal"), true);
  const press = (e, id) => {
    e.preventDefault();
    change(active === id ? null : id);
  };

  let order = firstOrder;
  return (
    <section ref={root} className="paragraph" onKeyDown={(e) => e.key === "Escape" && active && close()}>
      <p>
        {parts.map((part) => {
          if (typeof part === "string") return part;
          const { id, text, end } = part;
          const cut = text.lastIndexOf(" ") + 1; // the last word stays beside the object
          const story = stories[id];
          const link = Boolean(story.href);
          const behaviour = link
            ? linkTo(story.href)
            : {
                href: `#${id}`,
                role: "button",
                "aria-expanded": active === id,
                onClick: (e) => press(e, id),
                onKeyDown: (e) => e.key === " " && press(e, id),
                onPointerEnter: () => preload(id),
              };
          return (
            <a
              key={id}
              ref={(el) => {
                phrases.current[id] = el;
              }}
              className="phrase"
              style={{ "--tint": story.tint, "--tint-dark": story.darkTint }}
              {...behaviour}
            >
              {cut > 0 && <u>{text.slice(0, cut)}</u>}
              <span className={end ? "keep ends" : "keep"}>
                <u>{text.slice(cut)}</u>
                <Object3D id={id} order={order++} />
                {end && <span className="end">{end}</span>}
              </span>
            </a>
          );
        })}
      </p>
      <Fold open={open} onClosed={() => setShown(null)}>
        {shown && <Story key={shown} id={shown} story={stories[shown]} onClose={close} onWin={win} />}
      </Fold>
    </section>
  );
}
