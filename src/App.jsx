import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import More from "./components/More.jsx";
import { useTheme } from "./hooks/useTheme.js";
import { opensMore } from "./lib/paths.js";

export default function App({ path = "/" }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="page">
      <Header theme={theme} onToggleTheme={toggle} />
      <main>
        <Letter />
        <More startOpen={opensMore(path)} />
      </main>
      <Footer />
    </div>
  );
}
