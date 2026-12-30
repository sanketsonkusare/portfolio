import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { letter, stories } from "./letter.js";
import { jobs, projects } from "./long.js";
import { work } from "./work.js";
import { OBJECTS } from "../lib/objects.js";

const phrases = letter.flat().filter((p) => typeof p === "object");

test("every phrase in the letter has a story or a link, and an object", () => {
  assert.equal(phrases.length, 10);
  for (const { id } of phrases) {
    assert.ok(OBJECTS[id], `no object for ${id}`);
    assert.ok(stories[id]?.href || stories[id]?.title, `no story for ${id}`);
  }
});

test("every object has the pictures it needs", () => {
  const has = (name) => existsSync(`public/objects/${name}.webp`);
  for (const { id } of phrases) {
    if (id === "me") assert.ok(has("me"));
    else assert.ok(has(`${id}-s`), id);
    if (id !== "me" && stories[id].title) assert.ok(has(id) && has(`${id}-turn`), id);
  }
  for (const job of jobs) assert.ok(OBJECTS[job.object] && has(`${job.object}-s`), job.company);
});

test("links are absolute, except the résumé", () => {
  const links = [...projects, ...Object.values(stories)].flatMap((x) => x.links ?? []);
  assert.ok(links.length >= 8);
  for (const { href } of links) assert.match(href, /^https:\/\//);
  assert.equal(stories.cv.href, "/resume.pdf");
  assert.ok(existsSync("public/resume.pdf"));
});

test("job title does not mention a contract", () => {
  assert.ok(!/contract/i.test(JSON.stringify({ letter, stories, jobs, work })));
});

test("each work page can be reached from its story and from Long, and says the same role and dates there", () => {
  for (const [id, page] of Object.entries(work)) {
    const story = Object.values(stories).find((s) => s.work === id);
    const job = jobs.find((j) => j.work === id);
    assert.ok(story && job, id);
    assert.equal(job.object, page.object);
    assert.equal(stories[page.object], story);
    assert.deepEqual([job.role, job.dates], [page.role, page.dates]);
    assert.ok(story.facts.some((f) => f.value.startsWith(page.role)) && story.facts.some((f) => f.value === page.dates), id);
    assert.match(page.site.href, /^https:\/\//);
  }
});
