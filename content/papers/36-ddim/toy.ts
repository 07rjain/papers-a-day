export type Point = readonly [number, number];
export type Path = { points: readonly (readonly [number, number, number])[]; color: string };

export const colors = { deterministic: "#73d8ff", stochastic: "#c4a0ff", highlight: "#ffd178" };
const horizon = 24;
const mean = [1.12, -0.75];
const variance = [0.2, 0.62];

// The training data is a toy 2D Gaussian with diagonal covariance.
// This is the exact conditional mean of the corruption noise for that Gaussian.
const alpha = (time: number) => 1 / (1 + (time / 8) ** 2);
const noisePrediction = (value: number, a: number, axis: number) =>
  Math.sqrt(1 - a) * (value - Math.sqrt(a) * mean[axis]) / (a * variance[axis] + 1 - a);

function normalGenerator(seed: number) {
  let state = seed;
  function uniform() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state + 1) / 4294967297;
  }
  return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
}

export function sample(start: Point, steps: number, eta: number, seed: number, color: string): Path {
  const normal = normalGenerator(seed);
  const points: Path["points"][number][] = [[-3, ...start]];
  let state = [...start];
  for (let i = steps; i > 0; i--) {
    const a = alpha(horizon * i / steps);
    const next = alpha(horizon * (i - 1) / steps);
    const sigma = eta * Math.sqrt((1 - next) / (1 - a) * (1 - a / next));
    state = state.map((value, axis) => {
      const noise = noisePrediction(value, a, axis);
      const clean = (value - Math.sqrt(1 - a) * noise) / Math.sqrt(a);
      return Math.sqrt(next) * clean + Math.sqrt(Math.max(0, 1 - next - sigma ** 2)) * noise + sigma * normal();
    });
    points.push([-3 + 6 * (steps - i + 1) / steps, state[0], state[1]]);
  }
  return { points, color };
}

export function encode(clean: Point, steps: number): Path {
  let state = [...clean];
  const points: Path["points"][number][] = [[3, ...clean]];
  for (let i = 0; i < steps; i++) {
    const time = horizon * i / steps;
    const a = alpha(time);
    const next = alpha(time + horizon / steps);
    // Euler step in the paper’s rescaled coordinates (Eq. 13), toward noise.
    const delta = Math.sqrt((1 - next) / next) - Math.sqrt((1 - a) / a);
    state = state.map((value, axis) =>
      Math.sqrt(next) * (value / Math.sqrt(a) + delta * noisePrediction(value, a, axis)));
    points.push([3 - 6 * (i + 1) / steps, state[0], state[1]]);
  }
  return { points, color: colors.highlight };
}

export function endpoint(path: Path): Point {
  const [, y, z] = path.points[path.points.length - 1];
  return [y, z];
}

export function sphericalInterpolate(left: Point, right: Point, fraction: number): Point {
  const angle = Math.acos((left[0] * right[0] + left[1] * right[1]) / (Math.hypot(...left) * Math.hypot(...right)));
  const weight = (part: number) => Math.sin(part * angle) / Math.sin(angle);
  return [
    weight(1 - fraction) * left[0] + weight(fraction) * right[0],
    weight(1 - fraction) * left[1] + weight(fraction) * right[1],
  ];
}
