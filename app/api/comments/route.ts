import { getPaper } from "@/content/catalog";
import { apiError, commentError, paperNotFound, rateLimited, readJson, storageUnavailable } from "@/lib/community-api";
import { addComment, allowRequest, communityStore, hashVisitor, listComments } from "@/lib/community-store";
import { passesFormChecks, validateText } from "@/lib/guardrails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug || !getPaper(slug)) return apiError(404, paperNotFound, "paper_unknown");
  try {
    return Response.json({ comments: await listComments(redis, slug) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return storageUnavailable();
  }
}

export async function POST(request: Request) {
  const redis = communityStore();
  if (!redis) return storageUnavailable();
  const fields = await readJson(request);
  const name = validateText(fields?.name === undefined ? "" : fields.name, "name");
  const body = validateText(fields?.body, "body");
  if (!fields || name === null || body === null || !passesFormChecks(fields.website, fields.renderedAt) ||
      Object.keys(fields).some((key) => !["name", "body", "website", "renderedAt"].includes(key))) {
    return apiError(400, commentError, "comment_input");
  }
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug || !getPaper(slug)) return apiError(404, paperNotFound, "paper_unknown");
  const visitor = hashVisitor(request.headers);
  if (!visitor) return storageUnavailable();
  try {
    if (!await allowRequest(redis, "comments", visitor)) return apiError(429, rateLimited, "comment_rate");
    return Response.json({ comment: await addComment(redis, slug, name || "Anonymous", body) }, { status: 201 });
  } catch {
    return storageUnavailable();
  }
}
