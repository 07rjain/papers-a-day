import Link from "next/link";
import { graphEdges, graphNodes } from "@/content/graph";
import { clusters } from "@/content/graph-clusters";
import { padNumber } from "@/content/format";
import "./graph.css";

export function PaperRelationships({ slug }: { slug: string }) {
  const paper = graphNodes.find((node) => node.slug === slug)!;
  const groups = [
    {
      title: "Builds on",
      empty: "This paper has no prerequisites in the collection.",
      links: graphEdges.filter((edge) => edge.to === slug).map(({ from, reason }) => ({ slug: from, reason })),
    },
    {
      title: "Leads to",
      empty: "No papers in the collection build directly on this one yet.",
      links: graphEdges.filter((edge) => edge.from === slug).map(({ to, reason }) => ({ slug: to, reason })),
    },
  ].map((group) => ({
    ...group,
    links: group.links.map((link) => ({ ...link, paper: graphNodes.find((node) => node.slug === link.slug)! })),
  }));
  const [before, after] = groups;

  return (
    <section className="paper-graph" aria-labelledby="paper-graph-heading">
      <h2 id="paper-graph-heading">Paper connections</h2>
      <Link href={`/map?focus=${slug}`} className="paper-mini">
        <span className="paper-mini-flow" aria-hidden="true">
          {before.links.length > 0 && (
            <>
              <span className="paper-mini-neighbors">
                {before.links.map(({ paper }) => (
                  <span key={paper.slug} style={{ borderColor: clusters[paper.cluster].color }}>
                    {padNumber(paper.number)} {paper.title}
                  </span>
                ))}
              </span>
              <span className="paper-mini-arrow">→</span>
            </>
          )}
          <strong style={{ borderColor: clusters[paper.cluster].color }}>
            {padNumber(paper.number)} {paper.title}
          </strong>
          {after.links.length > 0 && (
            <>
              <span className="paper-mini-arrow">→</span>
              <span className="paper-mini-neighbors">
                {after.links.map(({ paper }) => (
                  <span key={paper.slug} style={{ borderColor: clusters[paper.cluster].color }}>
                    {padNumber(paper.number)} {paper.title}
                  </span>
                ))}
              </span>
            </>
          )}
        </span>
        <span>Open in the mind map</span>
      </Link>
      <div className="paper-graph-groups">
        {groups.map(({ title, links, empty }) => (
          <section key={title}>
            <h3>{title}</h3>
            {links.length ? (
              <ul>
                {links.map(({ paper, reason }) => (
                  <li key={paper.slug}>
                    <Link href={`/papers/${paper.slug}`}>
                      <strong>{padNumber(paper.number)} {paper.title}</strong>
                      <span>{reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p>{empty}</p>}
          </section>
        ))}
      </div>
    </section>
  );
}
