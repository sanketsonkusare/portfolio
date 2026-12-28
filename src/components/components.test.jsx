import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { letter } from "../data/letter.js";
import Footer from "./Footer.jsx";
import Header from "./Header.jsx";
import Letter from "./Letter.jsx";
import More from "./More.jsx";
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
test("the header shows the name and the theme button", () => {
  const html = render(<Header theme="light" onToggleTheme={noop} />);
  assert.match(html, /<h1>.*Sanket Sonkusare<\/h1>/);
  assert.match(html, /Switch to dark theme/);
});
test("More is folded away by default, with work before projects", () => {
  const html = render(<More />);
  assert.match(html, /aria-expanded="false"[^>]*>More</);
  assert.match(html, /class="fold"/);
  assert.ok(html.indexOf("Rubixe") < html.indexOf("Wordwave"));
  assert.match(render(<More startOpen />), /aria-expanded="true"[^>]*>Less</);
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
