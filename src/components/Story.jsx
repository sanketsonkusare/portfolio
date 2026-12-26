import { useState } from "react";
import { person } from "../data/contact.js";
import Stage from "./Stage.jsx";

function Address() {
  const [user, domain] = person.email.split("@");
  return (
    <a href={`mailto:${person.email}`}>
      {user}
      <wbr />@{domain}
    </a>
  );
}

function CopyAddress() {
  const [label, setLabel] = useState("Copy the address");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setLabel("Address copied");
    } catch {
      setLabel("Couldn’t copy. Select the address instead");
    }
  };
  return (
    <button type="button" onClick={copy} aria-live="polite">
      {label}
    </button>
  );
}

export default function Story({ id, story, onClose }) {
  const mail = id === "mail";
  return (
    <div className="story" style={{ "--tint": story.tint, "--tint-dark": story.darkTint }}>
      <Stage id={id} alt={story.alt} />
      <div className="story-text">
        <h2>{story.title}</h2>
        {story.facts.length > 0 && (
          <dl>
            {story.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p>{mail ? <Address /> : story.text}</p>
        {(mail || story.links.length > 0) && (
          <div className="story-links">
            {mail && <CopyAddress />}
            {story.links.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </div>
        )}
        <button type="button" className="close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" />
          </svg>
        </button>
      </div>
    </div>
  );
}
