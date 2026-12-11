import type { Path } from "@/content/papers/36-ddim/toy";

type Sample = readonly [number, number];
type Point = Path["points"][number];

export const blue = "#73d8ff";
export const gold = "#ffd178";
export const pink = "#f78eb8";
export const epsilon = 0.05;
export const horizon = 2;
const variances = [1, 0.35];
const scale = (time: number, axis: number) => Math.sqrt((variances[axis] + time ** 2) / (variances[axis] + epsilon ** 2));

export const starts: Sample[] = [[0.59, 0.37], [-0.38, 0.35], [0.07, -0.46]];
export const toPoint = (time: number, [x, y]: Sample): Point => [-2.7 + 5.4 * (time - epsilon) / (horizon - epsilon), x, y];

// The Gaussian marginals have covariance diag(variances) + t²I.
export const onFlow = ([x, y]: Sample, time: number): Sample => [x * scale(time, 0), y * scale(time, 1)];
export const curves = starts.map((end): Path => ({
  color: blue,
  points: Array.from({ length: 40 }, (_, i) => {
    const time = epsilon + (horizon - epsilon) * i / 39;
    return toPoint(time, onFlow(end, time));
  }),
}));

export function predict([x, y]: Sample, time: number): Sample {
  // A deliberately imperfect endpoint predictor whose bias vanishes at ε.
  const bias = 0.17 * (time - epsilon);
  return [x / scale(time, 0) + bias, y / scale(time, 1) - bias * 0.6];
}

function normal(seed: number) {
  let state = seed;
  function uniform() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state + 1) / 4294967297;
  }
  return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
}

export function sample(calls: number, seed: number) {
  const z = normal(seed);
  let input: Sample = [horizon * z(), horizon * z()];
  let endpoint = predict(input, horizon);
  const paths: Path[] = [{ color: gold, points: [toPoint(horizon, input), toPoint(epsilon, endpoint)] }];
  for (const time of [0.85, 0.4].slice(0, calls - 1)) {
    const sigma = Math.sqrt(time ** 2 - epsilon ** 2);
    input = [endpoint[0] + sigma * z(), endpoint[1] + sigma * z()];
    paths.push({ color: pink, points: [toPoint(epsilon, endpoint), toPoint(time, input)] });
    endpoint = predict(input, time);
    paths.push({ color: gold, points: [toPoint(time, input), toPoint(epsilon, endpoint)] });
  }
  return { paths, endpoint };
}
