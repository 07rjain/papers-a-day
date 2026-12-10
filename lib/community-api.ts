import "server-only";
import { randomUUID } from "node:crypto";
import { unavailable } from "./community-types";

export const suggestionError = "This submission can't be accepted. Please enter an arXiv URL or ID, a paper title, or other plain text.";
export const commentError = "This comment can't be accepted. Please use a short plain-text name and a plain-text comment.";
export const invalidRequest = "This request can't be accepted.";
export const paperNotFound = "Paper not found.";
export const suggestionNotFound = "Suggestion not found.";
export const rateLimited = "Too many requests. Please try again later.";
export const arxivUnavailable = "arXiv is temporarily unavailable. Please try again later.";

export function apiError(status: number, error: string, category: string, extra?: Record<string, string>) {
  const requestId = randomUUID();
  console.info(JSON.stringify({ event: "community_rejection", requestId, category, count: 1 }));
  return Response.json({ error, ...extra }, { status, headers: { "X-Request-ID": requestId } });
}

export function storageUnavailable() {
  return apiError(503, unavailable, "storage_unavailable");
}

const maxBodyBytes = 8192;

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length")) > maxBodyBytes || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const result: unknown = JSON.parse(text + decoder.decode());
    return result !== null && typeof result === "object" && !Array.isArray(result) ?
      result as Record<string, unknown> : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(value);
}
