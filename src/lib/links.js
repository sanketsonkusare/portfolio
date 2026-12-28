// Links open in a new tab. Email links don't: they open the mail app, and a new tab would stay blank.
export const linkTo = (href) => (href.startsWith("mailto:") ? { href } : { href, target: "_blank", rel: "noopener noreferrer" });
