import { work } from "../data/work.js";
import { linkTo } from "../lib/links.js";
import { nextWork, pathFor } from "../lib/paths.js";
import Object3D from "./Object3D.jsx";
import Part from "./Part.jsx";
import Points from "./Points.jsx";

const Section = (props) => <Part level="h3" {...props} />;

const Pieces = ({ of }) =>
  of.map(({ title, text }) => (
    <div className="piece" key={title}>
      <h4>{title}</h4>
      {text.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
  ));

/** What I did at one company, in detail. `home` is the version of the front page that Back returns to. */
export default function Work({ id, home }) {
  const { object, company, role, dates, site, tools, intro, short, why, parts, did, hard, results } = work[id];
  const next = nextWork(id);
  const back = (
    <a href={pathFor(home)} data-back="">
      Back
    </a>
  );
  return (
    <article className="work">
      <div className="trail">{back}</div>
      <div className="work-head">
        <Object3D id={object} tall={1.3} order={0} />
        <div>
          <div className="line">
            <h2 tabIndex={-1}>{company}</h2>
            <span className="dates">{dates}</span>
          </div>
          <p>{role}</p>
        </div>
      </div>
      <div className="work-intro">
        <p>{intro}</p>
        <p className="aside">
          {tools}. <a {...linkTo(site.href)}>{site.label}</a>
        </p>
      </div>
      <Section title="In short">
        <Points of={short} />
      </Section>
      <Section title="Why it’s needed">
        <div className="running">
          {why.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </Section>
      <Section title="How it fits together">
        {parts.map(({ name, items, text }) => (
          <div className="piece" key={name}>
            <h4>{name}</h4>
            {items ? <Points of={items} /> : <p>{text}</p>}
          </div>
        ))}
      </Section>
      <Section title="What I did">
        <Pieces of={did} />
      </Section>
      {hard && (
        <Section title="The hard parts">
          <Pieces of={hard} />
        </Section>
      )}
      {results && (
        <Section title="Results">
          <Points of={results} />
        </Section>
      )}
      <div className="trail last">
        {back}
        {next && <a href={pathFor(next)}>Next: {work[next].company}</a>}
      </div>
    </article>
  );
}
