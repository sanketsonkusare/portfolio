import { useEffect, useState } from "react";
import { profile } from "../data/profile.js";

export default function Contact() {
  const [status, setStatus] = useState("");
  const copied = status === "Copied";
  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setStatus(""), 2200);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setStatus("Copied");
    } catch {
      setStatus("Select the address to copy it");
    }
  }
  return (
    <div className="invitation">
      <a href={`mailto:${profile.email}`}>Get in touch <span aria-hidden="true">↗</span></a>
      <div className="address">
        <span>{profile.email}</span>
        <button type="button" onClick={copy} data-copied={copied} aria-label="Copy email address">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            {copied ? (
              <path d="m4 12 5 5 11-11" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <>
                <rect x="8" y="8" width="13" height="13" rx="3"/>
                <path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>
              </>
            )}
          </svg>
        </button>
        <small role="status">{status}</small>
      </div>
    </div>
  );
}
