import { useEffect, useState } from "react";
import { contactLinks, person } from "../data/contact.js";
import { linkTo } from "../lib/links.js";
import { asleep } from "../lib/night.js";
import ContactIcon from "./ContactIcon.jsx";
import Nest from "./Nest.jsx";

export default function Footer() {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const look = () => setNight(asleep(new Date(), person.zone));
    look();
    const timer = setInterval(look, 60_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <footer className="bar">
      <span>
        {person.place}, {night ? "probably asleep" : "India"}
      </span>
      <Nest />
      <nav aria-label="Contact">
        {contactLinks.map((l) => (
          <a key={l.id} {...linkTo(l.href)} aria-label={l.label} title={l.label}>
            <ContactIcon id={l.id} />
          </a>
        ))}
      </nav>
    </footer>
  );
}
