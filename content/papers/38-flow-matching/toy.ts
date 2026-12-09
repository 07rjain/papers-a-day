export type Point = readonly [number, number];
export type Schedule = "Conditional OT" | "Diffusion-style";

export const colors = { noise: "#69d9ff", ot: "#ffcb70", diffusion: "#d3a5ff", average: "#f1f4f8" };
const sigmaMin = 0.18;
export const centers: Point[] = [[-1.6, -0.75], [1.35, 1.0]];
export const seeds: Point[] = [[-1.45, 0.3], [-0.75, 0.95], [-0.7, -0.95], [-0.22, 0.3],
  [0.2, -0.95], [0.48, 0.54], [0.76, 1.35], [0.96, -0.42], [1.35, 0.64]];

export function conditional(noise: Point, center: Point, time: number, schedule: Schedule): Point {
  // A VP-shaped example with exact toy endpoints. The two coefficients evolve at different rates.
  const alpha = schedule === "Conditional OT" ? time : Math.sin(Math.PI * time / 2);
  const sigma = schedule === "Conditional OT" ? 1 - (1 - sigmaMin) * time
    : Math.sqrt(1 - (1 - sigmaMin ** 2) * alpha ** 2);
  return [alpha * center[0] + sigma * noise[0], alpha * center[1] + sigma * noise[1]];
}

export function marginal(position: Point, time: number) {
  const sigma = 1 - (1 - sigmaMin) * time;
  const local = centers.map((center) => {
    const residual: Point = [position[0] - time * center[0], position[1] - time * center[1]];
    const velocity: Point = [center[0] - (1 - sigmaMin) * residual[0] / sigma,
      center[1] - (1 - sigmaMin) * residual[1] / sigma];
    return { velocity, logWeight: -(residual[0] ** 2 + residual[1] ** 2) / (2 * sigma ** 2) };
  });
  const peak = Math.max(...local.map(({ logWeight }) => logWeight));
  const weights = local.map(({ logWeight }) => Math.exp(logWeight - peak));
  const total = weights[0] + weights[1];
  const mix = (axis: 0 | 1) => (weights[0] * local[0].velocity[axis] + weights[1] * local[1].velocity[axis]) / total;
  const velocity: Point = [mix(0), mix(1)];
  return { velocity, local, weights: weights.map((weight) => weight / total) };
}

export function trace(start: Point, time: number) {
  const steps = 32;
  const dt = time / steps;
  let position = start;
  const point = (t: number) => [6 * t - 3, ...position] as const;
  const path = [point(0)];
  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    const first = marginal(position, t).velocity;
    const middle: Point = [position[0] + dt * first[0] / 2, position[1] + dt * first[1] / 2];
    const next = marginal(middle, t + dt / 2).velocity;
    position = [position[0] + dt * next[0], position[1] + dt * next[1]];
    path.push(point((i + 1) * dt));
  }
  return path;
}
