import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { canType, EGGS, foundOnServer, foundSoFar, subscribe, withinReach } from "../lib/eggs/nest.js";
import { extra } from "../lib/pictures.js";
import Logo from "./Logo.jsx";

// The order of the objects in public/objects/fronts.webp, see lib/pictures.js.
const FRONTS = ["devrev", "voice", "pose", "aroven", "auto", "lift", "flute", "mail", "cv", "cells"];

/** What peeks out of a broken egg. */
function Inside({ id }) {
  const { object } = EGGS[id];
  if (object) return <i className="inside" data-object={object} style={{ "--at": FRONTS.indexOf(object) }} />;
  if (id === "hold")
    return (
      <i className="inside drawn">
        <Logo />
      </i>
    );
  if (id === "bulb" || id === "piano")
    return (
      <i className="inside drawn lines">
        <svg viewBox="0 0 30 24" aria-hidden="true">
          {id === "bulb" ? <path d="M12.5 16.5c0-2-2.5-3-2.5-6a5 5 0 0 1 10 0c0 3-2.5 4-2.5 6zM13 19.5h4" /> : <path d="M12 17V6.5l8-1.7v10.4M12 17a2.2 1.8 0 1 1-4.4 0a2.2 1.8 0 0 1 4.4 0zM20 15.2a2.2 1.8 0 1 1-4.4 0a2.2 1.8 0 0 1 4.4 0z" />}
        </svg>
      </i>
    );
  const text = { word: "abc", console: ">_", shake: "?!" }[id];
  return (
    <i className="inside drawn">
      <svg viewBox="0 0 30 24" aria-hidden="true">
        <text x="15" y="17" textAnchor="middle" transform={id === "shake" ? "rotate(-14 15 12)" : undefined}>
          {text}
        </text>
      </svg>
    </i>
  );
}

const QUIET = 2600; // ms the page is still before the first hint comes

/** Until something is found, one quiet line where the eggs will be. */
function FirstHint() {
  const [hint, setHint] = useState("");
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;
    const look = () => {
      // Not during the opening, nor while the objects still settle in.
      if (root.matches(".intro, .waiting, .opening, .arriving")) return (timer = setTimeout(look, 300));
      timer = setTimeout(() => setHint(canType() ? "type “arise”" : "hold the logo"), QUIET);
    };
    look();
    return () => clearTimeout(timer);
  }, []);
  return hint && <p className="first-hint">{hint}</p>;
}

/** The eggs at the bottom of the page. They only appear once the first hidden thing is found. */
export default function Nest() {
  const found = useSyncExternalStore(subscribe, foundSoFar, foundOnServer);
  const [before] = useState(() => new Set()); // what was found before this moment, so only new ones crack
  const [fresh, setFresh] = useState(null);
  const [note, setNote] = useState("");
  const timer = useRef(0);

  useEffect(() => {
    foundSoFar().forEach((id) => before.add(id));
    return subscribe((id) => setFresh(id));
  }, [before]);

  const say = (text, ms = 3200) => {
    clearTimeout(timer.current);
    setNote(text);
    timer.current = setTimeout(() => setNote(""), ms);
  };
  const total = found.length ? withinReach().length : 0;
  useEffect(() => {
    if (!fresh) return;
    const count = foundSoFar().length;
    const wait = count === 1 ? 1500 : 700; // when the shell has just broken
    const left = withinReach().length - count;
    const t = setTimeout(() => say(left ? (count === 1 ? `You found an egg. ${left} more are hidden.` : `${EGGS[fresh].name}. ${left} to go.`) : "That is all of them.", 5000), wait);
    return () => clearTimeout(t);
  }, [fresh]);

  // The page's animations take the eggs along, and draw them from this picture, see lib/pieces.js.
  useEffect(() => {
    if (total) extra("eggs");
  }, [total]);

  if (!total) return <FirstHint />;
  const rest = withinReach().filter((id) => !found.includes(id));
  return (
    <div className={fresh && found.length === 1 ? "nest rising" : "nest"} style={{ "--eggs": total }}>
      <p role="status" className={note ? "nest-note said" : "nest-note"}>
        {note || "\u00a0"}
      </p>
      {Array.from({ length: total }, (_, i) => {
        const id = found[i];
        const hint = rest[i - found.length];
        const label = id ? EGGS[id].name : "An egg that is still whole. Press for a hint";
        return (
          <button
            key={i}
            type="button"
            className={id ? `egg broken${id === fresh ? " breaking" : ""}` : "egg"}
            style={{ "--i": i }}
            aria-label={label}
            onClick={(e) => {
              if (id) return say(EGGS[id].name);
              e.currentTarget.animate({ rotate: ["0deg", "-13deg", "10deg", "-6deg", "3deg", "0deg"] }, { duration: 520, easing: "ease-out" });
              EGGS[hint].ask?.();
              say(EGGS[hint].hint);
            }}
          >
            {id ? (
              <>
                <i className="shell back" />
                <Inside id={id} />
                <i className="shell front" />
                {id === fresh && <i className="shell cap" />}
                {id === fresh && <i className="shell whole" />}
              </>
            ) : (
              <i className="shell whole" />
            )}
          </button>
        );
      })}
    </div>
  );
}
