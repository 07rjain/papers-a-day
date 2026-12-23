import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/community/Comments";
import { PaperRelationships } from "@/components/graph/PaperRelationships";
import { DefinedText, definitionGroup } from "@/components/site/DefinedText";
import { Explanation } from "@/components/site/Explanation";
import { PaperNav } from "@/components/site/PaperNav";
import { StudyStatus } from "@/components/study/progress";
import { getPaper, learningOrder, paperNeighbors } from "@/content/catalog";
import { keyIdeas } from "@/content/study";
import { formatSent, padNumber, readingTitle } from "@/content/format";
import { interactives } from "@/content/interactives";

export function generateStaticParams() {
  return learningOrder().map((paper) => ({ slug: paper.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const paper = getPaper(slug);
  if (!paper) return { title: "Paper not found" };
  return {
    title: readingTitle(paper),
    description: paper.hook,
  };
}

export default async function PaperPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const paper = getPaper(slug);
  if (!paper) notFound();

  const { prev, next } = paperNeighbors(paper.slug);
  const Interactive = interactives[paper.slug];

  const introduce = definitionGroup();
  const recapTerm = definitionGroup();
  const recap = keyIdeas[paper.slug] ? (
    <section className="key-ideas" aria-labelledby="ideas-heading">
      <h2 id="ideas-heading">Key ideas</h2>
      <ul>
        {keyIdeas[paper.slug].map((idea) => (
          <li key={idea}>{recapTerm(idea)}</li>
        ))}
      </ul>
      <p>
        <Link href="/glossary">Glossary</Link>
      </p>
    </section>
  ) : null;

  return (
    <article className="paper">
      <p className="kicker">
        <Link href="/">All papers</Link>
        <span aria-hidden="true"> · </span>
        Day {padNumber(paper.number)}
        <span aria-hidden="true"> · </span>
        Sent {formatSent(paper.sent)}
      </p>
      <h1>{readingTitle(paper)}</h1>
      <p className="source-title">
        <a href={paper.url} target="_blank" rel="noreferrer">
          {paper.title}
          <span className="sr-only"> (opens the paper)</span>
        </a>
      </p>
      <p className="byline">
        {paper.authors} — {paper.year}
      </p>
      <section className="reading-note" aria-labelledby="why-heading">
        <h2 id="why-heading">Why it matters today</h2>
        <p>{introduce(paper.whyToday)}</p>
      </section>
      <p className="definition-hint">Select a dotted term for a definition or open the <Link href="/glossary">glossary</Link>.</p>
      {paper.video && (
        <>
          <p className="lede"><strong>Big idea.</strong> {introduce(paper.hook)}</p>
          {paper.abstract && <p>{introduce(paper.abstract)}</p>}
          <section aria-labelledby="video-heading">
            <h2 id="video-heading">Video explainer</h2>
            <video
              controls
              playsInline
              preload="metadata"
              poster={paper.video.poster}
              style={{ width: "100%", aspectRatio: "16 / 9", display: "block" }}
            >
              <source src={paper.video.src} type="video/mp4" />
              <track kind="captions" src={paper.video.captions} srcLang="en" label="English" />
              <a href={paper.video.src}>Download the video</a>
            </video>
          </section>
        </>
      )}
      <StudyStatus slug={paper.slug} />

      {!paper.video && recap}
      <Explanation paragraphs={paper.explanation} />

      {Interactive ? (
        <Interactive />
      ) : (
        <p className="k-text">The interactive page for this paper is not wired up yet.</p>
      )}

      {paper.video && recap}

      <section className="question" aria-labelledby="question-heading">
        <h2 id="question-heading">{paper.slug === "01-word2vec" ? "Open question" : "Question for today"}</h2>
        <p><DefinedText text={paper.question} /></p>
      </section>

      <details className="answer">
        <summary>Check your answer</summary>
        <p><DefinedText text={paper.answer} /></p>
      </details>

      {next && (
        <section className="reading-note" aria-labelledby="next-heading">
          <h2 id="next-heading">Up next · Day {padNumber(next.number)}</h2>
          <p><DefinedText text={next.leadIn} /></p>
          <Link href={`/papers/${next.slug}`}>{readingTitle(next)}</Link>
        </section>
      )}
      <PaperRelationships slug={paper.slug} />
      <Comments key={paper.slug} slug={paper.slug} />
      <PaperNav prev={prev} next={next} />
    </article>
  );
}
