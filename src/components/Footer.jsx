import { contactLinks, person } from "../data/contact.js";
import { linkTo } from "../lib/links.js";
import ContactIcon from "./ContactIcon.jsx";

export default function Footer() {
  return (
    <footer className="bar">
      <span>{person.place}, India</span>
      <nav aria-label="Contact">
        {contactLinks.map((l) => (
          <a key={l.id} {...linkTo(l.href)} aria-label={l.label} title={l.label}>
            <ContactIcon id={l.id} />
          </a>
        ))}
      </nav>
    </footer>
  );
}
