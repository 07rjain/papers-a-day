import type { Metadata } from "next";
import { MindMap } from "@/components/graph/MindMap";
import { graphEdges, graphNodes } from "@/content/graph";
import "@/components/graph/graph.css";

export const metadata: Metadata = {
  title: "Mind map",
  description: "Explore how the papers build on each other and find a reading order.",
};

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string | string[] }>;
}) {
  const { focus } = await searchParams;

  return (
    <div className="mind-map">
      <header className="map-intro">
        <h1>Mind map</h1>
        <p>Follow arrows from a prerequisite to the papers that build on it. Select a paper to trace its connections.</p>
      </header>
      <MindMap nodes={graphNodes} edges={graphEdges} focus={typeof focus === "string" ? focus : undefined} />
    </div>
  );
}
