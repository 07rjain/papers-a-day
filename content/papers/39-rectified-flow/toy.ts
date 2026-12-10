import type { Path, Point } from "@/content/papers/36-ddim/toy";

export const colors = { pairs: "#ff939f", first: "#73d8ff", reflow: "#ffd178", marker: "#ffffff" };

export const starts: Point[] = [[1.1, 0.6], [-1.1, -0.6], [0.35, -1.15], [-0.35, 1.15]];
const shift: Point = [0.8, -0.45];

// Independent standard Gaussians interpolate to N(t·shift, variance(t)·I).
// Their exact flow scales the centered sample by sqrt(variance(t)).
// After reflow, paired points differ only by shift, so velocity is constant.
const variance = (t: number) => (1 - t) ** 2 + t ** 2;
const scale = (mode: "pairs" | "first" | "reflow", t: number) => {
  if (mode === "pairs") return 1 - 2 * t;
  if (mode === "first") return Math.sqrt(variance(t));
  return 1;
};

function point(t: number, x: number, y: number): Path["points"][number] {
  return [6 * t - 3, x, y];
}

export function position(start: Point, mode: "pairs" | "first" | "reflow", t: number) {
  const s = scale(mode, t);
  return point(t, t * shift[0] + s * start[0], t * shift[1] + s * start[1]);
}

export function trajectory(start: Point, mode: "pairs" | "first" | "reflow"): Path {
  return { color: colors[mode], points: Array.from({ length: 41 }, (_, i) => position(start, mode, i / 40)) };
}

export function euler(start: Point, mode: "first" | "reflow", steps: number) {
  const dt = 1 / steps;
  let [x, y] = start;
  const points = [point(0, x, y)];
  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const drift = mode === "first" ? (2 * t - 1) / variance(t) : 0;
    x += dt * (shift[0] + drift * (x - t * shift[0]));
    y += dt * (shift[1] + drift * (y - t * shift[1]));
    points.push(point((i + 1) * dt, x, y));
  }
  const [, targetX, targetY] = position(start, mode, 1);
  return { path: { points, color: colors.marker }, error: Math.hypot(x - targetX, y - targetY) };
}
