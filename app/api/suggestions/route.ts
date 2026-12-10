import { papers } from "@/content/catalog";
import { extractArxivId, lookupArxiv, normalizeArxivId, normalizeTitle } from "@/lib/arxiv";
import { apiError, arxivUnavailable, rateLimited, readJson, storageUnavailable, suggestionError } from "@/lib/community-api";
import { allowRequest, communityStore, hashVisitor, submitSuggestion } from "@/lib/community-store";
import { isSuggestionTitle, passesFormChecks, validateSuggestion } from "@/lib/guardrails";

export const runtime = "nodejs";

const covered = papers.map((paper) => ({
  slug: paper.slug,
  title: normalizeTitle(paper.title),
  arxivId: normalizeArxivId(paper.url),
}));

function alreadyCovered(arxivId: string | null, title: string) {
  return covered.find((paper) => (arxivId && paper.arxivId === arxivId) ||
    (title && paper.title === normalizeTitle(title)));
}

const legacyFields = { arxiv: 100, title: 300, reason: 280 } as const;

function readSuggestion(fields: Record<string, unknown>) {
  if ("text" in fields) {
    if (Object.keys(legacyFields).some((key) => key in fields) || typeof fields.text !== "string") return null;
    const value = validateSuggestion(fields.text);
    return value ? { text: fields.text, value, title: isSuggestionTitle(value) ? value : "", reason: "" } : null;
  }

  const legacy: Record<string, string> = {};
  for (const [key, max] of Object.entries(legacyFields)) {
    const raw = fields[key] === undefined ? "" : fields[key];
    if (typeof raw !== "string" || raw.length > max) return null;
    legacy[key] = raw;
  }
  const text = Object.values(legacy).filter((part) => part.trim()).join("\n");
  const value = validateSuggestion(text, 682);
  if (!value) return null;
  const title = legacy.title.normalize("NFKC").trim();
  return { text, value, title: isSuggestionTitle(title) ? title : "", reason: legacy.reason };
}

export async function POST(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();

  const fields = await readJson(request);
  if (!fields || !passesFormChecks(fields.website, fields.renderedAt) || Object.keys(fields).some((key) =>
    !["text", "arxiv", "title", "reason", "website", "renderedAt"].includes(key))) {
    return apiError(400, suggestionError, "suggestion_input");
  }
  const input = readSuggestion(fields);
  if (!input) return apiError(400, suggestionError, "suggestion_input");

  const { text, value, title, reason } = input;
  const id = extractArxivId(value);

  const visitor = hashVisitor(request.headers);
  if (!visitor) return storageUnavailable();

  try {
    if (!await allowRequest(redis, "suggestions", visitor)) {
      return apiError(429, rateLimited, "suggestion_rate");
    }
    let existing = alreadyCovered(id, id ? "" : title);
    if (existing) return coveredError(existing.slug);

    let paper;
    try {
      if (id || title) paper = await lookupArxiv(id ? { id } : { title });
    } catch {
      if (id) return apiError(503, arxivUnavailable, "arxiv_unavailable");
    }
    if (id && !paper) {
      return apiError(400, "We couldn't find that paper on arXiv.", "arxiv_unknown");
    }
    if (paper) {
      existing = alreadyCovered(paper.arxivId, paper.title);
      if (existing) return coveredError(existing.slug);
    }

    const { result, suggestion } = await submitSuggestion(redis, {
      arxivId: paper?.arxivId ?? null,
      authors: paper?.authors ?? null,
      abstractUrl: paper?.abstractUrl ?? null,
      title: paper?.title ?? (title || value),
      text,
      reason,
      verified: Boolean(paper),
    }, visitor);
    const message = {
      created: "Suggestion submitted.",
      voted: "Already suggested — we added your vote.",
      duplicate: "Already suggested — you’ve already voted.",
    }[result];
    return Response.json({ result, message, suggestion }, { status: result === "created" ? 201 : 200 });
  } catch {
    return storageUnavailable();
  }
}

function coveredError(slug: string) {
  return apiError(400, "That paper is already on the site.", "paper_covered", { href: `/papers/${slug}` });
}
