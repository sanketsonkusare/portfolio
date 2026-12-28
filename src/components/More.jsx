import { useRef, useState } from "react";
import { jobs, projects, studies, tools } from "../data/more.js";
import Fold from "./Fold.jsx";
import Object3D from "./Object3D.jsx";

const Part = ({ title, children }) => (
  <section className="part">
    <h2>{title}</h2>
    <div>{children}</div>
  </section>
);

const Rows = ({ items }) =>
  items.map((r) => (
    <p className="row" key={r.name}>
      <b>{r.name}</b>
      <span>{r.text}</span>
    </p>
  ));

function Content() {
  return (
    <>
      <Part title="Work">
        {jobs.map((job, i) => (
          <article className="job" key={job.company}>
            <div className="job-object">
              <Object3D id={job.object} tall={1.3} order={i} />
            </div>
            <div>
              <h3>{job.company}</h3>
              <p className="role">
                {job.role}, <span>{job.dates}</span>
              </p>
            </div>
            <ul>
              {job.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </article>
        ))}
      </Part>
      <Part title="Projects">
        {projects.map((p) => (
          <div className="project" key={p.name}>
            <h3>{p.name}</h3>
            <p>{p.text}</p>
            <div>
              {p.links.map((l) => (
                <a key={l.href} href={l.href} aria-label={`${p.name}: ${l.label}`}>
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        ))}
      </Part>
      <Part title="Studied">
        <Rows items={studies} />
      </Part>
      <Part title="Tools">
        <Rows items={tools} />
      </Part>
    </>
  );
}

/** Work history, projects, studies and tools, folded away until the visitor asks. */
export default function More({ startOpen = false }) {
  const [open, setOpen] = useState(startOpen);
  const root = useRef(null);

  const toggle = () => {
    setOpen(!open);
    if (open) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => root.current?.scrollIntoView({ behavior: still ? "auto" : "smooth" }), 60);
  };

  return (
    <section className="more" ref={root}>
      <button type="button" className="more-toggle" aria-expanded={open} aria-controls="more" onClick={toggle}>
        {open ? "Less" : "More"}
      </button>
      <Fold open={open} id="more">
        <Content />
      </Fold>
    </section>
  );
}
