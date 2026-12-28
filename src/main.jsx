import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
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
if (root.dataset.view) hydrateRoot(root, app);
else createRoot(root).render(app);
requestAnimationFrame(arrive);
