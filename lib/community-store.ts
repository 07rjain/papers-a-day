import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { normalizeTitle } from "./arxiv";
import type { PaperComment, Suggestion, SuggestionStatus } from "./community-types";

export function communityStore(): Redis | null {
  for (const [url, token] of [
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
  ]) {
    if (url && token) return new Redis({ url, token, automaticDeserialization: false });
  }
  return null;
}

type Scope = "suggestions" | "comments" | "votes";

const limits = {
  suggestions: [5, 20],
  comments: [10, 40],
  votes: [30, 0],
};

export function hashVisitor(headers: Headers): string | null {
  const salt = process.env.IP_HASH_SALT || process.env.CURATOR_TOKEN;
  if (!salt) return null;
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.split(",")[0].trim() || "unknown";
  return createHash("sha256").update(ip).update(salt).digest("hex");
}

export async function allowRequest(redis: Redis, scope: Scope, visitor: string) {
  // Start each window on its first request and check both limits before consuming either.
  return (await redis.eval<unknown[], number>(`
    for i, key in ipairs(KEYS) do
      if tonumber(redis.call('GET', key) or '0') >= tonumber(ARGV[i]) then return 0 end
    end
    for i, key in ipairs(KEYS) do
      if redis.call('INCR', key) == 1 then
        redis.call('EXPIRE', key, i == 1 and 3600 or 86400)
      end
    end
    return 1
  `, limits[scope][1] ? [`rl:${scope}:${visitor}:hour`, `rl:${scope}:${visitor}:day`] :
    [`rl:${scope}:${visitor}:hour`], limits[scope])) === 1;
}

// A submission counts as its submitter's +1. All vote paths share this membership check.
const vote = `
  local function vote(id, visitor, updatedAt)
    local key = 'sugg:' .. id
    local data = redis.call('HGET', key, 'data')
    if not data then return {'missing'} end
    if redis.call('SADD', 'sugg:voters:' .. id, visitor) == 0 then return {'duplicate', data} end
    local suggestion = cjson.decode(data)
    suggestion.votes = suggestion.votes + 1
    suggestion.updatedAt = updatedAt
    data = cjson.encode(suggestion)
    redis.call('HSET', key, 'data', data)
    return {'voted', data}
  end
`;

function titleKey(title: string) {
  return `sugg:byTitle:${createHash("sha256").update(normalizeTitle(title) || title).digest("hex")}`;
}

export async function submitSuggestion(
  redis: Redis,
  input: Pick<Suggestion, "arxivId" | "title" | "authors" | "abstractUrl" | "text" | "reason" | "verified">,
  visitor: string,
) {
  const id = randomUUID();
  const createdAt = new Date();
  const suggestion: Suggestion = {
    ...input, id, status: "under_review", votes: 1,
    createdAt: createdAt.toISOString(), updatedAt: createdAt.toISOString(),
  };
  const keys = ["sugg:index", titleKey(input.title)];
  if (input.arxivId) keys.push(`sugg:byArxiv:${input.arxivId}`);
  const [result, data] = await redis.eval<unknown[], ["created" | "voted" | "duplicate", string]>(vote + `
    local existing = (#KEYS == 3 and redis.call('GET', KEYS[3])) or redis.call('GET', KEYS[2])
    if existing then
      local outcome = vote(existing, ARGV[4], ARGV[5])
      if outcome[1] ~= 'missing' then return outcome end
    end

    local key = 'sugg:' .. ARGV[1]
    redis.call('HSET', key, 'data', ARGV[2], 'titleKey', KEYS[2])
    redis.call('SET', KEYS[2], ARGV[1])
    if #KEYS == 3 then
      redis.call('HSET', key, 'arxivKey', KEYS[3])
      redis.call('SET', KEYS[3], ARGV[1])
    end
    redis.call('ZADD', KEYS[1], ARGV[3], ARGV[1])
    redis.call('SADD', 'sugg:voters:' .. ARGV[1], ARGV[4])
    return {'created', ARGV[2]}
  `, keys, [id, JSON.stringify(suggestion), createdAt.getTime(), visitor, suggestion.createdAt]);
  return { result, suggestion: JSON.parse(data) as Suggestion };
}

export async function voteForSuggestion(redis: Redis, id: string, visitor: string) {
  const [result, data] = await redis.eval<unknown[], ["missing" | "voted" | "duplicate", string?]>(
    vote + "return vote(ARGV[1], ARGV[2], ARGV[3])", [], [id, visitor, new Date().toISOString()],
  );
  return { result, suggestion: data ? JSON.parse(data) as Suggestion : null };
}

export async function listSuggestions(redis: Redis): Promise<Suggestion[]> {
  const ids = await redis.zrange<string[]>("sugg:index", 0, -1, { rev: true });
  const result: Suggestion[] = [];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const pipeline = redis.pipeline();
    for (const id of ids.slice(offset, offset + 100)) pipeline.hget(`sugg:${id}`, "data");
    const rows = await pipeline.exec<(string | null)[]>();
    for (const row of rows) {
      if (row) result.push(JSON.parse(row) as Suggestion);
    }
  }
  return result.sort((a, b) => Number(b.status === "queued") - Number(a.status === "queued") ||
    b.votes - a.votes || b.createdAt.localeCompare(a.createdAt));
}

export async function setSuggestionStatus(redis: Redis, id: string, status: SuggestionStatus) {
  return (await redis.eval<unknown[], number>(`
    local data = redis.call('HGET', KEYS[1], 'data')
    if not data then return 0 end
    local suggestion = cjson.decode(data)
    suggestion.status = ARGV[1]
    suggestion.updatedAt = ARGV[2]
    redis.call('HSET', KEYS[1], 'data', cjson.encode(suggestion))
    return 1
  `, [`sugg:${id}`], [status, new Date().toISOString()])) === 1;
}

export async function deleteSuggestion(redis: Redis, id: string) {
  return (await redis.eval<unknown[], number>(`
    for _, field in ipairs({'titleKey', 'arxivKey'}) do
      local key = redis.call('HGET', KEYS[1], field)
      if key and redis.call('GET', key) == ARGV[1] then redis.call('DEL', key) end
    end
    redis.call('DEL', KEYS[2])
    redis.call('ZREM', KEYS[3], ARGV[1])
    return redis.call('DEL', KEYS[1])
  `, [`sugg:${id}`, `sugg:voters:${id}`, "sugg:index"], [id])) === 1;
}

export async function listComments(redis: Redis, slug: string): Promise<PaperComment[]> {
  const comments = await redis.zrange<string[]>(`comments:${slug}`, 0, -1, { rev: true });
  return comments.map((value) => JSON.parse(value) as PaperComment);
}

export async function addComment(redis: Redis, slug: string, name: string, body: string): Promise<PaperComment> {
  const now = new Date();
  const comment = { id: randomUUID(), name, body, createdAt: now.toISOString() };
  const data = JSON.stringify(comment);
  await redis.multi()
    .zadd(`comments:${slug}`, { score: now.getTime(), member: data })
    .hset(`comments:byId:${slug}`, { [comment.id]: data })
    .exec();
  return comment;
}

export async function deleteComment(redis: Redis, slug: string, id: string) {
  return (await redis.eval<unknown[], number>(`
    local data = redis.call('HGET', KEYS[2], ARGV[1])
    if not data then return 0 end
    redis.call('HDEL', KEYS[2], ARGV[1])
    return redis.call('ZREM', KEYS[1], data)
  `, [`comments:${slug}`, `comments:byId:${slug}`], [id])) === 1;
}
