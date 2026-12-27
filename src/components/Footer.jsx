import { contactLinks } from "../data/contact.js";
import ContactIcon from "./ContactIcon.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

export default function Footer({ theme, onToggleTheme }) {
  return (
    <footer>
      <nav aria-label="Contact">
        {contactLinks.map((l) => (
          <a key={l.id} href={l.href} aria-label={l.label} title={l.label}>
            <ContactIcon id={l.id} />
          </a>
        ))}
      </nav>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </footer>
  );
}
