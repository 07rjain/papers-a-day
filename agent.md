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

## Day 0 video lessons

Each lesson now opens with an original animated explainer and offers an optional external YouTube link after the experiment. Keep these links optional. They open in a new tab and the page loads no third-party player. The lesson tuples in `app/foundations/Lessons.tsx` set durations, creators and video IDs. Their order maps to numbered local MP4, JPG and English VTT files under `public/videos/foundations`. Keep all three files together when reordering. The five clips total about nine minutes and assets occupy 6.5 MB. No render tools are needed to run the site.

To regenerate from the repository root, use Python 3.12 with piper-tts 1.9.2, Pillow 13, DejaVu Sans and Serif, and ffmpeg with libx264 and AAC. Download the [Lessac medium voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/lessac/medium) and its matching .onnx.json sidecar outside the repository. Keep six scenes per lesson and four narration lines per scene in `scripts/foundations/story.txt`. Adjust the matching drawings in `render.py` when changing the story.

```sh
python3 scripts/foundations/voice.py /path/to/en_US-lessac-medium.onnx /tmp/day0
python3 scripts/foundations/render.py /tmp/day0
```

Check new durations against the lesson tuples and review captions, diagrams and sound. Run the production build and restart the preview after changes. Build passed and Chromium at 360px and 1280px verified playback, captions, seeking, one active player, demos, quiz persistence and navigation. YouTube titles and creators were checked via oEmbed. External playback can vary by location.

## Beginner reading path

The first 53 papers now have distinct reader questions, present-day examples and transitions. Follow the beginner reading path rules in AGENTS.md for every addition. Keep published titles, URLs, slugs, graph node labels and progress keys stable. The homepage, document title, page heading and reader navigation use `readingTitle` in `content/format.ts` to show the short name, a hyphen and the question. The original paper title is linked below the heading.

The current page reads the next paper’s `leadIn` through `paperNeighbors`. The last page omits this section until another paper appears. Day 0 reads the first entry in `learningOrder`. The prerequisite graph is independent of this narrative ordering.

The glossary in `content/study.ts` powers `content/definitions.ts`. Prefer whole phrases, add aliases or irregular plurals as needed, and exclude context-specific meanings from automatic matching. `components/site/DefinedText.tsx` uses native popovers. Related paragraphs share a first-mention group. Keep links and interactive controls intact. The shared Text widget annotates plain string children only. Coverage checks live in `tests/reading-path.test.ts`.

Last local verification covered the beginner path. All 59 tests, lint and the production build passed. Checked 52 rendered headings, relevance sections and inline definitions, 51 next-day links and the final page boundary. Keyboard popovers passed at 360px and 1280px on days 1, 5, 12, 35 and 52.

## Production releases

Vercel builds the production site from GitHub `07rjain/papers-a-day` on `main`. The public site is [paper-a-day.subdomain.wtf](https://paper-a-day.subdomain.wtf/). The older plural hostname redirects there. For local checks, run `npm run build` and then `npm start -- -p 3182`. Rebuild after edits or use `npm run dev` for live changes.

For an authorized release, fetch `origin/main`, reconcile any incoming papers, run `npm test`, `npm run lint`, `npm run build` and `git diff --check`. Merge the reviewed PR to main and check the Vercel deployment for the merge commit. Verify the public homepage, Day 0, the first paper and the last two papers. Confirm that each transition leads to the correct next page and that the newest paper has no outgoing transition. Use public page HTML for release checks and keep community endpoints and the database out of the daily-paper workflow.

## Day 53 video and study page

SDEdit reuses the shared native player, trajectory canvas, catalog, graph, progress tracker and quiz. The two 3D playgrounds use scripted geometry, while the dataset selector displays published Table 2 values. The prerequisite is Score SDE. Day 52 supplies the narrative lead-in.

The Manim CE scene and Piper narration sources live in `scripts/sdedit`. Use Manim CE and piper-tts with the Lessac medium model listed above, then mux the render with `voice.wav` using ffmpeg. Keep the burned-in captions and VTT based on the same cues. Keep the MP4, poster and VTT together under `public/videos/53-sdedit`.

```sh
python scripts/sdedit/voice.py /path/to/en_US-lessac-medium.onnx /tmp/sdedit
SDEDIT_WORK=/tmp/sdedit manim -qh --fps 24 --media_dir /tmp/sdedit/media scripts/sdedit/render.py SDEdit
render=/tmp/sdedit/media/videos/render/1080p24/SDEdit.mp4
out=public/videos/53-sdedit
ffmpeg -i "$render" -i /tmp/sdedit/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 1 -i "$render" -vf "drawbox=x=95:y=936:w=1730:h=125:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/sdedit/captions.vtt "$out/captions.vtt"
```

Local release verification passed all 59 tests, lint and build. The built homepage has 53 unique paper links. Mobile Chromium verified the Day 52 transition, definitions, both toy scenes, the dataset selector, quiz progress, captions and video playback. FFprobe reports 1920×1080 with AAC narration and a duration of 125.33 seconds.

## Day 54 video and study page

SDXL uses the shared native player and three Three.js playgrounds. The framing and refinement geometry is illustrative. The canvas dimensions come from Appendix I. The graph records Latent Diffusion, CLIP, classifier-free guidance and SDEdit as direct dependencies. The explanation links to ControlNet as related conditional generation work. Day 53 supplies the narrative lead-in.

The Manim CE scene and Piper narration sources live in `scripts/sdxl`. Use the Lessac medium model listed above and keep the three media files together. The VTT and burned-in captions use the same timed Piper cues.

```sh
python scripts/sdxl/voice.py /path/to/en_US-lessac-medium.onnx /tmp/sdxl
SDXL_WORK=/tmp/sdxl manim -qh --fps 24 --media_dir /tmp/sdxl/media scripts/sdxl/render.py SDXL
render=/tmp/sdxl/media/videos/render/1080p24/SDXL.mp4
out=public/videos/54-sdxl
ffmpeg -i "$render" -i /tmp/sdxl/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 1 -i "$render" -vf "drawbox=x=0:y=928:w=1920:h=152:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/sdxl/captions.vtt "$out/captions.vtt"
```

Local tests, lint and production build passed. FFprobe reports 1920×1080 with AAC narration and a duration of 124.58 seconds.

## Day 55 video and study page

SD3 reuses the native player, Three.js trajectory component and shared catalog, graph, progress and quiz. The Euler routes and attention links are teaching examples. The sampling playground draws the logit-normal density from its formula. Keep the training distribution and resolution-dependent schedule shift distinct. The preference percentages against SDXL are approximate readings from Figure 7. The exact T5 ablation percentages are stated in the paper. Day 54 displays the new lead-in.

The narration and Manim Community scene live in `scripts/sd3`. Use Piper 1.9.2 with the Lessac medium voice above. The source cues drive both caption formats.

```sh
python scripts/sd3/voice.py /path/to/en_US-lessac-medium.onnx /tmp/sd3
SD3_WORK=/tmp/sd3 manim -qh --fps 24 --media_dir /tmp/sd3/media scripts/sd3/render.py SD3
render=/tmp/sd3/media/videos/render/1080p24/SD3.mp4
out=public/videos/55-sd3
ffmpeg -i "$render" -i /tmp/sd3/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 3 -i "$render" -vf "drawbox=x=0:y=928:w=1920:h=152:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/sd3/captions.vtt "$out/captions.vtt"
```

Local verification passed 59 tests, lint and build. At 390 px, Chromium verified 55 unique homepage entries, the Day 54 transition, definition popovers, all three playgrounds, quiz progress and captioned playback. FFprobe reports 1920×1080 H.264 with AAC narration and a duration of 125.08 seconds.

## Day 56 video and study page

Latent Consistency Models uses the shared native player, Three.js trajectory component, catalog, graph, progress tracker and quiz. Day 55 supplies the narrative lead-in. The three trajectory playgrounds use toy geometry. The results selector transcribes Tables 1 and 2, which use different LAION-Aesthetics subsets. Figure 1’s 32 A100 GPU-hour demonstration uses Dreamer-V7 and is a separate run from the tables.

The Manim Community scene and Piper narration sources live in `scripts/lcm`. Use Piper 1.9.2 with the Lessac medium voice above. The same narration cues drive the VTT and burned-in captions.

```sh
python3 scripts/lcm/voice.py /path/to/en_US-lessac-medium.onnx /tmp/lcm
LCM_WORK=/tmp/lcm manim -qh --fps 24 --media_dir /tmp/lcm/media scripts/lcm/render.py LCM
render=/tmp/lcm/media/videos/render/1080p24/LCM.mp4
out=public/videos/56-latent-consistency-models
ffmpeg -i "$render" -i /tmp/lcm/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 3 -i "$render" -vf "drawbox=x=0:y=928:w=1920:h=152:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/lcm/captions.vtt "$out/captions.vtt"
```

Local tests, lint and production build passed. FFprobe reports 1920 × 1080 H.264 with AAC narration and a duration of 124.29 seconds.

## Day 57 video and study page

Adversarial Diffusion Distillation uses the shared native player, Three.js trajectory scene, catalog, prerequisite map and progress tracker. Day 56 supplies the narrative lead-in. The three interactive diagrams use toy geometry. The evidence selector shows Table 1d and selected rows of Table 2. Keep the ADD-M benchmark separate from the ADD-XL human preference study in Figures 5 and 6.

The Manim Community scene and Piper narration sources live in `scripts/add`. Use Manim CE 0.22.1 and Piper 1.9.2 with the Lessac medium voice above. The same synthesized phrases drive the burned-in and WebVTT captions. Keep the three public assets together.

```sh
python3 scripts/add/voice.py /path/to/en_US-lessac-medium.onnx /tmp/add
ADD_WORK=/tmp/add manim -qh --fps 24 --media_dir /tmp/add/media scripts/add/render.py ADD
render=/tmp/add/media/videos/render/1080p24/ADD.mp4
out=public/videos/57-adversarial-diffusion-distillation
ffmpeg -i "$render" -i /tmp/add/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 76 -i "$render" -vf "drawbox=x=0:y=928:w=1920:h=152:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/add/captions.vtt "$out/captions.vtt"
```

Local tests, lint and production build passed. The built homepage has 57 unique paper links. The new page and its predecessor were checked for inline definitions and the Day 56 transition. The explainer runs about 129 seconds with 1920 × 1080 video and AAC narration.

## Day 58 video and study page

Distribution Matching Distillation uses the shared native player, catalog, prerequisite map and progress tracker. Day 57 supplies the narrative lead-in. The page follows a Socratic pattern: each of the four Three.js playgrounds in `Space3D.tsx` opens after a prediction question, and `SocraticTutor.tsx` runs a guided session with placement questions, a 0–5 skill map, narrower follow-ups, challenges, spaced review and a final assessment. Tutor logic lives in `tutor.ts` and is covered by `tests/dmd-tutor.test.ts`. Tutor state lasts until reload unless the reader saves it. The particle simulation in `toy.ts` is illustrative. The evidence selector transcribes Tables 1–4, and Tables 3 and 4 use different guidance scales.

The Manim Community scene and Piper narration sources live in `scripts/dmd`. Use Manim CE 0.22.1 and Piper 1.9.2 with the Lessac medium voice above. The same cues drive the burned-in and WebVTT captions.

```sh
python3 scripts/dmd/voice.py /path/to/en_US-lessac-medium.onnx /tmp/dmd
DMD_WORK=/tmp/dmd manim -qh --fps 24 --media_dir /tmp/dmd/media scripts/dmd/render.py DMD
render=/tmp/dmd/media/videos/render/1080p24/DMD.mp4
out=public/videos/58-distribution-matching-distillation
ffmpeg -i "$render" -i /tmp/dmd/voice.wav -c:v copy -c:a aac -b:a 96k -af apad -shortest -movflags +faststart "$out/explainer.mp4"
ffmpeg -ss 40 -i "$render" -vf "drawbox=x=0:y=928:w=1920:h=152:color=black:t=fill" -frames:v 1 -q:v 3 "$out/poster.jpg"
cp /tmp/dmd/captions.vtt "$out/captions.vtt"
```

Local tests, lint and production build passed. The built homepage has 58 unique paper links. FFprobe reports 1920 × 1080 H.264 with AAC narration and a duration of 143.38 seconds.
