import type { Path, Point } from "@/content/papers/36-ddim/toy";

export const colors = { forward: "#73d8ff", reverse: "#f38fbf", ode: "#ffd178" };
export const modes = ["Forward SDE", "Reverse SDE", "Probability flow ODE"] as const;
export type Mode = (typeof modes)[number];

const initialVariance: Point = [0.20, 0.06];
const diffusionSquared = 1.6;
const steps = 80;
const variance = (time: number, axis: number) => initialVariance[axis] + diffusionSquared * time;

export const score = (point: Point, time: number): Point =>
  [-point[0] / variance(time, 0), -point[1] / variance(time, 1)];

export const scenePoint = (time: number, [x, y]: Point): Path["points"][number] =>
  [(time - 0.5) * 5, x * 0.75, y * 0.75];

function normalGenerator(seed: number) {
  let state = seed;
  function uniform() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state + 1) / 4294967297;
  }
  return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
}

export function pathsFor(mode: Mode, seed: number) {
  const normal = normalGenerator(seed);
  const increments = normalGenerator(seed + 500);
  const forward = mode === "Forward SDE";
  const ode = mode === "Probability flow ODE";
  const startTime = forward ? 0 : 1;
  const dt = 1 / steps;
  return Array.from({ length: 10 }, (): Path => {
    let point: Point = [normal() * Math.sqrt(variance(startTime, 0)), normal() * Math.sqrt(variance(startTime, 1))];
    const points = [scenePoint(startTime, point)];
    for (let step = 0; step < steps; step++) {
      const t = forward ? step * dt : 1 - step * dt;
      const next = forward ? t + dt : t - dt;
      const [x, y] = score(point, t);
      if (ode) {
        // Exact solution of the Gaussian probability flow ODE.
        point = [point[0] * Math.sqrt(variance(next, 0) / variance(t, 0)),
          point[1] * Math.sqrt(variance(next, 1) / variance(t, 1))];
      } else {
        const push = forward ? 0 : diffusionSquared * dt;
        const noise = Math.sqrt(diffusionSquared * dt);
        point = [point[0] + push * x + noise * increments(), point[1] + push * y + noise * increments()];
      }
      points.push(scenePoint(next, point));
    }
    return { points, color: forward ? colors.forward : ode ? colors.ode : colors.reverse };
  });
}

export function predictorCorrector(count: number, seed: number) {
  const normal = normalGenerator(seed);
  const time = 0.75;
  const next = 0.58;
  const start: Point = [1.35, -0.85];
  const [x, y] = score(start, time);
  const dt = time - next;
  const noise = Math.sqrt(diffusionSquared * dt);
  let point: Point = [start[0] + dt * diffusionSquared * x + noise * normal(),
    start[1] + dt * diffusionSquared * y + noise * normal()];
  const prediction = [scenePoint(time, start), scenePoint(next, point)];
  const corrections = [scenePoint(next, point)];
  const step = 0.07;
  for (let i = 0; i < count; i++) {
    const [sx, sy] = score(point, next);
    point = [point[0] + step * sx + Math.sqrt(2 * step) * normal(),
      point[1] + step * sy + Math.sqrt(2 * step) * normal()];
    corrections.push(scenePoint(next, point));
  }
  return [{ points: prediction, color: colors.reverse }, { points: corrections, color: colors.ode }];
}
