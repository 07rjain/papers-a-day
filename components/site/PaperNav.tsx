import Link from "next/link";
import type { PaperMeta } from "@/content/types";
import { padNumber, readingTitle } from "@/content/format";

export function PaperNav({
  prev,
  next,
}: {
  prev: PaperMeta | null;
  next: PaperMeta | null;
}) {
  if (!prev && !next) return null;
  return (
    <nav className="paper-nav" aria-label="Other papers">
      {prev ? (
        <Link className="prev" href={`/papers/${prev.slug}`}>
          <span className="label">Previous</span>
          <span className="dest">
            {padNumber(prev.number)} {readingTitle(prev)}
          </span>
        </Link>
      ) : (
        <Link className="prev" href="/foundations">
          <span className="label">Previous</span>
          <span className="dest">00 AI foundations</span>
        </Link>
      )}
      {next ? (
        <Link className="next" href={`/papers/${next.slug}`}>
          <span className="label">Next</span>
          <span className="dest">
            {padNumber(next.number)} {readingTitle(next)}
          </span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
