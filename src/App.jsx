import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Letter from "./components/Letter.jsx";
import { useTheme } from "./hooks/useTheme.js";

export default function App() {
  const { theme, toggle } = useTheme();
  return (
    <div className="page">
      <Header theme={theme} onToggleTheme={toggle} />
      <main>
        <Letter />
      </main>
      <Footer />
    </div>
  );
}
