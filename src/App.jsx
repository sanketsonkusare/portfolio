import { useCallback, useRef, useState } from "react";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import LongVersion from "./components/LongVersion.jsx";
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
    <>
      <Header theme={theme} onToggleTheme={toggle} long={long} onToggleLong={toggleLong} />
      <main className="wrap">
        <Letter />
        <LongVersion ref={section} open={long} onToggle={toggleLong} />
      </main>
      <Footer />
    </>
  );
}
