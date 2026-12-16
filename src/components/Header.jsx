import { Link, NavLink } from "react-router-dom";
import Logo from "./Logo.jsx";
import { profile } from "../data/profile.js";

const active = ({ isActive }) => (isActive ? "on" : undefined);

export default function Header() {
  return (
    <header>
      <div className="bar">
        <Link className="brand" to="/" aria-label={`${profile.name}, home`}>
          <Logo />
        </Link>
        <nav aria-label="Main">
          <NavLink to="/experience" className={active}>Experience</NavLink>
          <NavLink to="/projects" className={active}>Projects</NavLink>
          <a className="contact" href={`mailto:${profile.email}`}>Contact <span aria-hidden="true">↗</span></a>
        </nav>
      </div>
    </header>
  );
}
