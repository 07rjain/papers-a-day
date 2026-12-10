import "server-only";
import { XMLParser, XMLValidator } from "fast-xml-parser";

export function normalizeArxivId(input: string): string | null {
  let value = input.normalize("NFKC").trim().replace(/^arxiv:\s*/i, "");
  if (/^(?:https?:\/\/|(?:export\.)?arxiv\.org\/)/i.test(value)) {
    const link = /^(?:https?:\/\/)?(?:export\.)?arxiv\.org\/(abs|pdf)\/([^?#]+)(?:[?#].*)?$/i.exec(value);
    if (!link) return null;
    value = link[2];
    if (link[1].toLowerCase() === "pdf") value = value.replace(/\.pdf$/i, "");
  }
  const id = /^((?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7}))(?:v[1-9]\d*)?$/i.exec(value);
  return id?.[1].toLowerCase() ?? null;
}

// Match complete URL tokens before looking for IDs so paths on other sites
// cannot be mistaken for arXiv references.
const arxivCandidate = /(?<![\p{L}\p{N}_.@/+-])(?:https?:\/\/[^\s<>"\]]+|(?:export\.)?arxiv\.org\/[^\s<>"\]]+|(?:arxiv:\s*)?(?:\d{4}\.\d{4,5}|[a-z][a-z.-]*\/\d{7})(?:v[1-9]\d*)?)(?![\p{L}\p{N}_/+-]|\.\w)/giu;

export function extractArxivId(input: string): string | null {
  for (const [candidate] of input.normalize("NFKC").matchAll(arxivCandidate)) {
    const link = candidate.replace(/[).,;!?]+$/, "")
      .replace(/^((?:https?:\/\/)?(?:export\.)?arxiv\.org)\/html\//i, "$1/abs/");
    const id = normalizeArxivId(link);
    if (id) return id;
  }
  return null;
}

export function normalizeTitle(title: string): string {
  return title.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Sm}]/gu, "");
}

interface ArxivPaper {
  arxivId: string;
  title: string;
  authors: string;
  abstractUrl: string;
}

interface Entry {
  id?: string;
  title?: string;
  author?: { name?: string } | { name?: string }[];
}

export async function lookupArxiv(query: { id: string } | { title: string }): Promise<ArxivPaper | null> {
  const url = new URL("https://export.arxiv.org/api/query");
  if ("id" in query) {
    url.searchParams.set("id_list", query.id);
  } else {
    url.searchParams.set("search_query", `ti:"${query.title.replace(/["\\]/g, " ")}"`);
    url.searchParams.set("max_results", "3");
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!response.ok) throw new Error("arXiv request failed");
  const xml = await response.text();
  if (/<!DOCTYPE/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error("Invalid arXiv feed");
  const feed = new XMLParser({ parseTagValue: false, processEntities: true }).parse(xml).feed;
  if (!feed || typeof feed !== "object") throw new Error("Missing arXiv feed");
  const entries: Entry[] = [feed.entry ?? []].flat();
  for (const entry of entries) {
    if (typeof entry.id !== "string" || typeof entry.title !== "string") continue;
    const arxivId = normalizeArxivId(entry.id);
    const title = entry.title.replace(/\s+/gu, " ").trim();
    if (!arxivId || !title) continue;
    if ("id" in query ? arxivId !== query.id : normalizeTitle(title) !== normalizeTitle(query.title)) continue;

    const authors = [entry.author ?? []].flat().flatMap(({ name }) => name?.trim() || []);
    return {
      arxivId,
      title,
      authors: authors.slice(0, 6).join(", ") + (authors.length > 6 ? ", et al." : ""),
      abstractUrl: `https://arxiv.org/abs/${arxivId}`,
    };
  }
  return null;
}
