"use client";

import { useEffect, useRef } from "react";
import { ArrowHelper, GridHelper, OrthographicCamera, Scene, Vector3, WebGLRenderer } from "three";

export const unconditional = [1.35, 0.18, 0.55] as const;
export const conditional = [1.82, 0.65, 0.29] as const;
export const vectorColors = { unconditional: "#73d8ff", conditional: "#c4a0ff", guided: "#ffd178" };

export function guidedPrediction(weight: number) {
  return conditional.map((coordinate, i) => coordinate + weight * (coordinate - unconditional[i]));
}

export function VectorScene({ weight }: { weight: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<(weight: number) => void>(null);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas: surface, antialias: true });
    } catch {
      surface.hidden = true;
      return;
    }
    const scene = new Scene();
    renderer.setClearColor("#101623");
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const camera = new OrthographicCamera(-4, 4, 2, -2, 0.1, 100);
    camera.position.set(1, 4.5, 9);
    camera.lookAt(1.45, 0.75, 0);
    const grid = new GridHelper(8, 8, "#55617b", "#283146");
    const arrows = Object.values(vectorColors).map((color) => new ArrowHelper(undefined, undefined, 1, color));
    scene.add(grid, ...arrows);

    let activeWeight = 0;
    draw.current = (nextWeight) => {
      activeWeight = nextWeight;
      const { clientWidth, clientHeight } = surface;
      if (!clientWidth || !clientHeight) return;
      const ratio = clientWidth / clientHeight;
      const halfWidth = Math.max(2.85, 1.65 * ratio);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfWidth / ratio;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      [unconditional, conditional, guidedPrediction(nextWeight)].forEach((coordinates, i) => {
        const vector = new Vector3(...coordinates);
        const length = vector.length();
        arrows[i].setDirection(vector.normalize());
        arrows[i].setLength(length, 0.24, 0.15);
      });
      arrows[2].visible = nextWeight !== 0;
      renderer.render(scene, camera);
    };

    const observer = new ResizeObserver(() => draw.current?.(activeWeight));
    observer.observe(surface);
    return () => {
      observer.disconnect();
      draw.current = null;
      arrows.forEach((arrow) => arrow.dispose());
      grid.geometry.dispose();
      grid.material.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => draw.current?.(weight), [weight]);

  return <canvas ref={canvas} role="img" aria-label="Three-dimensional noise prediction arrows. The coordinates follow below."
    style={{ width: "100%", height: "clamp(170px, 34vw, 270px)", borderRadius: 12 }} />;
}
