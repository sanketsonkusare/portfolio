import { useState, useEffect } from "react";
import SocialIcons from "./SocialIcons.jsx";
import { profile } from "../data/profile.js";

function followPointer(event) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const link = event.currentTarget;
  const rect = link.getBoundingClientRect();
  const x = (event.clientX - rect.left - rect.width / 2) * .07;
  const y = (event.clientY - rect.top - rect.height / 2) * .12;
  link.style.transform = `translate(${x}px, ${y}px)`;
}

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit",
});

function Location() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="loc">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4.7" ry="10" />
        <path d="M2 12h20M4 6.5q8 3 16 0M4 17.5q8-3 16 0" />
      </svg>
      {profile.location}
      <time dateTime={now.toISOString()}>{clock.format(now)} IST</time>
    </div>
  );
}

function Portrait() {
  return (
    <div className="portrait load d2">
      <svg className="ribbon" viewBox="0 0 1000 600" fill="none" strokeWidth=".85" aria-hidden="true">
        <defs>
          <linearGradient id="silk">
            <stop stopColor="#1352ea" stopOpacity="0" />
            <stop offset=".27" stopColor="#427ffc" />
            <stop offset=".52" stopColor="#bcdfff" />
            <stop offset=".78" stopColor="#5baaff" />
            <stop offset="1" stopColor="#1943db" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g stroke="url(#silk)">
          {Array.from({length: 60}, (_, i) => (
            <path key={i} d={`M0 ${395 + i * 3}
              C240 ${660 - i * 7} 300 ${120 + i * 9} 525 ${300 + i * 2}
              C750 ${480 - i * 5} 810 ${-80 + i * 8} 1000 ${60 + i * 3}`} />
          ))}
        </g>
      </svg>
      <img className="photo" src={profile.photo} alt={profile.name} width="440" height="440" fetchPriority="high" />
    </div>
  );
}

export default function Hero() {
  const { bio, currently } = profile;
  return (
    <div className="hero">
      <div className="intro load">
        <Location />
        <h1>{profile.name}</h1>
        <div className="role">{profile.title}</div>
        <p className="bio">
          {bio.before}{bio.strong}. {currently.before}
          <a href={currently.link.href} target="_blank" rel="noopener noreferrer">{currently.link.label}</a>, a fitness platform for coaches and athletes.
        </p>
        <div className="acts">
          <a className="btn p" href={profile.resumeUrl} download
            onPointerMove={followPointer}
            onPointerLeave={(event) => { event.currentTarget.style.transform = ""; }}
          >
            Resume
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v17m-6-6 6 6 6-6" />
            </svg>
          </a>
          <SocialIcons />
        </div>
      </div>
      <Portrait />
    </div>
  );
}
