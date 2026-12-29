import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import Long from "./components/Long.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { landNow, morph } from "./lib/morph.js";
import { pathFor, viewFor } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState(() => viewFor(path));

  const panels = useRef({});

  // Fetch the GitHub numbers shortly after the page is up (and after the opening, so as not to disturb it), so they are there when Long opens.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), document.documentElement.classList.contains("intro") ? 3800 : 800);
    return () => clearTimeout(timer);
  }, []);

  const current = useRef(view);
  const show = useCallback((next) => {
    const from = current.current;
    if (next === from) return;
    current.current = next;
    morph(panels.current[from], panels.current[next], () => setView(next));
  }, []);
  const change = (next) => {
    history.pushState(null, "", pathFor(next));
    show(next);
  };
  // The browser's Back and Forward buttons move between the two versions.
  useEffect(() => {
    const onMove = () => show(viewFor(location.pathname));
    addEventListener("popstate", onMove);
    return () => removeEventListener("popstate", onMove);
  }, [show]);

  const toggleTheme = () => {
    landNow(); // letters in flight carry the old colours
    toggle();
  };
  const panel = (id) => ({ id: `view-${id}`, className: "view", ref: (el) => void (panels.current[id] = el), hidden: view !== id });

  return (
    <div className="page">
      <Header theme={theme} onToggleTheme={toggleTheme} view={view} onChangeView={change} />
      <main>
        <div {...panel("short")}>
          <Letter />
        </div>
        <div {...panel("long")}>
          <Long open={view === "long"} load={settled || view === "long"} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
