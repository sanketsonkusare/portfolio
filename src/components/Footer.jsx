import Contact from "./Contact.jsx";
import SocialIcons from "./SocialIcons.jsx";
import { profile } from "../data/profile.js";

export default function Footer() {
  return (
    <footer>
      <Contact />
      <div className="fbar">
        <div className="l">
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <span>{profile.location}</span>
        </div>
        <div className="r">
          <SocialIcons small up />
        </div>
      </div>
    </footer>
  );
}
