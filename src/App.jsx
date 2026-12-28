import { useState } from "react";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import Long from "./components/Long.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { viewFor } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState(() => viewFor(path));

  const change = (next) => {
    setView(next);
    window.scrollTo(0, 0);
  };
  const panel = (id) => ({ role: "tabpanel", id: `view-${id}`, "aria-labelledby": `tab-${id}`, className: "view", hidden: view !== id });

  return (
    <div className="page">
      <Header theme={theme} onToggleTheme={toggle} view={view} onChangeView={change} />
      <main>
        <div {...panel("default")}>
          <Letter />
        </div>
        <div {...panel("long")}>
          <Long open={view === "long"} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
