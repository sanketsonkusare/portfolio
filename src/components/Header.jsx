import { person } from "../data/contact.js";
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import ViewToggle from "./ViewToggle.jsx";

export default function Header({ theme, onToggleTheme, view, onChangeView }) {
  return (
    <header className="bar">
      <h1>
        <Logo />
        {person.name}
      </h1>
      <div className="controls">
        <ViewToggle view={view} onChange={onChangeView} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
