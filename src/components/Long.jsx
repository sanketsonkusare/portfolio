import { jobs, projects, studies, tools } from "../data/long.js";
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

/** The Long tab: work history, projects, studies and tools. */
export default function Long() {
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
