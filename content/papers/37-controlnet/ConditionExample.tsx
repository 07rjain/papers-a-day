"use client";

import { useEffect, useRef } from "react";

export const conditionTypes = ["Canny edges", "Depth", "Pose", "Scribble"] as const;
export type Condition = typeof conditionTypes[number];

export const cues: Record<Condition, string> = {
  "Canny edges": "Thin outlines indicate where strong brightness changes occur. A contour can leave the object’s color, material and identity open.",
  Depth: "Brightness represents relative distance in this example. The nearer dancer is lighter than the farther stage.",
  Pose: "Connected joints specify where limbs bend. Clothing, body contours and the background are left open.",
  Scribble: "Loose strokes suggest a figure and floor line. The model has room to interpret shapes and add detail.",
};

type Point = [number, number];
const body: Point[] = [[148, 58], [109, 78], [72, 65], [44, 37], [66, 29], [98, 50], [125, 45], [146, 27], [168, 29], [183, 47], [211, 50], [250, 22], [267, 41], [228, 77], [193, 81], [183, 121], [216, 165], [204, 174], [157, 139], [113, 172], [98, 160], [135, 117]];
const limbs: Point[][] = [
  [[157, 32], [156, 63], [112, 62], [79, 58], [55, 35]],
  [[156, 63], [190, 65], [223, 63], [258, 33]],
  [[156, 63], [156, 117], [128, 145], [105, 166]],
  [[156, 117], [187, 145], [209, 169]],
];

function trace(context: CanvasRenderingContext2D, points: Point[], close = false) {
  context.beginPath();
  points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  if (close) context.closePath();
}

export function ConditionExample({ condition }: { condition: Condition }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    context.fillStyle = "#101623";
    context.fillRect(0, 0, 320, 190);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#eeeaff";
    context.lineWidth = 2;

    if (condition === "Depth") {
      const stage = context.createLinearGradient(0, 92, 0, 190);
      stage.addColorStop(0, "#354050");
      stage.addColorStop(1, "#909ca8");
      context.fillStyle = stage;
      context.fillRect(0, 92, 320, 98);
      trace(context, body, true);
      context.fillStyle = "#dbe6f5";
      context.fill();
    } else if (condition === "Pose") {
      limbs.forEach((limb, i) => {
        context.strokeStyle = ["#73d8ff", "#c4a0ff", "#ffd375", "#82ecd5"][i];
        trace(context, limb);
        context.lineWidth = 4;
        context.stroke();
        for (const [x, y] of limb) {
          context.beginPath();
          context.arc(x, y, 4, 0, 2 * Math.PI);
          context.fillStyle = "#ffffff";
          context.fill();
        }
      });
    } else if (condition === "Scribble") {
      context.lineWidth = 5;
      for (const points of [
        [[55, 38], [88, 55], [125, 57], [156, 68], [202, 63], [235, 49], [263, 29]],
        [[156, 68], [148, 111], [132, 146], [106, 170]],
        [[148, 111], [177, 139], [216, 173]],
        [[65, 178], [109, 176], [184, 181], [267, 179]],
      ] satisfies Point[][]) {
        trace(context, points);
        context.stroke();
      }
      context.beginPath();
      context.ellipse(158, 33, 13, 17, 0.13, 0, 2 * Math.PI);
      context.stroke();
    } else {
      trace(context, body, true);
      context.stroke();
      trace(context, [[13, 174], [79, 174]]);
      context.stroke();
      trace(context, [[236, 174], [307, 174]]);
      context.stroke();
    }
  }, [condition]);

  return <canvas ref={ref} width={640} height={380} role="img"
    aria-label={`Toy ${condition.toLowerCase()} map of the same dancer. ${cues[condition]}`}
    style={{ display: "block", width: "100%", maxWidth: 480, height: "auto", borderRadius: 12 }} />;
}
