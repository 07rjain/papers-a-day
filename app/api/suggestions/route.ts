import { papers } from "@/content/catalog";
import { lookupArxiv, normalizeArxivId, normalizeTitle } from "@/lib/arxiv";
import { apiError, arxivUnavailable, rateLimited, readJson, storageUnavailable, suggestionError } from "@/lib/community-api";
import { allowRequest, communityStore, hashVisitor, submitSuggestion } from "@/lib/community-store";
import { passesFormChecks, validateText } from "@/lib/guardrails";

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

export async function POST(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();

  const fields = await readJson(request);
  const arxiv = validateText(fields?.arxiv === undefined ? "" : fields.arxiv, "arxiv");
  const title = validateText(fields?.title === undefined ? "" : fields.title, "title");
  const reason = validateText(fields?.reason === undefined ? "" : fields.reason, "reason");
  if (!fields || arxiv === null || title === null || reason === null ||
      !passesFormChecks(fields.website, fields.renderedAt) ||
      (!arxiv && !normalizeTitle(title)) || Object.keys(fields).some((key) =>
        !["arxiv", "title", "reason", "website", "renderedAt"].includes(key))) {
    return apiError(400, suggestionError, "suggestion_input");
  }
  const id = normalizeArxivId(arxiv);
  if (arxiv && !id) return apiError(400, suggestionError, "arxiv_input");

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
      paper = await lookupArxiv(id ? { id } : { title });
    } catch {
      return apiError(503, arxivUnavailable, "arxiv_unavailable");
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
      title: paper?.title ?? title,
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
