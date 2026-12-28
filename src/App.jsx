import { useEffect, useRef, useState } from "react";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import Long from "./components/Long.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { morph } from "./lib/morph.js";
import { viewFor } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState(() => viewFor(path));

  const panels = useRef({});

  // Fetch the GitHub numbers shortly after the page is up, so they are there when Long opens.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 800);
    return () => clearTimeout(timer);
  }, []);

  const change = (next) => {
    if (next !== view) morph(panels.current[view], panels.current[next], () => setView(next));
  };
  const panel = (id) => ({ role: "tabpanel", id: `view-${id}`, "aria-labelledby": `tab-${id}`, className: "view", ref: (el) => void (panels.current[id] = el), hidden: view !== id });

  return (
    <div className="page">
      <Header theme={theme} onToggleTheme={toggle} view={view} onChangeView={change} />
      <main>
        <div {...panel("default")}>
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
