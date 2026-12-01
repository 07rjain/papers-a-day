"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { clusters, type Cluster } from "@/content/graph-clusters";
import type { GraphEdge, GraphNode } from "@/content/graph";
import { padNumber } from "@/content/format";

const nodeWidth = 172;
const nodeHeight = 38;
const columnWidth = 218;
const rowHeight = 54;
const inset = 25;
const minZoom = 0.32;
const maxZoom = 2;

function reachable(slug: string, edges: GraphEdge[], direction: "from" | "to") {
  const seen = new Set([slug]);
  const pending = [slug];
  const other = direction === "from" ? "to" : "from";
  while (pending.length) {
    const current = pending.pop();
    for (const edge of edges) {
      if (edge[direction] === current && !seen.has(edge[other])) {
        seen.add(edge[other]);
        pending.push(edge[other]);
      }
    }
  }
  return seen;
}

type Point = { x: number; y: number };

export function MindMap({ nodes, edges, focus }: { nodes: GraphNode[]; edges: GraphEdge[]; focus?: string }) {
  const [selected, setSelected] = useState(focus);
  const [hovered, setHovered] = useState<string>();
  const [cluster, setCluster] = useState<Cluster>();
  const [view, setView] = useState<"map" | "path">("map");
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<SVGSVGElement>(null);
  const scale = useRef(1);
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);
  const origin = useRef<Point | null>(null);

  const groups = new Map<number, GraphNode[]>();
  for (const node of nodes) {
    const group = groups.get(node.depth);
    if (group) group.push(node);
    else groups.set(node.depth, [node]);
  }
  const maxRows = Math.max(...Array.from(groups.values(), (group) => group.length));
  const width = (groups.size - 1) * columnWidth + nodeWidth + inset * 2;
  const height = maxRows * rowHeight + inset * 2;
  const positions = new Map<string, Point>();
  for (const [depth, group] of groups) {
    group.forEach((node, row) => positions.set(node.slug, {
      x: inset + depth * columnWidth,
      y: inset + (maxRows - group.length) * rowHeight / 2 + row * rowHeight,
    }));
  }

  const active = nodes.find(({ slug }) => slug === (hovered ?? selected));
  const ancestors = active ? reachable(active.slug, edges, "to") : undefined;
  const descendants = active ? reachable(active.slug, edges, "from") : undefined;
  const visible = new Set(active
    ? [...ancestors!, ...descendants!]
    : nodes.filter((node) => !cluster || node.cluster === cluster).map((node) => node.slug));

  function changeZoom(next: number, anchor?: Point, previousAnchor = anchor) {
    const panel = viewport.current;
    const drawing = canvas.current;
    if (!panel || !drawing) return;
    const point = anchor ?? { x: panel.clientWidth / 2, y: panel.clientHeight / 2 };
    const previous = previousAnchor ?? point;
    const value = Math.max(minZoom, Math.min(next, maxZoom));
    const ratio = value / scale.current;
    const left = (panel.scrollLeft + previous.x) * ratio - point.x;
    const top = (panel.scrollTop + previous.y) * ratio - point.y;
    scale.current = value;
    drawing.style.width = `${width * value}px`;
    drawing.style.height = `${height * value}px`;
    panel.scrollTo(left, top);
    setZoom(value);
  }

  useEffect(() => {
    const panel = viewport.current;
    if (!panel) return;
    const onWheel = (event: WheelEvent) => {
      if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const bounds = panel.getBoundingClientRect();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      changeZoom(scale.current * Math.exp(-delta * 0.002), {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });
    };
    panel.addEventListener("wheel", onWheel, { passive: false });
    return () => panel.removeEventListener("wheel", onWheel);
  });

  const focusedPosition = focus ? positions.get(focus) : undefined;
  const focusX = focusedPosition?.x;
  const focusY = focusedPosition?.y;
  useEffect(() => {
    const panel = viewport.current;
    if (panel && focusX !== undefined && focusY !== undefined) {
      panel.scrollTo(focusX + nodeWidth / 2 - panel.clientWidth / 2, focusY + nodeHeight / 2 - panel.clientHeight / 2);
    }
  }, [focusX, focusY]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!pointers.current.size) {
      dragged.current = false;
      origin.current = point;
    }
    pointers.current.set(event.pointerId, point);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const panel = event.currentTarget;
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    if (!dragged.current && pointers.current.size === 1 && origin.current
      && Math.hypot(next.x - origin.current.x, next.y - origin.current.y) < 5) return;
    dragged.current = true;
    setHovered(undefined);
    panel.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, next);
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const bounds = panel.getBoundingClientRect();
      const distance = Math.hypot(previous.x - other.x, previous.y - other.y);
      if (distance > 0) {
        changeZoom(
          scale.current * Math.hypot(next.x - other.x, next.y - other.y) / distance,
          { x: (next.x + other.x) / 2 - bounds.left, y: (next.y + other.y) / 2 - bounds.top },
          { x: (previous.x + other.x) / 2 - bounds.left, y: (previous.y + other.y) / 2 - bounds.top },
        );
      }
    } else {
      panel.scrollLeft -= next.x - previous.x;
      panel.scrollTop -= next.y - previous.y;
    }
  }

  return (
    <>
      <div className="map-toolbar">
        <div className="map-controls" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Graph</button>
          <button type="button" aria-pressed={view === "path"} onClick={() => setView("path")}>Learning path</button>
        </div>
        <div className="map-controls" hidden={view !== "map"} role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" disabled={zoom <= minZoom} onClick={() => changeZoom(zoom / 1.25)}>−</button>
          <button type="button" onClick={() => changeZoom(1)} aria-label="Reset zoom">{Math.round(zoom * 100)}%</button>
          <button type="button" aria-label="Zoom in" disabled={zoom >= maxZoom} onClick={() => changeZoom(zoom * 1.25)}>+</button>
        </div>
      </div>
      <div hidden={view !== "map"} onPointerLeave={() => setHovered(undefined)}>
        <div className="map-legend" role="group" aria-label="Highlight a cluster">
          {(Object.keys(clusters) as Cluster[]).map((key) => (
            <button type="button" key={key} aria-pressed={cluster === key} onClick={() => {
              setSelected(undefined);
              setHovered(undefined);
              setCluster(cluster === key ? undefined : key);
            }}>
              <span className="map-dot" style={{ background: clusters[key].color }} />
              {clusters[key].label}
            </button>
          ))}
        </div>
        <div className="map-viewport" ref={viewport} tabIndex={0} role="region" aria-label="Scrollable paper graph"
          onPointerDown={startDrag} onPointerMove={moveDrag}
          onPointerUp={(event) => pointers.current.delete(event.pointerId)}
          onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
          onPointerLeave={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) pointers.current.delete(event.pointerId);
          }}
          onClick={(event) => {
            if (event.target === canvas.current && !dragged.current) {
              setSelected(undefined);
              setHovered(undefined);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setSelected(undefined);
              setHovered(undefined);
            }
          }}>
          <svg ref={canvas} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-label="Paper dependencies">
            <defs>
              <marker id="map-arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 8 4 L 0 8 Z" fill="context-stroke" />
              </marker>
            </defs>
            {edges.map(({ from, to }) => {
              const start = positions.get(from)!;
              const end = positions.get(to)!;
              const x = start.x + nodeWidth;
              const y = start.y + nodeHeight / 2;
              const endY = end.y + nodeHeight / 2;
              const bend = Math.min(42, (end.x - x) / 2);
              const highlighted = active
                ? (ancestors!.has(from) && ancestors!.has(to)) || (descendants!.has(from) && descendants!.has(to))
                : visible.has(from) && visible.has(to);
              return <path key={`${from}/${to}`} className="map-edge"
                data-dimmed={!highlighted} data-active={Boolean(active && highlighted)}
                d={`M ${x} ${y} C ${x + bend} ${y}, ${end.x - bend} ${endY}, ${end.x} ${endY}`}
                markerEnd="url(#map-arrow)" />;
            })}
            {nodes.map((node) => {
              const { x, y } = positions.get(node.slug)!;
              const label = `${padNumber(node.number)} ${node.title}`;
              return (
                <a key={node.slug} href={`/papers/${node.slug}`} className="map-node" aria-label={label}
                  data-dimmed={!visible.has(node.slug)} data-active={active?.slug === node.slug}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && !event.buttons) setHovered(node.slug);
                  }}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.detail === 0) return;
                    event.preventDefault();
                    if (!dragged.current) {
                      setSelected(selected === node.slug ? undefined : node.slug);
                      setHovered(undefined);
                    }
                  }}>
                  <rect x={x} y={y} width={nodeWidth} height={nodeHeight} rx="6" stroke={clusters[node.cluster].color} />
                  <circle cx={x + 12} cy={y + nodeHeight / 2} r="3" fill={clusters[node.cluster].color} />
                  <text x={x + 22} y={y + nodeHeight / 2} dominantBaseline="central">{label}</text>
                </a>
              );
            })}
          </svg>
        </div>
        <div className="map-detail">
          {active ? (
            <article>
              <div>{clusters[active.cluster].label}</div>
              <h2><Link href={`/papers/${active.slug}`}>{padNumber(active.number)} {active.title}</Link></h2>
              <p>{active.hook}</p>
            </article>
          ) : <p>Drag to pan. Scroll or pinch to zoom. Select a paper to read its summary.</p>}
        </div>
      </div>
      <section hidden={view !== "path"} className="map-path" aria-label="Learning path">
        {Array.from(groups, ([depth, group]) => (
          <section key={depth}>
            <h2>{depth === 0 ? "Start here" : `Depth ${depth}`}</h2>
            <ul>
              {group.map((node) => (
                <li key={node.slug}>
                  <span className="map-dot" style={{ background: clusters[node.cluster].color }} />
                  <Link href={`/papers/${node.slug}`}>{padNumber(node.number)} {node.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </>
  );
}
