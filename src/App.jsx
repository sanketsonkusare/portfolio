import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import Long from "./components/Long.jsx";
import Work from "./components/Work.jsx";
import { work } from "./data/work.js";
import { useTheme } from "./hooks/useTheme.js";
import { landNow, morph } from "./lib/morph.js";
import { isWork, pathFor, titleFor, viewFor } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState(() => viewFor(path));
  const [home, setHome] = useState(() => (viewFor(path) === "long" ? "long" : "short")); // the version last seen, which a work page leads back to

  const panels = useRef({});

  // Fetch the GitHub numbers shortly after the page is up (and after the opening, so as not to disturb it), so they are there when Long opens.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), document.documentElement.classList.contains("intro") ? 4300 : 800);
    return () => clearTimeout(timer);
  }, []);

  const current = useRef(view);
  const left = useRef({}); // for each view that was left: how far it was scrolled, and the link that led away
  const show = useCallback((next, { back = false, link = null } = {}) => {
    const from = current.current;
    if (next === from) return;
    current.current = next;
    left.current[from] = { top: scrollY, link };
    const place = back ? left.current[next] : null;
    const update = () => {
      setView(next);
      if (!isWork(next)) setHome(next);
    };
    morph(panels.current[from], panels.current[next], update, place?.top);
    document.title = titleFor(next);
    // Whoever pressed a link with the keyboard goes on from the right place.
    const last = place?.link?.isConnected ? place.link : null;
    if (link || last) (last ?? panels.current[next].querySelector("h2"))?.focus({ preventScroll: true });
  }, []);
  const change = useCallback(
    (next, how) => {
      if (next === current.current) return;
      history.scrollRestoration = "manual"; // the flight needs to know where the page will stand
      history.pushState({ home: isWork(current.current) ? history.state?.home : current.current }, "", pathFor(next));
      show(next, how);
    },
    [show],
  );
  // After a reload, Back still leads to the version the visitor came from. The title is for hosts that answer with the front page.
  useEffect(() => {
    document.title = titleFor(current.current);
    if (history.state?.home) setHome((now) => (isWork(current.current) ? history.state.home : now));
  }, []);
  // The browser's Back and Forward buttons fly too, and so does a word typed on the page (lib/eggs/words.js).
  useEffect(() => {
    const onMove = () => show(viewFor(location.pathname), { back: true });
    const onTravel = (e) => change(e.detail);
    addEventListener("popstate", onMove);
    addEventListener("travel", onTravel);
    return () => {
      removeEventListener("popstate", onMove);
      removeEventListener("travel", onTravel);
    };
  }, [show, change]);
  // Links between the views are ordinary links, so they can be opened in a new tab or copied. A plain press flies there.
  const onClick = (e) => {
    const link = e.target.closest("a[href^='/']");
    if (!link || link.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    change(viewFor(link.pathname), { back: "back" in link.dataset, link });
  };

  const toggleTheme = () => {
    landNow(); // letters in flight carry the old colours
    toggle();
  };
  const other = (isWork(view) ? home : view) === "long" ? "short" : "long"; // what the button in the header leads to
  const panel = (id) => ({ id: `view-${id}`, className: "view", ref: (el) => void (panels.current[id] = el), hidden: view !== id });

  return (
    <div className="page" onClick={onClick}>
      <Header theme={theme} onToggleTheme={toggleTheme} next={other} onChangeView={change} />
      <main>
        <div {...panel("short")}>
          <Letter />
        </div>
        <div {...panel("long")}>
          <Long open={view === "long"} load={settled || view === "long"} />
        </div>
        {Object.keys(work).map((id) => (
          <div key={id} {...panel(id)}>
            {view === id && <Work id={id} home={home} />}
          </div>
        ))}
      </main>
      <Footer />
    </div>
  );
}
