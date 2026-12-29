import type { Vec } from "./Space3D";

export const TEAL = "#69e7c8";
export const AMBER = "#ffc381";
export const LILAC = "#c5afff";
export const WHITE = "#f4f7fb";

export const modes: Vec[] = [[-1.2, -0.6, 0.4], [1.9, -0.6, -0.6]];

export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function gaussian(next: () => number) {
  return Math.sqrt(-2 * Math.log(next() + 1e-9)) * Math.cos(2 * Math.PI * next());
}

export const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const length = (a: Vec) => Math.hypot(a[0], a[1], a[2]);

/** Denoised mean of an equal mixture of Gaussians seen through noise of width sigma. */
export function mixtureMean(x: Vec, centers: Vec[], sigma: number, width = 0): Vec {
  const variance = sigma * sigma + width * width;
  const logs = centers.map((c) => -(length(sub(c, x)) ** 2) / (2 * variance));
  const top = Math.max(...logs);
  const weights = logs.map((l) => Math.exp(l - top));
  const total = weights.reduce((a, b) => a + b, 0);
  let mean: Vec = [0, 0, 0];
  centers.forEach((c, i) => { mean = add(mean, add(c, sub(x, c), (width * width) / variance), weights[i] / total); });
  return mean;
}

export function ring(center: Vec, radius: number): Vec[] {
  return Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2;
    return [center[0] + radius * Math.cos(t), center[1], center[2] + radius * Math.sin(t)];
  });
}

export type Objective = "real" | "both" | "full";

const count = 36;
const next = seeded(58);
export const start: Vec[] = Array.from({ length: count }, () => [-2.6 + 0.18 * gaussian(next), -0.6 + 0.12 * gaussian(next), -1.4 + 0.18 * gaussian(next)]);
export const anchors: Vec[] = Array.from({ length: count }, (_, i) => {
  const m = modes[i % 2];
  return [m[0] + 0.3 * gaussian(next), m[1] + 0.12 * gaussian(next), m[2] + 0.3 * gaussian(next)];
});

/** Toy particle dynamics modelled on Figure 3. */
export function simulate(objective: Objective, steps: number): Vec[][] {
  const frames: Vec[][] = [start];
  let points = start;
  const sigma = 0.5;
  for (let s = 0; s < steps; s++) {
    const previous = points;
    points = previous.map((x, i) => {
      const real = mixtureMean(x, modes, sigma, objective === "real" ? 0 : 0.55);
      let move = sub(real, x);
      if (objective !== "real") move = sub(real, mixtureMean(x, previous, sigma, 0.4));
      const size = length(move);
      let updated = add(x, move, 0.1 * Math.min(1, 1 / (size + 1e-6)));
      if (objective === "full") updated = add(updated, sub(anchors[i], updated), 0.05);
      return [updated[0], -0.6 + (updated[1] + 0.6) * 0.9, updated[2]];
    });
    frames.push(points);
  }
  return frames;
}

export function coverage(points: Vec[]) {
  return modes.map((m) => points.filter((p) => Math.hypot(p[0] - m[0], p[2] - m[2]) < 0.9).length);
}
