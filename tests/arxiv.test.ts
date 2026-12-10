import assert from "node:assert/strict";
import { test } from "node:test";
import { extractArxivId, lookupArxiv, normalizeArxivId } from "../lib/arxiv";
import { validateText } from "../lib/guardrails";

const ids = {
  "2307.09288": "2307.09288",
  "2307.09288v2": "2307.09288",
  "arXiv:2307.09288": "2307.09288",
  "https://arxiv.org/abs/2307.09288": "2307.09288",
  "https://arxiv.org/pdf/2307.09288v1": "2307.09288",
  "https://export.arxiv.org/pdf/2307.09288v1.pdf": "2307.09288",
  "arxiv.org/abs/2307.09288": "2307.09288",
  "cs/0112017": "cs/0112017",
  "https://arxiv.org/pdf/math.GT/0112017v2.pdf": "math.gt/0112017",
};

for (const [input, id] of Object.entries(ids)) {
  test(`normalizes ${input}`, () => {
    assert.equal(normalizeArxivId(input), id);
    assert.equal(validateText(input, "arxiv"), input);
  });
}

test("rejects malformed or off-site arXiv identifiers", () => {
  for (const value of ["2307.123", "2307.09288v0", "https://evil.net/abs/2307.09288", "https://arxiv.org@evil.net/abs/2307.09288"]) {
    assert.equal(normalizeArxivId(value), null);
  }
});

test("extracts embedded arXiv references and ignores other URL paths", () => {
  for (const [input, id] of Object.entries(ids)) {
    assert.equal(extractArxivId(`A related result (${input}).`), id);
  }
  assert.equal(extractArxivId("See https://arxiv.org/html/2307.09288v2#abstract"), "2307.09288");
  assert.equal(extractArxivId("https://github.com/example/2307.09288"), null);
  assert.equal(extractArxivId("https://arxiv.org.evil.net/abs/2307.09288"), null);
  assert.equal(extractArxivId("See 2307.09288v0 for context"), null);
  assert.equal(extractArxivId("See 2307.092888 for context"), null);
});

test("queries arXiv by ID or title and uses canonical metadata", async (t) => {
  const title = "Models & Agents: A System Prompt Study";
  const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry>
    <id>http://arxiv.org/abs/2307.09288v3</id><title> Models &amp; Agents: A
    System Prompt Study </title>
    ${Array.from({ length: 7 }, (_, index) => `<author><name>Author ${index + 1}</name></author>`).join("")}
  </entry></feed>`;
  const mock = t.mock.method(globalThis, "fetch", async () => new Response(xml));
  const result = await lookupArxiv({ id: "2307.09288" });
  assert.deepEqual(result, {
    arxivId: "2307.09288", title, abstractUrl: "https://arxiv.org/abs/2307.09288",
    authors: "Author 1, Author 2, Author 3, Author 4, Author 5, Author 6, et al.",
  });
  const calledUrl = (index: number) => mock.mock.calls[index].arguments[0] as unknown as URL;
  assert.equal(calledUrl(0).origin, "https://export.arxiv.org");
  assert.equal(calledUrl(0).searchParams.get("id_list"), "2307.09288");
  const titleQuery = "models agents, a system prompt study";
  assert.deepEqual(await lookupArxiv({ title: titleQuery }), result);
  assert.equal(calledUrl(1).searchParams.get("search_query"), `ti:"${titleQuery}"`);
  assert.equal(calledUrl(1).searchParams.get("max_results"), "3");
  assert.equal(await lookupArxiv({ title: "Unknown paper" }), null);
  assert.equal(await lookupArxiv({ id: "2307.09289" }), null);
});

test("distinguishes an empty feed from an arXiv service error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("<feed><title>arXiv</title></feed>"));
  assert.equal(await lookupArxiv({ id: "2307.09288" }), null);
  t.mock.restoreAll();
  t.mock.method(globalThis, "fetch", async () => new Response("Down", { status: 503 }));
  await assert.rejects(lookupArxiv({ id: "2307.09288" }), /arXiv request failed/);
});
