// The letter lives at "/", the long version at "/long". The site used to have separate
// /experience and /projects pages; those old links open the long version too.
export const viewFor = (path) => (/^\/(long|experience|projects)\/?$/.test(path) ? "long" : "short");
export const pathFor = (view) => (view === "long" ? "/long" : "/");
