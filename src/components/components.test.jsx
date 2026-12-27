import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { letter } from "../data/letter.js";
import Footer from "./Footer.jsx";
import Header from "./Header.jsx";
import Letter from "./Letter.jsx";
import LongVersion from "./LongVersion.jsx";
import Story from "./Story.jsx";
import { stories } from "../data/letter.js";
import ThemeToggle from "./ThemeToggle.jsx";

const render = renderToStaticMarkup;
const noop = () => {};
const text = (html) => html.replace(/<[^>]+>/g, "");

test("the letter reads as plain sentences", () => {
  const t = text(render(<Letter />)).replaceAll("\u00a0", " ");
  assert.ok(t.startsWith("Hi, I’m Sanket. I build AI and data systems at DevRev."));
  assert.ok(t.includes("I taught a website to listen and a camera to score yoga."));
});
test("phrases are closed buttons, except the résumé link", () => {
  const html = render(<Letter />);
  const phrases = letter.flat().filter((p) => typeof p === "object").length;
  assert.equal(html.match(/aria-expanded="false"/g).length, phrases - 1);
  assert.match(html, /href="\/resume\.pdf"/);
});
test("a story shows its facts and links; the mail story offers copying", () => {
  const html = render(<Story id="aroven" story={stories.aroven} onClose={noop} />);
  assert.match(html, /href="https:\/\/web\.aroven\.fit\/"/);
  assert.match(html, /aria-label="Close"/);
  assert.match(render(<Story id="mail" story={stories.mail} onClose={noop} />), /Copy the address/);
});
test("the long version is off by default and says so", () => {
  const off = render(<LongVersion open={false} onToggle={noop} />);
  assert.match(off, /aria-expanded="false"/);
  assert.match(off, /class="fold"/);
  assert.ok(off.indexOf("Work") < off.indexOf("Projects"));
  assert.match(render(<Header theme="light" long={false} onToggleTheme={noop} onToggleLong={noop} />), /role="switch" aria-checked="false"/);
});
test("the footer has every contact link", () => {
  const html = render(<Footer />);
  assert.equal(html.match(/<svg/g).length, 5);
  for (const l of ["Email", "GitHub", "LinkedIn", "X", "Instagram"]) assert.ok(html.includes(`aria-label="${l}"`), l);
});
test("ThemeToggle names the theme it will switch to", () => {
  assert.match(render(<ThemeToggle theme="dark" onToggle={noop} />), /aria-label="Switch to light theme"/);
  assert.match(render(<ThemeToggle theme="light" onToggle={noop} />), /aria-label="Switch to dark theme"/);
});
