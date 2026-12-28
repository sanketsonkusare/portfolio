// index.html applies a saved theme before the first paint; keep its default the same as this one.
export const DEFAULT_THEME = "dark";

export function writeTheme(storage, theme) {
  try {
    storage?.setItem("theme", theme);
  } catch {
    // Storage can be blocked (private window); the theme just won't be remembered.
  }
}

export const otherTheme = (theme) => (theme === "dark" ? "light" : "dark");
