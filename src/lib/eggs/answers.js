// Finds the question somebody means. No AI: it compares words, forgives a typo, and remembers the last topic.

const SMALL = new Set("a an the is are am was were be been do does did have has had you your yours u ur i me my we it its this that there to of in on at for and or so with as by can could would will please tell about any some know".split(" "));
const ASKING = new Set("what whats which who whos where when why how much many long like".split(" "));
const ENOUGH = 0.4; // how alike two questions must be
const BARE = 0.8; // and those made of small words only, such as "who are you"
const TOPIC = 0.12; // what it helps to stay with the last topic
const SAME = { lifts: "lift", lifting: "lift", lifted: "lift", works: "work", working: "work", worked: "work", builds: "building", build: "building", built: "building", kgs: "kg", weights: "weight", voyce: "autovoyce", emails: "email" };

/** Lower case, without accents and punctuation. */
export const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const wordsOf = (text) => plain(text).split(" ").filter(Boolean).map((w) => SAME[w] ?? w);
const weight = (word) => (SMALL.has(word) ? 0.12 : ASKING.has(word) ? 0.45 : 1);
const sum = (words) => words.reduce((all, w) => all + weight(w), 0);

/** Whether one is the other with a letter wrong, missing, too many, or two swapped. */
export function nearly(a, b) {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  if (short < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (n, m) => a.slice(i + n) === b.slice(i + m);
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2)) return true;
  // Short words have too many neighbours: tall is not talk. But one more s makes a plural.
  return short > 4 ? rest(1, 1) || rest(1, 0) || rest(0, 1) : b === `${a}s` || a === `${b}s`;
}

const tells = (word) => weight(word) === 1;
/** Whether at least half of what a question is about is among some words. */
function isAbout(asked, known) {
  const things = asked.filter(tells);
  return things.filter((w) => known.some((k) => nearly(w, k))).length * 2 >= things.length;
}

/** How alike two lists of words are, from 0 to 1. */
function alike(asked, known) {
  const left = [...known];
  let shared = 0;
  for (const word of asked) {
    const at = left.findIndex((k) => nearly(word, k));
    if (at < 0) continue;
    shared += weight(word) * (left[at] === word ? 1 : 0.9);
    left.splice(at, 1);
  }
  return (2 * shared) / (sum(asked) + sum(known) || 1);
}

/**
 * The question that is meant, or null.
 * @param {string} text  @param {object[]} questions  see data/questions.js  @param {object} [last]  the one asked before
 */
export function understand(text, questions, last = null) {
  const asked = wordsOf(text);
  if (!asked.length) return null;
  let best = null;
  let most = ENOUGH;
  for (const q of questions) {
    const here = Boolean(last?.topic) && q.topic === last.topic;
    const ways = [q.ask, ...(q.also ?? []), ...(here ? (q.later ?? []) : [])];
    const said = Math.max(
      ...ways.map((way) => {
        const known = wordsOf(way);
        const score = isAbout(asked, [...known, ...(q.words ?? [])]) ? alike(asked, known) : 0;
        return asked.some(tells) || score >= BARE ? score : 0;
      }),
    );
    const told = asked.filter((w) => q.words?.some((k) => nearly(w, k)));
    const hinted = told.length ? (0.8 * sum(told)) / sum(asked.filter((w) => !ASKING.has(w))) : 0;
    const score = Math.max(said, Math.min(0.8, hinted)) + (here ? TOPIC : 0);
    if (score > most) [best, most] = [q, score];
  }
  return best;
}

/** The first question that goes on as the text begins, or null. */
export function complete(text, questions) {
  const begun = text.toLowerCase().replace(/^\s+/, "");
  if (!begun.trim()) return null;
  return questions.find((q) => q.ask.toLowerCase().startsWith(begun)) ?? null;
}

/** What to suggest after `q`: along the chain, past what was asked already; then whatever is left. */
export function follow(q, questions, seen) {
  const get = (id) => questions.find((x) => x.id === id);
  const passed = new Set();
  for (let at = get(q?.next); at && !passed.has(at.id); at = get(at.next)) {
    if (!seen.has(at.id)) return at;
    passed.add(at.id);
  }
  return questions.find((x) => !x.quiet && !seen.has(x.id)) ?? get("write");
}

/** What pressing a phrase of the letter asks: the first of its questions not asked yet, then the first again. */
export function about(topic, questions, seen) {
  const its = questions.filter((q) => q.topic === topic && !q.quiet);
  const first = { lift: "best", me: "who", devrev: "devrev" }[topic];
  its.sort((a, b) => (b.id === first) - (a.id === first));
  return its.find((q) => !seen.has(q.id)) ?? its[0] ?? null;
}
