/** A titled part of a page. `level` is that of its heading. */
export default function Part({ title, link, level = "h2", children }) {
  const Heading = level;
  return (
    <section className="part">
      <div className="part-head">
        <Heading>{title}</Heading>
        {link}
      </div>
      <div>{children}</div>
    </section>
  );
}
