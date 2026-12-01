"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { unavailable, type PaperComment } from "@/lib/community-types";

interface Feedback {
  error?: string;
  message?: string;
  href?: string;
}

export function CommunityFeedback({ feedback }: { feedback: Feedback | null }) {
  return (
    <div aria-live="polite">
      {feedback && (
        <p className={feedback.error ? "community-error" : "community-note"}>
          {feedback.error ?? feedback.message}
          {feedback.href && <> <Link href={feedback.href}>Read the paper</Link></>}
        </p>
      )}
    </div>
  );
}

function Honeypot() {
  return (
    <div hidden>
      <label htmlFor="community-website">Website</label>
      <input id="community-website" name="website" autoComplete="off" tabIndex={-1} />
    </div>
  );
}

async function postJson<T>(endpoint: string, fields: Record<string, unknown>) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  return { ok: response.ok, data: await response.json() as T & Feedback };
}

export function SuggestionForm() {
  const [renderedAt] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setPending(true);
    setFeedback(null);
    try {
      const { ok, data } = await postJson("/api/suggestions", { ...values, renderedAt });
      setFeedback(data);
      if (ok) form.reset();
    } catch {
      setFeedback({ error: unavailable });
    } finally {
      setPending(false);
    }
  }

  if (feedback?.error === unavailable) return <CommunityFeedback feedback={feedback} />;

  return (
    <form className="community-form" onSubmit={submit}>
      <fieldset disabled={pending}>
        <label>
          arXiv URL or ID
          <input name="arxiv" maxLength={100} spellCheck={false} />
        </label>
        <label>
          Paper title
          <input name="title" maxLength={300} />
        </label>
        <label>
          Short reason <small>(optional, 280 characters)</small>
          <textarea name="reason" maxLength={280} rows={3} />
        </label>
        <Honeypot />
        <button className="community-button" type="submit">{pending ? "Submitting…" : "Submit suggestion"}</button>
      </fieldset>
      <CommunityFeedback feedback={feedback} />
    </form>
  );
}

export function CommentForm({ endpoint, onComment }: {
  endpoint: string;
  onComment: (comment: PaperComment) => void;
}) {
  const [renderedAt] = useState(Date.now);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setPending(true);
    setFeedback(null);
    try {
      const { ok, data } = await postJson<{ comment: PaperComment }>(endpoint, { ...values, renderedAt });
      if (ok) {
        onComment(data.comment);
        form.reset();
        setBody("");
        setFeedback({ message: "Comment posted." });
      } else {
        setFeedback(data);
      }
    } catch {
      setFeedback({ error: unavailable });
    } finally {
      setPending(false);
    }
  }

  if (feedback?.error === unavailable) return <CommunityFeedback feedback={feedback} />;

  return (
    <form className="community-form" onSubmit={submit}>
      <fieldset disabled={pending}>
        <label>
          Display name <small>(optional)</small>
          <input name="name" maxLength={40} autoComplete="off" />
        </label>
        <label>
          Comment
          <textarea name="body" minLength={2} maxLength={1000} rows={4} required
            value={body} onChange={(event) => setBody(event.target.value)} aria-describedby="comment-count" />
        </label>
        <small id="comment-count">{body.length}/1000 characters</small>
        <Honeypot />
        <button className="community-button" type="submit">{pending ? "Posting…" : "Post comment"}</button>
      </fieldset>
      <p className="community-note">
        Comments are public and anonymous. Plain text only; links (except arxiv.org), HTML and inappropriate content are rejected.
      </p>
      <CommunityFeedback feedback={feedback} />
    </form>
  );
}

export function SuggestionVote({ id, initialVotes }: { id: string; initialVotes: number }) {
  const [votes, setVotes] = useState(initialVotes);
  const [pending, setPending] = useState(false);
  const [used, setUsed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function vote() {
    setPending(true);
    setFeedback(null);
    try {
      const { ok, data } = await postJson<{ votes: number }>("/api/suggestions/vote", { id });
      if (ok) {
        setVotes(data.votes);
        setUsed(true);
      }
      setFeedback(data);
    } catch {
      setFeedback({ error: unavailable });
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <div className="community-vote">
        <span>{votes} {votes === 1 ? "vote" : "votes"}</span>
        <button className="community-button" type="button" aria-label="Upvote this suggestion"
          disabled={pending || used} onClick={vote}>+1</button>
      </div>
      <CommunityFeedback feedback={feedback} />
    </div>
  );
}
