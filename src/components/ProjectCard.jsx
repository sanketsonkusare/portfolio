const ext = { target: "_blank", rel: "noopener noreferrer" };

export default function ProjectCard({ project: p, highlighted }) {
  const cls = p.featured ? "card wide" : "card";
  const image = (
    <div className="im">
      <img src={p.image} alt="" loading="lazy" />
    </div>
  );
  const title = (
    <h3>
      {p.title}
      {p.featured && <span className="tag">Featured</span>}
    </h3>
  );

  return (
    <article className={cls} id={p.id} data-highlighted={highlighted || undefined}>
      {image}
      <div className="bd">
        {title}
        <p>{p.description}</p>
        <div className="st">{p.stack}</div>
        <div className="lk">
          {p.live && <a href={p.live} {...ext}>{p.liveLabel ?? "Live"}</a>}
          {p.github && <a href={p.github} {...ext}>GitHub</a>}
          {p.extraLinks?.map((l) => (
            <a key={l.href} href={l.href} {...ext}>{l.label}</a>
          ))}
        </div>
      </div>
    </article>
  );
}
