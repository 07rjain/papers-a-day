import { apiError, invalidRequest, isId, rateLimited, readJson, storageUnavailable, suggestionNotFound } from "@/lib/community-api";
import { allowRequest, communityStore, hashVisitor, voteForSuggestion } from "@/lib/community-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();
  const body = await readJson(request);
  if (!body || !isId(body.id) || Object.keys(body).length !== 1) {
    return apiError(400, invalidRequest, "vote_input");
  }
  const visitor = hashVisitor(request.headers);
  if (!visitor) return storageUnavailable();
  try {
    if (!await allowRequest(redis, "votes", visitor)) return apiError(429, rateLimited, "vote_rate");
    const { result, suggestion } = await voteForSuggestion(redis, body.id, visitor);
    if (!suggestion) return apiError(404, suggestionNotFound, "suggestion_unknown");
    return Response.json({
      result,
      votes: suggestion.votes,
      message: result === "voted" ? "Vote added." : "You’ve already voted.",
    });
  } catch {
    return storageUnavailable();
  }
}
