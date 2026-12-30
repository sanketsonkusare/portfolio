import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { letter } from "../data/letter.js";
import App from "../App.jsx";
import GitHubActivity from "./GitHubActivity.jsx";
import Footer from "./Footer.jsx";
import Header from "./Header.jsx";
import Letter from "./Letter.jsx";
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
test("a story shows its facts and links; the mail story has a copy button and social icons", () => {
  const html = render(<Story id="aroven" story={stories.aroven} onClose={noop} />);
  assert.match(html, /href="https:\/\/web\.aroven\.fit\/"/);
  assert.match(html, /aria-label="Close"/);
  const mail = render(<Story id="mail" story={stories.mail} onClose={noop} />);
  assert.match(mail, /aria-label="Copy email address"/);
  for (const l of ["LinkedIn", "GitHub", "X", "Instagram"]) assert.ok(mail.includes(`aria-label="${l}"`), l);
  assert.doesNotMatch(mail, /Copy the address|>LinkedIn</);
});
test("the header shows the name and the theme button", () => {
  const html = render(<Header theme="light" onToggleTheme={noop} next="long" onChangeView={noop} />);
  assert.match(html, /<h1>.*aria-label="Play the opening again".*Sanket Sonkusare<\/span><\/h1>/);
  assert.match(html, /Switch to dark theme/);
});
test("the page opens on Short, with Long hidden and complete, and one button to switch", () => {
  const html = render(<App />);
  assert.match(html, /aria-label="Long version"[^>]*>Long</);
  assert.doesNotMatch(html, />Short</);
  assert.match(html, /id="view-long"[^>]*hidden=""/);
  assert.ok(html.indexOf("Rubixe") < html.indexOf("Wordwave"));
  const long = render(<App path="/long" />);
  assert.match(long, /aria-label="Short version"[^>]*>Short</);
  assert.match(long, /id="view-short"[^>]*hidden=""/);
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

test("the GitHub graph draws one square per day, with a total", () => {
  const days = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 11, 29) + i * 864e5).toISOString().slice(0, 10),
    count: i % 5,
    level: i % 5,
  }));
  const html = render(<GitHubActivity username="sanketsonkusare" data={{ total: 898, days }} />);
  assert.equal(html.match(/<rect/g).length, 365);
  assert.match(html, /898 contributions in the last year/);
  assert.match(render(<GitHubActivity username="sanketsonkusare" />), /Loading/);
});

test("every link opens in a new tab, except email the phrases that open a story, and the work pages", () => {
  const pages = render(<App />) + render(<Story id="mail" story={stories.mail} onClose={noop} />) + render(<Story id="aroven" story={stories.aroven} onClose={noop} />);
  const links = pages.match(/<a [^>]*>/g);
  assert.ok(links.length > 20);
  for (const a of links) {
    const stays = /href="(mailto:|#|\/work\/)/.test(a);
    assert.equal(/target="_blank"/.test(a) && /rel="noopener noreferrer"/.test(a), !stays, a);
  }
});

test("Aroven names who builds it with me, with a link, on both pages", () => {
  const link = /href="https:\/\/aditipolkam\.me\/"[^>]*>@aditipolkam</;
  assert.match(render(<Story id="aroven" story={stories.aroven} onClose={noop} />), link);
  assert.match(render(<App path="/long" />), link);
});

test("a work page shows every part, leads back and on, and only its own text is there", () => {
  const html = render(<App path="/work/scrobits" />);
  assert.doesNotMatch(html, /id="view-scrobits"[^>]*hidden/);
  for (const t of ["In short", "Why it’s needed", "How it fits together", "What I did", "The hard parts", "Results"]) assert.ok(html.includes(`>${t}</h3>`), t);
  assert.equal(html.match(/href="\/"[^>]*>Back</g).length, 2);
  assert.match(html, /href="\/work\/manastik"[^>]*>Next: Manastik</);
  assert.match(html, /aria-label="Long version"/);
  assert.match(html, /id="view-devrev"[^>]*hidden=""><\/div>/);
  const last = render(<App path="/work/manastik" />);
  assert.doesNotMatch(last, /Next:|The hard parts/);
});

test("the story and the Long view both link to the detailed work", () => {
  const link = /<a href="\/work\/devrev" aria-label="See my detailed work at DevRev">See my detailed work</;
  assert.match(render(<Story id="devrev" story={stories.devrev} onClose={noop} />), link);
  assert.match(render(<App path="/long" />), link);
});
