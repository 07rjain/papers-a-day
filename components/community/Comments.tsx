"use client";

import { useEffect, useState } from "react";
import { unavailable, type PaperComment } from "@/lib/community-types";
import { formatCommunityDate } from "@/lib/community-date";
import { CommentForm } from "./CommunityForms";

export function Comments({ slug }: { slug: string }) {
  const [comments, setComments] = useState<PaperComment[] | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const endpoint = `/api/comments?slug=${encodeURIComponent(slug)}`;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Comments unavailable");
        const data: { comments: PaperComment[] } = await response.json();
        if (!controller.signal.aborted) setComments(data.comments);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, revision]);

  return (
    <section className="community-comments" aria-labelledby="comments-heading">
      <h2 id="comments-heading">Comments</h2>
      {!comments ? <p className="community-note" role="status">{error ? unavailable : "Loading comments…"}</p> : (
        <>
          <CommentForm endpoint={endpoint} onComment={(comment) => {
            setComments((current) => [comment, ...(current ?? [])]);
            setRevision((current) => current + 1);
          }} />
          {comments.length === 0 ? <p className="community-note">No comments yet.</p> : (
            <ol className="community-list">
              {comments.map((comment) => (
                <li key={comment.id}>
                  <div className="community-meta">
                    <strong>{comment.name}</strong>
                    <time dateTime={comment.createdAt}>{formatCommunityDate(comment.createdAt)}</time>
                  </div>
                  <p className="community-text">{comment.body}</p>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
