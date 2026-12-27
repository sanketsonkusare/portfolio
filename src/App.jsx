import { useCallback, useRef, useState } from "react";
import Footer from "./components/Footer.jsx";
import Letter from "./components/Letter.jsx";
import LongVersion from "./components/LongVersion.jsx";
import { person } from "./data/contact.js";
import { useTheme } from "./hooks/useTheme.js";
import { opensLong } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  const [long, setLong] = useState(() => opensLong(path));
  const section = useRef(null);

  const toggleLong = useCallback(() => {
    const next = !long;
    setLong(next);
    if (!next) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => section.current?.scrollIntoView({ behavior: still ? "auto" : "smooth" }), 60);
  }, [long]);

  return (
    <div className="page">
      <main>
        <h1 className="hidden">{person.name}</h1>
        <Letter />
        <LongVersion ref={section} open={long} onToggle={toggleLong} />
      </main>
      <Footer theme={theme} onToggleTheme={toggle} />
    </div>
  );
}
