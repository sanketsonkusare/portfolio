// The site used to have separate /experience and /projects pages. Old links still work:
// they open the letter with "More" already unfolded.
export const opensMore = (path) => /^\/(experience|projects)\/?$/.test(path);
