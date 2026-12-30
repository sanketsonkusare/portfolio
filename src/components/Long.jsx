import { about, github, jobs, projects, studies, tools } from "../data/long.js";
import { linkTo } from "../lib/links.js";
import GitHubActivity from "./GitHubActivity.jsx";
import Object3D from "./Object3D.jsx";
import Part from "./Part.jsx";
import Points from "./Points.jsx";
import WorkLink from "./WorkLink.jsx";
import Words from "./Words.jsx";

const Rows = ({ items }) =>
  items.map((r) => (
    <div className="row" key={r.name}>
      <div className="line">
        <b>{r.name}</b>
        {r.dates && <span className="dates">{r.dates}</span>}
      </div>
      <p>{r.text}</p>
    </div>
  ));

/** The Long view: about, with the portrait, GitHub activity, work history, projects, studies and tools. */
export default function Long({ open = true, load = true }) {
  return (
    <>
      <Part title="About">
        <div className="about">
          <div className="portrait" role="img" aria-label="Portrait of Sanket">
            <Object3D id="me" src="/objects/me.webp" urgent={open} />
          </div>
          <div>
            {about.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </Part>
      <Part title="GitHub" link={<a {...linkTo(`https://github.com/${github}`)}>@{github}</a>}>
        <GitHubActivity username={github} open={open} load={load} />
      </Part>
      <Part title="Work">
        {jobs.map((job, i) => (
          <article className="job" key={job.company}>
            <div className="job-object">
              <Object3D id={job.object} tall={1.3} order={i + 1} />
            </div>
            <div>
              <div className="line">
                <h3>{job.company}</h3>
                <span className="dates">{job.dates}</span>
              </div>
              <p>{job.role}</p>
            </div>
            <div className="job-more">
              <Points of={job.points} />
              {job.work && <WorkLink id={job.work} />}
            </div>
          </article>
        ))}
      </Part>
      <Part title="Projects">
        {projects.map((p) => (
          <div className="project" key={p.name}>
            <h3>{p.name}</h3>
            <p>
              <Words of={p.text} />
            </p>
            <div>
              {p.links.map((l) => (
                <a key={l.href} {...linkTo(l.href)} aria-label={`${p.name}: ${l.label}`}>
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
