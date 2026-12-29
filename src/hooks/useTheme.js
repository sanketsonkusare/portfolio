import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_THEME, otherTheme, writeTheme } from "../lib/theme.js";

// index.html sets the theme on <html> before the first paint, and that attribute is the one truth.
const listeners = new Set();
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
const current = () => document.documentElement.dataset.theme || DEFAULT_THEME;

const safeStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

let fading = null; // the change under way

/** Applies a theme so that everything on the page changes together, like a light being dimmed. */
function dimTo(theme) {
  const root = document.documentElement;
  const apply = () => {
    root.dataset.theme = theme;
    listeners.forEach((f) => f());
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  if (document.startViewTransition) {
    // The browser fades between a picture of the old page and the new one. Own transitions would lag behind.
    root.classList.add("dimming");
    const mine = (fading = document.startViewTransition(apply));
    mine.ready.catch(() => {}); // a quick second press cuts the first fade short; that is fine
    mine.finished.finally(() => mine === fading && root.classList.remove("dimming"));
  } else {
    root.classList.add("dimming-slowly");
    apply();
    setTimeout(() => root.classList.remove("dimming-slowly"), 450);
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => DEFAULT_THEME);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#191918" : "#ffffff");
  }, [theme]);

  const toggle = useCallback(() => {
    const next = otherTheme(current());
    writeTheme(safeStorage(), next);
    dimTo(next);
  }, []);

  return { theme, toggle };
}
