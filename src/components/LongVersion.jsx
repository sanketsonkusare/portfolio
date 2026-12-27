import { jobs, projects, studies, tools } from "../data/longVersion.js";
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

export function LongContent() {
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

export default function LongVersion({ open, onToggle, ref }) {
  return (
    <section className="long" ref={ref}>
      <button type="button" className="long-toggle" aria-expanded={open} aria-controls="long-version" onClick={onToggle}>
        <svg viewBox="0 0 10 12" aria-hidden="true">
          <path d="M1 1.9C1 .8 2.2.2 3.1.8l5.5 4.100c.8.6.8 1.700 0 2.300L3.1 11.2C2.2 11.8 1 11.2 1 10.1z" />
        </svg>
        <span>The long version</span>
      </button>
      <Fold open={open} id="long-version">
        <LongContent />
      </Fold>
    </section>
  );
}
