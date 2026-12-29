"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowHelper, BufferGeometry, GridHelper, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial,
  OrthographicCamera, Points, PointsMaterial, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from "three";

export type Vec = [number, number, number];
export type Shape =
  | { kind: "dots"; points: Vec[]; color: string; size?: number }
  | { kind: "line"; points: Vec[]; color: string; opacity?: number }
  | { kind: "arrow"; from: Vec; to: Vec; color: string }
  | { kind: "ball"; at: Vec; color: string; radius?: number };

export function Space3D({ shapes, description }: { shapes: Shape[]; description: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<{ group: Group; draw: () => void } | null>(null);
  const [angle, setAngle] = useState(20);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas: surface, antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setClearColor("#101623");
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new Scene();
    const camera = new OrthographicCamera(-4, 4, 2.5, -2.5, 0.1, 50);
    camera.position.set(0, 4.2, 9);
    camera.lookAt(0, -0.4, 0);
    const grid = new GridHelper(7, 14, "#566780", "#263447");
    grid.position.y = -1.6;
    const group = new Group();
    scene.add(grid, group);
    const draw = () => {
      const { clientWidth, clientHeight } = surface;
      if (!clientWidth || !clientHeight) return;
      const aspect = clientWidth / clientHeight;
      const half = Math.max(3.8, 2.4 * aspect);
      camera.left = -half;
      camera.right = half;
      camera.top = half / aspect;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(surface);
    world.current = { group, draw };
    return () => {
      observer.disconnect();
      world.current = null;
      grid.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const current = world.current;
    if (!current) return;
    const cleanup: (() => void)[] = [];
    for (const shape of shapes) {
      if (shape.kind === "dots" || shape.kind === "line") {
        const geometry = new BufferGeometry().setFromPoints(shape.points.map((p) => new Vector3(...p)));
        const object = shape.kind === "dots"
          ? new Points(geometry, new PointsMaterial({ color: shape.color, size: shape.size ?? 6, sizeAttenuation: false }))
          : new Line(geometry, new LineBasicMaterial({ color: shape.color, transparent: true, opacity: shape.opacity ?? 1 }));
        current.group.add(object);
        cleanup.push(() => { current.group.remove(object); geometry.dispose(); object.material.dispose(); });
      } else if (shape.kind === "arrow") {
        const from = new Vector3(...shape.from);
        const delta = new Vector3(...shape.to).sub(from);
        const length = delta.length();
        if (length < 1e-3) continue;
        const arrow = new ArrowHelper(delta.normalize(), from, length, shape.color, Math.min(0.35, length * 0.35), Math.min(0.22, length * 0.22));
        current.group.add(arrow);
        cleanup.push(() => { current.group.remove(arrow); arrow.dispose(); });
      } else {
        const geometry = new SphereGeometry(shape.radius ?? 0.12, 16, 12);
        const material = new MeshBasicMaterial({ color: shape.color });
        const ball = new Mesh(geometry, material);
        ball.position.set(...shape.at);
        current.group.add(ball);
        cleanup.push(() => { current.group.remove(ball); geometry.dispose(); material.dispose(); });
      }
    }
    current.draw();
    return () => cleanup.forEach((dispose) => dispose());
  }, [shapes]);

  useEffect(() => {
    const current = world.current;
    if (!current) return;
    current.group.rotation.y = (angle * Math.PI) / 180;
    current.draw();
  }, [angle]);

  return (
    <div>
      <canvas ref={canvas} role="img" aria-label={description} hidden={failed}
        style={{ width: "100%", height: "clamp(220px, 40vw, 340px)", borderRadius: 12, display: failed ? "none" : "block" }} />
      {failed ? <p>{description}</p> : (
        <p><label>Rotate view · {angle}°
          <input type="range" min={-90} max={90} value={angle} onChange={(event) => setAngle(Number(event.target.value))} />
        </label></p>
      )}
    </div>
  );
}
