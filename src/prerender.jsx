import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

export { work } from "./data/work.js";
export { titleFor } from "./lib/paths.js";

/** The page as HTML, for scripts/prerender.mjs. */
export const render = (path) =>
  renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  );
