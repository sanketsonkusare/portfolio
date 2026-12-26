import { contactLinks, person } from "../data/contact.js";

export default function Footer() {
  return (
    <footer className="wrap">
      <span>
        {person.name}, {person.place}
      </span>
      <nav aria-label="Contact">
        {contactLinks.map((l) => (
          <a key={l.label} href={l.href}>
            {l.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
