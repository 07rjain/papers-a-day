import type { Metadata } from "next";
import Link from "next/link";
import { SuggestionForm } from "@/components/community/CommunityForms";
import { communityStore } from "@/lib/community-store";
import { unavailable } from "@/lib/community-types";

export const metadata: Metadata = { title: "Suggest a paper" };
export const dynamic = "force-dynamic";

export default function SuggestPage() {
  const enabled = Boolean(communityStore());
  return (
    <div className="community-page">
      <header className="home-intro">
        <h1>Suggest a paper</h1>
        {enabled && <p className="lede">Enter an arXiv URL or ID, a paper title, or any text. GitHub links are fine.</p>}
      </header>
      {enabled ? <SuggestionForm /> : <p className="community-note">{unavailable}</p>}
      <p><Link href="/suggestions">Browse suggestions</Link></p>
    </div>
  );
}
