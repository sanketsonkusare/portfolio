import { person } from "../data/contact.js";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

export default function Header({ theme, onToggleTheme }) {
  return (
    <header className="bar">
      <h1>
        <Logo />
        {person.name}
      </h1>
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
    </header>
  );
}
