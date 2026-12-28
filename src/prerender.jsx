import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";

/** The page as HTML, for scripts/prerender.mjs. */
export const render = (path) =>
  renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  );
