"use client";

import { useEffect, useRef } from "react";
import {
  BoxGeometry, BufferGeometry, Color, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial,
  OrthographicCamera, Scene, Vector3, WebGLRenderer,
} from "three";

export const frozen = "#73d8ff";
export const trainable = "#c4a0ff";
const connector = "#ffd375";

type Point = [number, number, number];

export function ArchitectureScene({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const draw = useRef<(enabled: boolean) => void>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true });
    } catch {
      canvas.hidden = true;
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new Scene();
    scene.background = new Color("#101623");
    const camera = new OrthographicCamera(-6, 6, 3, -3, 0.1, 50);
    camera.position.set(1.3, 3.2, 10);
    camera.lookAt(0, 0, 0);
    const blocks = new Group();
    scene.add(blocks);
    const geometry = new BoxGeometry(1, 1, 1);
    const resources: { dispose: () => void }[] = [geometry];

    function block(position: Point, size: Point, color: string) {
      const material = new MeshBasicMaterial({ color, transparent: true, opacity: 0.8 });
      const mesh = new Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.scale.set(...size);
      blocks.add(mesh);
      const outline = new LineBasicMaterial({ color: "#101623" });
      const frame = new BufferGeometry().setFromPoints([
        [-0.5, -0.5, 0.501], [0.5, -0.5, 0.501], [0.5, 0.5, 0.501],
        [-0.5, 0.5, 0.501], [-0.5, -0.5, 0.501],
      ].map((point) => new Vector3(...point)));
      mesh.add(new Line(frame, outline));
      resources.push(material, frame, outline);
      return material;
    }

    function path(points: Point[], color: string) {
      const lineGeometry = new BufferGeometry().setFromPoints(points.map((point) => new Vector3(...point)));
      const material = new LineBasicMaterial({ color, transparent: true });
      blocks.add(new Line(lineGeometry, material));
      resources.push(lineGeometry, material);
      return material;
    }

    const levels = [-2.7, -1.35, 0, 1.35, 2.7];
    const corrections = levels.map((x, index) => {
      const depth = 1.5 - index * 0.19;
      const lane = 0.3 + index * 0.24;
      block([x, 1.04, 0], [0.84, 0.42, depth], frozen);
      block([x, -1.02, 0], [0.84, 0.42, depth], trainable);
      const gate = block([x, -0.5, 0], [0.22, 0.19, 0.22], connector);
      block([x, 0.12, 0], [0.17, 0.17, 0.17], "#e1e9fa");
      path([[x, -0.81, 0], [x, -0.59, 0]], trainable);
      path([[x, 0.83, 0], [x, 0.12, 0], [x, 0.12, lane], [3.7, 0.12, lane]], frozen);
      return [gate, path([[x, -0.4, 0], [x, 0.12, 0]], connector)];
    });
    path([[-4.5, 1.04, 0], [3.12, 1.04, 0]], frozen);
    path([[-4.5, -1.02, 0], [3.12, -1.02, 0]], trainable);
    path([[-4.5, 1.04, 0], [-4.5, -1.02, 0]], "#aab7ca");
    block([-4.4, -1.75, 0], [0.66, 0.28, 0.85], connector);
    path([[-4.4, -1.61, 0], [-4.4, -1.02, 0]], connector);
    block([4.32, 0.12, 0.7], [1.32, 0.54, 1.5], frozen);
    let enabled = false;

    function render() {
      const surface = ref.current;
      if (!surface?.clientWidth || !surface.clientHeight) return;
      const aspect = surface.clientWidth / surface.clientHeight;
      const halfWidth = Math.max(5.6, aspect * 1.5);
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfWidth / aspect;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      corrections.flat().forEach((material) => { material.opacity = enabled ? 1 : 0.18; });
      renderer.setSize(surface.clientWidth, surface.clientHeight, false);
      renderer.render(scene, camera);
    }

    draw.current = (next) => {
      enabled = next;
      render();
    };
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      draw.current = null;
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
    };
  }, []);

  useEffect(() => { draw.current?.(active); }, [active]);

  return <canvas ref={ref} role="img"
    aria-label={`Schematic 3D U-Net connections. The upper blue frozen encoder and middle block feed a decoder, while the lower purple copy sends ${active ? "learned corrections" : "zero corrections"} through gold connectors.`}
    style={{ display: "block", width: "100%", height: "clamp(170px, 30vw, 270px)", borderRadius: 12 }} />;
}
