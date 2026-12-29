import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./lib/older.js";
import "./index.css";
import App from "./App.jsx";
import { arrive } from "./lib/arrive.js";

const root = document.getElementById("root");
const app = (
  <StrictMode>
    <App path={window.location.pathname} />
  </StrictMode>
);

// The built pages already hold their text (see scripts/prerender.mjs); in development the page starts empty.
// If the script then fails, React takes everything off the page; the words that came with it are put back.
const words = root.innerHTML;
const onUncaughtError = (error) => {
  console.error(error);
  root.innerHTML = words;
};
if (root.dataset.view) hydrateRoot(root, app, { onUncaughtError });
else createRoot(root).render(app);
requestAnimationFrame(arrive);
