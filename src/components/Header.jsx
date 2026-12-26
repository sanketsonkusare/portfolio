import { person } from "../data/contact.js";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

export default function Header({ theme, onToggleTheme, long, onToggleLong }) {
  return (
    <header className="wrap top">
      <h1 className="brand">
        <Logo />
        {person.name}
      </h1>
      <div className="controls">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <button type="button" className="switch" role="switch" aria-checked={long} onClick={onToggleLong}>
          Long version
          <i />
        </button>
      </div>
    </header>
  );
}
