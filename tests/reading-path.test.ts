import assert from "node:assert/strict";
import { test } from "node:test";
import { learningOrder, paperNeighbors } from "../content/catalog";
import { definitionsIn } from "../content/definitions";
import { readingTitle } from "../content/format";

test("each paper has its own beginner guide and an incoming transition", () => {
  const order = learningOrder();
  for (const key of ["beginnerQuestion", "whyToday", "leadIn"] as const) {
    assert.equal(new Set(order.map(p => p[key])).size, order.length, key);
  }
  order.forEach((paper, index) => {
    assert.ok(paper.shortName.trim() && paper.whyToday.trim() && paper.leadIn.trim(), paper.slug);
    assert.match(readingTitle(paper), /^.+ - .+\?$/, paper.slug);
    assert.notEqual(readingTitle(paper), paper.title);
    const prose = paper.explanation.flat().filter(part => typeof part === "string").join(" ");
    assert.ok(definitionsIn(prose).length > 0, paper.slug);
    const { prev, next } = paperNeighbors(paper.slug);
    assert.equal(prev, order[index - 1] ?? null);
    assert.equal(next, order[index + 1] ?? null);
  });
});

test("inline definitions prefer complete terms and only mark the first mention in a group", () => {
  const seen = new Set<string>();
  const entries = definitionsIn("Large language models, an LLM, tokenized word vectors and matrices.", seen);
  assert.deepEqual(entries.map(m => m.entry.term), ["Large language model", "Word vector", "Matrix"]);
  assert.deepEqual(definitionsIn("Another matrix and two LLMs", seen), []);
  assert.deepEqual(definitionsIn("clip a video with CLIP").map(m => m.word), ["CLIP"]);
  assert.deepEqual(definitionsIn("self‑attention and attention").map(m => m.entry.term), ["Self-attention", "Attention"]);
});
