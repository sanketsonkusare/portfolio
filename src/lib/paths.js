import { work } from "../data/work.js";

const works = Object.keys(work);
export const isWork = (view) => works.includes(view);
/** The work page after this one, or undefined after the last. */
export const nextWork = (view) => works[works.indexOf(view) + 1];

// The letter lives at "/", the long version at "/long", and each work page at "/work/<id>". The site
// used to have separate /experience and /projects pages; those old links open the long version too.
// index.html has the same rule, for before the script is there.
export const viewFor = (path) => {
  const id = path.match(/^\/work\/([a-z]+)\/?$/)?.[1];
  if (isWork(id)) return id;
  return /^\/(long|experience|projects)\/?$/.test(path) ? "long" : "short";
};
export const pathFor = (view) => (isWork(view) ? `/work/${view}` : view === "long" ? "/long" : "/");

const NAME = "Sanket Sonkusare";
/** What a browser tab and a search result say about a view. */
export const titleFor = (view) => (isWork(view) ? `${work[view].company} | ${NAME}` : `${NAME} | Forward Deployed Engineer`);
