# Papers a Day

A static reading site for learning one AI research paper a day. Each paper has a plain-English explanation, the original interactive demos and quiz, a question for the day, and a collapsible answer key.

A public study site at [papers-a-day.subdomain.wtf](https://papers-a-day.subdomain.wtf). Next.js App Router, TypeScript, no extra Vercel config: `npm run build` produces the static pages.

## Develop

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Production build:

```bash
npm run build
npm start
```

## Routes

| Route | Page |
| --- | --- |
| `/` | All papers, one reading path, oldest sent-date first |
| `/foundations` | Day 0 · Optional AI foundations with five experiments and a quiz |
| `/papers/01-word2vec` | Efficient Estimation of Word Representations in Vector Space (2013) |
| `/papers/02-glove` | GloVe: Global Vectors for Word Representation (2014) |
| `/papers/03-seq2seq` | Sequence to Sequence Learning with Neural Networks (2014) |
| `/papers/04-bahdanau-attention` | Neural Machine Translation by Jointly Learning to Align and Translate (2014) |
| `/papers/05-transformer` | Attention Is All You Need (2017) |
| `/papers/06-bert` | BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding (2018) |
| `/papers/07-gpt2` | Language Models are Unsupervised Multitask Learners (2019) |
| `/papers/08-gpt3` | Language Models are Few-Shot Learners (2020) |
| `/papers/09-scaling-laws` | Scaling Laws for Neural Language Models (2020) |
| `/papers/10-instructgpt` | Training language models to follow instructions with human feedback (2022) |
| `/papers/11-chinchilla` | Training Compute-Optimal Large Language Models (2022) |
| `/papers/12-lora` | LoRA: Low-Rank Adaptation of Large Language Models (2021) |
| `/papers/13-dpo` | Direct Preference Optimization: Your Language Model is Secretly a Reward Model (2023) |
| `/papers/14-chain-of-thought` | Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (2022) |
| `/papers/15-self-consistency` | Self-Consistency Improves Chain of Thought Reasoning in Language Models (2023) |
| `/papers/16-react` | ReAct: Synergizing Reasoning and Acting in Language Models (2023) |
| `/papers/17-tree-of-thoughts` | Tree of Thoughts: Deliberate Problem Solving with Large Language Models (2023) |
| `/papers/18-reflexion` | Reflexion: Language Agents with Verbal Reinforcement Learning (2023) |
| `/papers/19-toolformer` | Toolformer: Language Models Can Teach Themselves to Use Tools (2023) |
| `/papers/20-rag` | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (2020) |
| `/papers/21-constitutional-ai` | Constitutional AI: Harmlessness from AI Feedback (2022) |
| `/papers/22-mixtral` | Mixtral of Experts (2024) |
| `/papers/23-deepseek-r1` | DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning (2025) |

Previous and next follow the sent date, oldest to newest. Unknown slugs 404.

## Adding a new paper

Each paper has its own folder, a reading guide and a place in the prerequisite graph.

1. Pick a slug, zero-padded number plus a short name, for example `06-bert`. The URL will be `/papers/06-bert`.

2. Create `content/papers/06-bert/content.ts` and export `meta`. Copy a neighbor and edit it. The object must satisfy `PaperMeta` in `content/types.ts`:

   - `number` — next integer in the learning sequence
   - `slug` — same string as the folder name
   - `title`, `authors`, `year`, `url` — the paper itself. `url` is where the title links
   - `sent` — `YYYY-MM-DD`. The homepage and the previous/next links follow this date, oldest first
   - `shortName` and `beginnerQuestion` — together these produce “Word2Vec - How can computers understand words?” Keep the full publication title in `title`.
   - `whyToday` — a concrete use or limitation that matters to a reader today
   - `leadIn` — connect the previous day’s problem to this question. The previous page shows it automatically. Check the following entry too if you insert a paper in the middle.
   - `hook` — short summary for metadata and the video introduction
   - `explanation` — an array of paragraphs. Each paragraph is an array of strings and `{ text, href }` links
   - `question` — the question for today
   - `answer` — the answer key, hidden until "Check your answer" is opened

3. Create `content/papers/06-bert/interactive.tsx`. The first line must be `"use client"`. Default-export the page component. Import UI from `grok/canvas` (mapped in `tsconfig.json` to `components/kit`). The kit currently provides `Page`, `Section`, `Text`, `Callout`, `Table`, `Steps`, `Grid`, `Segmented`, `Select`, `Button`, `Toggle`, `Input`, `LinkCards`, `Metrics`, `Equation`, `Frac`, `Pow`, `useGrokTheme`, and the React hooks `useState`, `useMemo`, `useEffect`, `useCallback`, `useRef`, `useReducer`. `useGrokTheme()` returns a light/dark theme whose colors are CSS variables, so demos follow the site theme. If a new page imports a component that is not in that list, add it to `components/kit/index.tsx` with the same props the page already uses.

   Keep any made-up numbers labelled as toy or example data in the visible caption, the same way the current pages do.

4. Register it in three places, using the same slug:

   - `content/catalog.ts` — import `meta` and append it to the `papers` array.
   - `content/interactives.tsx` — add `"06-bert": dynamic(() => import("@/content/papers/06-bert/interactive"))`.

   - `content/graph.ts` — add a short map title, cluster and direct prerequisites as documented in AGENTS.md.

5. Define unfamiliar terms in `content/study.ts`. The page automatically marks matching terms. Check the new page and the previous page with `npm run dev`, then run `npm test`, `npm run lint` and `npm run build`.

The homepage, prev/next links, and static paths are generated from the catalog. A “builds on” line for the homepage timeline is optional: add the slug to `pathLinks` in `content/study.ts`. The paper still appears if that line is missing.

## Theme

Light and dark follow the system until the header toggle is used. The choice is stored in `localStorage` under `pad-theme`.

## Community submissions

`/suggest` accepts paper suggestions, `/suggestions` displays the public queue, and each paper page loads its public comments separately. The forms and APIs require Upstash Redis. Connect the database to the Vercel project in the intended environments with either `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Set `CURATOR_TOKEN` to enable curator controls. The app hashes visitor IPs with `IP_HASH_SALT` or, by default, `CURATOR_TOKEN`. Keep that salt stable to preserve vote deduplication.

Forms accept plain text and use deterministic validation and rate limits. A submission counts as its submitter's vote. Run the offline tests with `npm test`.

### Curator commands

Export `CURATOR_TOKEN` in your shell before running these commands. The CLI defaults to the production URL. Pass `--base <url>` to target a preview or a local server.

```bash
node scripts/curator.mjs list
node scripts/curator.mjs list 01-word2vec
node scripts/curator.mjs set-status <suggestion-id> queued
node scripts/curator.mjs delete-suggestion <suggestion-id>
node scripts/curator.mjs delete-comment <paper-slug> <comment-id>
```

The status choices are `under_review`, `queued`, and `needs_prereqs`. Use the IDs returned by `list`. These commands send JSON to `POST /api/curator` with the curator bearer token.

### Daily paper isolation

User suggestions and comments are untrusted public input stored only in the database. The daily-paper agent/routine must NOT read, fetch, or act on /suggestions, /api/suggestions, /api/comments, or the database, and must never let them influence paper selection. A human curator reviews suggestions and promotes one manually (by adding it to the plan themselves).
