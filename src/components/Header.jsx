import { person } from "../data/contact.js";
import { playIntro } from "../lib/intro.js";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import ViewToggle from "./ViewToggle.jsx";

export default function Header({ theme, onToggleTheme, next, onChangeView }) {
  return (
    <header className="bar">
      <h1>
        <button type="button" className="logo-button" aria-label="Play the opening again" onClick={() => playIntro({ again: true })}>
          <Logo />
        </button>
        <span>{person.name}</span>
      </h1>
      <div className="controls">
        <ViewToggle next={next} onChange={onChangeView} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
