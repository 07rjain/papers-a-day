import { createHash, timingSafeEqual } from "node:crypto";
import { getPaper } from "@/content/catalog";
import { apiError, invalidRequest, isId, paperNotFound, readJson, storageUnavailable, suggestionNotFound } from "@/lib/community-api";
import { communityStore, deleteComment, deleteSuggestion, listComments, listSuggestions, setSuggestionStatus } from "@/lib/community-store";
import { suggestionStatuses, type SuggestionStatus } from "@/lib/community-types";

export const runtime = "nodejs";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function POST(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();
  const token = process.env.CURATOR_TOKEN;
  if (!token) return apiError(503, "Curator controls are disabled.", "curator_disabled");
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${token}`))) {
    return apiError(401, "Unauthorized.", "curator_auth");
  }
  const fields = await readJson(request);
  if (!fields) return apiError(400, invalidRequest, "curator_input");
  const { action, id, slug, status } = fields;
  try {
    if (action === "list") {
      if (slug === undefined) return Response.json({ suggestions: await listSuggestions(redis) });
      if (typeof slug !== "string" || !getPaper(slug)) return apiError(404, paperNotFound, "paper_unknown");
      const [suggestions, comments] = await Promise.all([listSuggestions(redis), listComments(redis, slug)]);
      return Response.json({ suggestions, comments });
    }
    if (isId(id)) {
      if (action === "setStatus" && suggestionStatuses.includes(status as SuggestionStatus)) {
        return await setSuggestionStatus(redis, id, status as SuggestionStatus) ?
          Response.json({ ok: true }) : apiError(404, suggestionNotFound, "suggestion_unknown");
      }
      if (action === "deleteSuggestion") {
        return await deleteSuggestion(redis, id) ?
          Response.json({ ok: true }) : apiError(404, suggestionNotFound, "suggestion_unknown");
      }
      if (action === "deleteComment") {
        if (typeof slug !== "string" || !getPaper(slug)) return apiError(404, paperNotFound, "paper_unknown");
        return await deleteComment(redis, slug, id) ?
          Response.json({ ok: true }) : apiError(404, "Comment not found.", "comment_unknown");
      }
    }
    return apiError(400, invalidRequest, "curator_input");
  } catch {
    return storageUnavailable();
  }
}
