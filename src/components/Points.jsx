/** A list of short lines, each with a small dot. */
export default function Points({ of }) {
  return (
    <ul className="points">
      {of.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  );
}
