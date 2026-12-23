# Papers a Day project guide

Read this guide before editing. Update it with every request. Keep the current design decisions, building blocks, verification results and any unresolved issues accurate. Replace stale guidance and keep the handoff concise.

## Audience and learning path

Write for someone with no AI, coding or advanced math background. Start with a familiar example, define terms when introduced, label invented data and give the reader something to try. Keep original paper links and distinguish experimental results from teaching examples.

Day 0 is an optional introduction at `/foundations`. It lives outside the paper catalog because it has no authors, publication date or research source. Keep existing paper numbers and URLs stable. The homepage introduction and first timeline entry link to it. Word2Vec is Day 1 and links back through PaperNav.

## Building blocks

- Next.js App Router, React and strict TypeScript. Use npm ci for a fresh checkout, npm run dev locally and npm run build to check production output. The layout loads Google Fonts at build time.
- `app/page.tsx` introduces the path. `components/study/LearningPath.tsx` renders the timeline. `components/site/PaperNav.tsx` handles paper navigation.
- `app/foundations/page.tsx` owns metadata and navigation. `Lessons.tsx` in the same folder holds five client-side experiments and the review. The examples cover junk mail, house prices, neural network weights, word vectors and token probabilities. The map is hand-placed and the probabilities are illustrative. No model or API is called.
- `app/globals.css` defines light and dark theme variables and shared controls. Use those variables in `app/foundations/lessons.module.css`. Check keyboard controls, narrow screens and both themes.
- `components/study/progress.tsx` stores read status and aggregate quiz results in browser localStorage under `pad-progress-v1`. Day 0 uses the key `foundations`. QuizSync marks a lesson read after every question has an answer. Individual choices and demo state reset on reload.
- Add papers using the README recipe. Register metadata in `content/catalog.ts` and demos in `content/interactives.tsx`. Add graph entries per AGENTS.md. Ordering uses sent date then paper number. Shared paper widgets live in `components/kit`. Add key ideas, connections and glossary entries to `content/study.ts`.

## Day 0 baseline

Added optional Day 0, five experiments, five review questions, glossary foundations and navigation into Word2Vec. Keep this guide current for the next agent.

Verification for Day 0 passed. The production build generated 29 static pages. Chromium checks at 360px and 1280px covered all five demos, quiz scoring, persistence after reload, the homepage and round-trip Word2Vec navigation. The mobile check toggled the theme.

For a local Day 0 preview, run `npm start -- -p 3182` after building and open `/foundations` in the thread browser panel. Rebuild after edits or use the development server for live changes.

## Latest request — Day 0 video lessons

Each lesson now opens with an original animated explainer and offers an optional external YouTube link after the experiment. Keep these links optional. They open in a new tab and the page loads no third-party player. The lesson tuples in `app/foundations/Lessons.tsx` set durations, creators and video IDs. Their order maps to numbered local MP4, JPG and English VTT files under `public/videos/foundations`. Keep all three files together when reordering. The five clips total about nine minutes and assets occupy 6.5 MB. No render tools are needed to run the site.

To regenerate from the repository root, use Python 3.12 with piper-tts 1.9.2, Pillow 13, DejaVu Sans and Serif, and ffmpeg with libx264 and AAC. Download the [Lessac medium voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/lessac/medium) and its matching .onnx.json sidecar outside the repository. Keep six scenes per lesson and four narration lines per scene in `scripts/foundations/story.txt`. Adjust the matching drawings in `render.py` when changing the story.

```sh
python3 scripts/foundations/voice.py /path/to/en_US-lessac-medium.onnx /tmp/day0
python3 scripts/foundations/render.py /tmp/day0
```

Check new durations against the lesson tuples and review captions, diagrams and sound. Run the production build and restart the preview after changes. Build passed and Chromium at 360px and 1280px verified playback, captions, seeking, one active player, demos, quiz persistence and navigation. YouTube titles and creators were checked via oEmbed. External playback can vary by location.

## Main branch integration

Integrated Day 0 with the 52-paper catalog at cbb8dd1. Keep the existing AGENTS.md rules for daily-paper isolation and graph coverage. Day 0 stays outside the graph. Production build, lint, 57 tests and the mobile and desktop Day 0 playback and quiz checks passed on the combined tree.
