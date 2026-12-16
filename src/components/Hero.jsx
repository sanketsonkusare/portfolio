import { useEffect, useState } from "react";
import SocialIcons from "./SocialIcons.jsx";
import { profile } from "../data/profile.js";

const bengaluruTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit",
});

function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);
  return <time dateTime={now.toISOString()}>{bengaluruTime.format(now)} IST</time>;
}

export default function Hero() {
  const { bio } = profile;
  return (
    <div className="hero">
      <div className="load">
        <h1>{profile.name}</h1>
        <div className="role">{profile.title}</div>
        <div className="loc">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.75" />
          </svg>
          {profile.location}
          <LocalTime />
        </div>
        <p className="cur">
          <span className="dot" aria-hidden="true" />
          {profile.currently.before}
          <a href={profile.currently.link.href} target="_blank" rel="noopener noreferrer">{profile.currently.link.label}</a>
          {profile.currently.after}
        </p>
        <p className="bio">
          {bio.before}
          <b>{bio.strong}</b>
          {bio.after}
        </p>
        <div className="acts">
          <a className="btn p" href={profile.resumeUrl} download>
            Download resume
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
          </a>
          <SocialIcons />
        </div>
      </div>
      <div className="portrait load d2">
        <img className="photo" src={profile.photo} alt={profile.name} width="172" height="172" fetchPriority="high" />
      </div>
    </div>
  );
}
