import { Link } from "react-router-dom";
import aroven from "../assets/projects/aroven-cover.webp";
import autovoyce from "../assets/projects/autovoyce-cover.webp";

const covers = { aroven, autovoyce };

function lightCover(event) {
  if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cover = event.currentTarget;
  const bounds = cover.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  cover.style.setProperty("--light-x", `${x * 100}%`);
  cover.style.setProperty("--light-y", `${event.clientY - bounds.top}px`);
  cover.style.setProperty("--tilt", `rotateX(${(0.5 - y) * 4}deg) rotateY(${(x - 0.5) * 5}deg)`);
}

function resetCover(event) {
  event.currentTarget.style.removeProperty("--tilt");
}

export default function ProjectCover({ project }) {
  return (
    <Link className="cover" to={`/projects#${project.id}`}
      onPointerMove={lightCover} onPointerLeave={resetCover} onPointerCancel={resetCover}>
      <div className="art">
        <img src={covers[project.id] ?? project.image} width="1400" height="700" alt="" />
      </div>
      <div className="caption">
        <h3>{project.title}</h3>
        <p>{project.preview}</p>
        <span aria-hidden="true">↗</span>
      </div>
    </Link>
  );
}
