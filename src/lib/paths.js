// The site used to have separate /experience and /projects pages. Old links still work:
// they open the letter with the long version already unfolded.
export const opensLong = (path) => /^\/(experience|projects)\/?$/.test(path);
