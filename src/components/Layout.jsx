import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import ProgressBar from "./ProgressBar.jsx";

export default function Layout() {
  const { pathname, hash } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) {
      first.current = false;
      target.scrollIntoView({ behavior: "instant" });
      return;
    }
    // Keep the browser's own scroll position on first load and reload; reset only on navigation.
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return (
    <>
      <ProgressBar />
      <Header />
      <Outlet />
      <Footer />
    </>
  );
}
