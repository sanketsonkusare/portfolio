/**
 * Clip path for a rectangle whose corners are superellipse quarters. Curvature starts and ends at
 * zero where a corner meets a straight edge (G2), unlike a plain border-radius.
 */
export function smoothCorners(w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  const n = 2 / 3.1;
  const corner = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 32) * Math.PI;
    return [r - r * Math.cos(a) ** n, r - r * Math.max(0, Math.sin(a)) ** n];
  });
  const points = [
    ...corner,
    ...corner.map(([x, y]) => [w - y, x]),
    ...corner.map(([x, y]) => [w - x, h - y]),
    ...corner.map(([x, y]) => [y, h - x]),
  ];
  return `path("M${points.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z")`;
}
