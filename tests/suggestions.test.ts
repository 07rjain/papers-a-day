import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../app/api/suggestions/route";
import type { Suggestion } from "../lib/community-types";

function submit(fields: Record<string, unknown>) {
  return POST(new Request("https://example.test/api/suggestions", {
    method: "POST",
    body: JSON.stringify({ website: "", renderedAt: Date.now() - 3000, ...fields }),
  }));
}

test("suggestions preserve submitted text and verify eligible arXiv references", async (t) => {
  const keys = ["KV_REST_API_URL", "KV_REST_API_TOKEN", "IP_HASH_SALT"] as const;
  const previous = keys.map((key) => process.env[key]);
  t.after(() => keys.forEach((key, index) => {
    const value = previous[index];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }));
  process.env.KV_REST_API_URL = "https://redis.example.test";
  process.env.KV_REST_API_TOKEN = "test-token";
  process.env.IP_HASH_SALT = "test-salt";

  const stored: Suggestion[] = [];
  const arxivRequests: URL[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input);
    if (url.hostname === "redis.example.test") {
      const [command] = JSON.parse(String(init?.body)) as string[][];
      if (command[1].includes("INCR")) return Response.json([{ result: 1 }]);
      const suggestion = command[Number(command[2]) + 4];
      stored.push(JSON.parse(suggestion));
      return Response.json([{ result: ["created", suggestion] }]);
    }
    assert.equal(url.hostname, "export.arxiv.org");
    arxivRequests.push(url);
    const id = url.searchParams.get("id_list");
    if (id === "2612.12345") return new Response("<feed><entry><id>https://arxiv.org/abs/2612.12345</id><title>Test Paper</title></entry></feed>");
    if (id) return new Response("<feed><title>arXiv</title></feed>");
    return new Response("Temporarily unavailable", { status: 503 });
  });

  const text = "  Ａ reading list\r\nhttps://github.com/example/papers  ";
  assert.equal((await submit({ text })).status, 201);
  assert.equal(arxivRequests.length, 0);
  assert.equal(stored[0].text, text);
  assert.equal(stored[0].verified, false);

  const embedded = "Interesting work (https://arxiv.org/abs/2612.12345v2).";
  assert.equal((await submit({ text: embedded })).status, 201);
  assert.equal(stored[1].text, embedded);
  assert.equal(stored[1].arxivId, "2612.12345");
  assert.equal(stored[1].verified, true);

  const unknown = await submit({ text: "See arXiv:2612.12346" });
  assert.equal(unknown.status, 400);
  assert.match(unknown.headers.get("x-request-id") ?? "", /^[a-f0-9-]{36}$/);
  assert.equal((await unknown.json()).error, "We couldn't find that paper on arXiv.");

  assert.equal((await submit({ title: "Another Test Paper", reason: "Useful background" })).status, 201);
  assert.equal(arxivRequests[2].searchParams.get("search_query"), 'ti:"Another Test Paper"');
  assert.equal(stored[2].text, "Another Test Paper\nUseful background");
  assert.equal(stored[2].verified, false);
  assert.equal((await submit({ text: "Paper", extra: true })).status, 400);
  assert.equal((await submit({ text: "Paper", website: "bot" })).status, 400);
});
