import type { Metadata } from "next";
import Link from "next/link";
import { SuggestionVote } from "@/components/community/CommunityForms";
import { normalizeArxivId } from "@/lib/arxiv";
import { formatCommunityDate } from "@/lib/community-date";
import { communityStore, listSuggestions } from "@/lib/community-store";
import { unavailable, type Suggestion, type SuggestionStatus } from "@/lib/community-types";

export const metadata: Metadata = { title: "Paper suggestions" };
export const dynamic = "force-dynamic";

const statusLabels: Record<SuggestionStatus, string> = {
  queued: "Queued: fundamentals covered",
  needs_prereqs: "Needs prerequisites first",
  under_review: "Under review",
};

export default async function SuggestionsPage() {
  const redis = communityStore();
  let suggestions: Suggestion[] = [];
  let failed = false;
  if (redis) {
    try {
      suggestions = await listSuggestions(redis);
    } catch {
      failed = true;
    }
  }

  return (
    <div className="community-page">
      <header className="home-intro">
        <h1>Paper suggestions</h1>
        <p className="lede">
          Anyone can suggest a paper, and a curator reviews each one. Once the site covers the
          fundamentals a paper builds on, the curator can consider it as an upcoming release.
          Suggestions never change the daily schedule automatically.
        </p>
        <p><Link href="/suggest">Suggest a paper</Link></p>
      </header>
      {failed ? <p className="community-note">{unavailable}</p> : suggestions.length === 0 ? (
        <p className="community-note">No suggestions yet.</p>
      ) : (
        <ol className="community-list">
          {suggestions.map((item) => {
            const arxivId = normalizeArxivId(item.arxivId ?? "");
            return (
              <li key={item.id}>
                <h2 className="community-title community-suggestion-text">{item.text ?? item.title}</h2>
                {item.text === undefined && item.reason && <p className="community-suggestion-text">{item.reason}</p>}
                {arxivId && <p><a href={`https://arxiv.org/abs/${arxivId}`}>arXiv:{arxivId}</a></p>}
                {item.authors && <p className="community-note">{item.authors}</p>}
                <div className="community-meta">
                  <span className="community-badge" data-status={item.status}>{statusLabels[item.status]}</span>
                  <span className="community-badge">{item.verified ? "Verified" : "Unverified"}</span>
                  <time dateTime={item.createdAt}>{formatCommunityDate(item.createdAt)}</time>
                </div>
                <SuggestionVote id={item.id} initialVotes={item.votes} />
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
