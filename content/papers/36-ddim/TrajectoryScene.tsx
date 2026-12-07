"use client";

import { useEffect, useRef } from "react";
import {
  BufferGeometry, GridHelper, Group, Line, LineBasicMaterial, OrthographicCamera,
  Points, PointsMaterial, Scene, Vector3, WebGLRenderer,
} from "three";
import type { Path } from "./toy";

export function TrajectoryScene({ paths, description }: { paths: Path[]; description: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<() => void>(null);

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
    renderer.setClearColor("#101623");
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new Scene();
    const camera = new OrthographicCamera(-4, 4, 2.5, -2.5, 0.1, 50);
    camera.position.set(1.7, 4.1, 9.5);
    camera.lookAt(0, 0, 0);
    const grid = new GridHelper(7, 14, "#566780", "#263447");
    grid.position.y = -2.3;
    const group = new Group();
    scene.add(grid, group);

    draw.current = () => {
      const { clientWidth, clientHeight } = surface;
      if (!clientWidth || !clientHeight) return;
      const aspect = clientWidth / clientHeight;
      const halfWidth = Math.max(3.9, 2.5 * aspect);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfWidth / aspect;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      renderer.render(scene, camera);
    };

    const observer = new ResizeObserver(() => draw.current?.());
    observer.observe(surface);
    surfaceData.current = group;
    return () => {
      observer.disconnect();
      surfaceData.current = null;
      draw.current = null;
      grid.dispose();
      renderer.dispose();
    };
  }, []);

  const surfaceData = useRef<Group>(null);
  useEffect(() => {
    const group = surfaceData.current;
    if (!group) return;
    const resources = paths.map(({ points, color }) => {
      const geometry = new BufferGeometry().setFromPoints(points.map((point) => new Vector3(...point)));
      const line = new Line(geometry, new LineBasicMaterial({ color }));
      const markers = new Points(geometry, new PointsMaterial({ color, size: 5, sizeAttenuation: false }));
      group.add(line, markers);
      return { geometry, line, markers };
    });
    draw.current?.();
    return () => resources.forEach(({ geometry, line, markers }) => {
      group.remove(line, markers);
      geometry.dispose();
      line.material.dispose();
      markers.material.dispose();
    });
  }, [paths]);

  return <canvas ref={canvas} role="img" aria-label={description}
    style={{ width: "100%", height: "clamp(170px, 34vw, 270px)", borderRadius: 12 }} />;
}
