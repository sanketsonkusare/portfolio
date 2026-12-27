import ContactIcon from "./ContactIcon.jsx";
import { contactLinks, person } from "../data/contact.js";

export default function Footer() {
  return (
    <footer className="wrap">
      <span>
        {person.name}, {person.place}
      </span>
      <nav aria-label="Contact">
        {contactLinks.map((l) => (
          <a key={l.id} href={l.href} aria-label={l.label} title={l.label}>
            <ContactIcon id={l.id} />
          </a>
        ))}
      </nav>
    </footer>
  );
}
