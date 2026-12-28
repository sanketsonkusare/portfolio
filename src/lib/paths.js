// The site used to have separate /experience and /projects pages. Old links still work:
// they open the Long view.
export const viewFor = (path) => (/^\/(experience|projects)\/?$/.test(path) ? "long" : "default");
