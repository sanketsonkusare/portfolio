import { useEffect, useRef, useState } from "react";
import { contactLinks, person } from "../data/contact.js";
import { linkTo } from "../lib/links.js";
import ContactIcon from "./ContactIcon.jsx";
import Stage from "./Stage.jsx";
import WorkLink from "./WorkLink.jsx";
import Words from "./Words.jsx";

/** The email address with a copy button beside it, then the social links as icons. */
function Contact() {
  const address = useRef(null);
  const [copied, setCopied] = useState(false);
  const [user, domain] = person.email.split("@");

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied(true);
    } catch {
      getSelection().selectAllChildren(address.current); // copying is blocked: select it, ready for a manual copy
    }
  };
  return (
    <>
      <p className="address">
        <a ref={address} href={`mailto:${person.email}`}>
          {user}
          <wbr />@{domain}
        </a>
        <button type="button" onClick={copy} aria-label="Copy email address" title="Copy">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {copied ? (
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            ) : (
              <>
                <rect x="8.5" y="8.5" width="12" height="12" rx="3.2" />
                <path d="M15.5 5.2A2.7 2.7 0 0 0 12.8 3.5H6.2a2.7 2.7 0 0 0-2.7 2.7v6.6a2.7 2.7 0 0 0 1.7 2.7" />
              </>
            )}
          </svg>
        </button>
        <span className="spoken" role="status">
          {copied && "Email address copied"}
        </span>
      </p>
      <nav aria-label="Social links">
        {contactLinks
          .filter((l) => l.id !== "email")
          .map((l) => (
            <a key={l.id} {...linkTo(l.href)} aria-label={l.label} title={l.label}>
              <ContactIcon id={l.id} />
            </a>
          ))}
      </nav>
    </>
  );
}

export default function Story({ id, story, onClose, onWin }) {
  return (
    <div className="story" style={{ "--tint": story.tint, "--tint-dark": story.darkTint }}>
      <Stage id={id} alt={story.alt} onWin={onWin} />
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
        {id === "mail" ? <Contact /> : (
          <p>
            <Words of={story.text} />
          </p>
        )}
        {(story.links.length > 0 || story.work) && (
          <div className="story-links">
            {story.links.map((l) => (
              <a key={l.href} {...linkTo(l.href)}>
                {l.label}
              </a>
            ))}
            {story.work && <WorkLink id={story.work} />}
          </div>
        )}
        <button type="button" className="close" tabIndex={0} aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" />
          </svg>
        </button>
      </div>
    </div>
  );
}
