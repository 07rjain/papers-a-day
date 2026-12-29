export type Probe = { prompt: string; options: string[]; answer: number; explain: string; follow?: Probe };
export type Skill = { id: string; name: string; intro: string; diagnostic: Probe; probes: Probe[]; challenge: Probe; edge: Probe; teach: { prompt: string; points: { text: string; needed: boolean }[] } };

const p = (prompt: string, options: string[], answer: number, explain: string, follow?: Probe): Probe => ({ prompt, options, answer, explain, follow });

export const skills: Skill[] = [
  {
    id: "goal",
    name: "One-step generation",
    intro: "DMD copies a pretrained diffusion model into a one-step generator. The goal is for the generator’s collection of images to look like the teacher’s collection.",
    diagnostic: p("What does DMD mainly ask the one-step generator to match?", ["The teacher’s distribution of images", "Every intermediate denoising step", "A human rating for each image"], 0, "DMD matches the teacher at the level of the whole distribution."),
    probes: [
      p("Why is an ordinary diffusion model slow at generation time?", ["It runs the denoiser many times for one image", "It searches a database of photos", "It retrains itself for every prompt"], 0, "Each image needs tens to hundreds of denoiser evaluations.",
        p("If each denoising step is one network run, what happens when an image needs 50 steps?", ["The network runs about 50 times", "The network runs once", "No network is used"], 0, "Each step costs another network evaluation.")),
      p("Where does the one-step generator get its starting weights?", ["From the pretrained diffusion model", "From random numbers", "From a separate image classifier"], 0, "The generator is initialized as a copy of the base diffusion model.",
        p("Which model already knows how to turn noise into images before DMD training?", ["The pretrained diffusion model", "A freshly initialized random network", "The FID metric"], 0, "Reusing the pretrained model gives the generator a useful starting point.")),
      p("A friend says DMD needs the student to reproduce the teacher’s exact noise-to-image mapping. What is off?", ["DMD wants samples from the same distribution and does not require the exact mapping", "DMD requires the student to copy every step of the route", "DMD has no teacher"], 0, "The paper says it wants samples from the same distribution without necessarily reproducing the exact mapping.",
        p("Can two bakers sell the same mix of breads even if each loaf differs slightly?", ["Yes, the collections can match", "No, every loaf must be identical", "Only if they share one oven"], 0, "Matching a distribution concerns the collection as a whole.")),
      p("Which networks run when someone generates an image with a trained DMD model?", ["Only the one-step generator", "The generator and both denoisers", "The frozen teacher"], 0, "The two denoisers only provide training feedback.",
        p("If both denoisers also ran at generation time, would one pass still be one network evaluation?", ["No, extra networks would add evaluations", "Yes, extra networks are free", "Only for small images"], 0, "The speed comes from running the generator alone.")),
    ],
    challenge: p("Are you sure a single pass is enough? Why not just stop the original diffusion model after one step?", ["The original model was trained for gradual denoising, so DMD retrains the copy for one-step output", "Stopping early already gives the same quality", "The original model cannot accept noise"], 0, "DMD changes the weights so that one pass produces a finished image."),
    edge: p("A new diffusion model only supports random, non-deterministic sampling. Which DMD ingredient is hardest to build for it?", ["Saved pairs that tie one noise input to one teacher image", "The FID evaluation", "The generator’s architecture"], 0, "The paper describes DMD as applicable to diffusion models with deterministic sampling, which the paired dataset relies on."),
    teach: { prompt: "Pick every point a clear explanation of DMD’s goal should include.", points: [
      { text: "Diffusion models are slow because they take many steps.", needed: true },
      { text: "DMD retrains a copy to generate in one pass.", needed: true },
      { text: "The student must copy every intermediate step.", needed: false },
      { text: "The student’s images should match the teacher’s overall distribution.", needed: true },
    ] },
  },
  {
    id: "scores",
    name: "Real and fake scores",
    intro: "A score is a direction toward more typical images of some distribution. DMD uses one score for real images and one for the generator’s current images.",
    diagnostic: p("Which way does the distribution matching update move a generated image?", ["Toward the real score and away from the fake score", "Toward both scores equally", "Away from the real score"], 0, "The update is the real score minus the fake score."),
    probes: [
      p("What happens if images are pushed only along the real score?", ["They collapse onto the nearest cluster of real images", "They spread evenly over every cluster", "They stay where they started"], 0, "Figure 3a shows samples collapsing to the closest mode.",
        p("If every walker heads to the nearest hilltop and nothing keeps them apart, where do they end up?", ["Crowded on that hilltop", "Spread across all hills", "Back at the start"], 0, "Attraction alone crowds samples together.")),
      p("What does subtracting the fake score contribute?", ["It spreads generated images apart", "It pulls all images to one point", "It freezes the generator"], 0, "The negative fake score pushes samples away from where the generator already crowds them.",
        p("The fake score points toward the generator’s crowded region. What does moving opposite to it do?", ["Moves away from that crowd", "Moves deeper into that crowd", "Nothing"], 0, "Reversing the fake score spreads samples out.")),
      p("Why must the fake denoiser keep training?", ["The generator’s outputs keep changing", "Real images keep changing", "The frozen teacher needs new weights"], 0, "The fake score has to track the generator’s current distribution.",
        p("After the generator improves, does an old description of its outputs still fit?", ["No, the outputs have changed", "Yes, outputs never change", "Only on weekends"], 0, "An outdated fake score would describe the wrong distribution.")),
      p("Suppose the generated and real distributions become identical. What should the matching update be?", ["Close to zero", "As large as possible", "Pointing in a random direction"], 0, "Identical distributions have identical scores, so their difference vanishes.",
        p("If two arrows are identical and you subtract one from the other, what remains?", ["Nothing", "Twice the arrow", "A sideways arrow"], 0, "Equal scores cancel.")),
    ],
    challenge: p("Someone objects that DMD never computes the KL divergence itself. How can it still minimize it?", ["Training only needs the gradient, which is the difference of the two scores", "It computes exact image probabilities instead", "It replaces KL with pixel distance"], 0, "The densities are intractable, but their score difference gives the gradient."),
    edge: p("With classifier-free guidance, which score is replaced by the guided teacher’s prediction?", ["Only the real score", "Only the fake score", "Both scores"], 0, "The real score comes from the guided model, and the fake score formulation is unchanged."),
    teach: { prompt: "Pick every point a clear explanation of the two scores should include.", points: [
      { text: "The real score comes from a frozen copy of the teacher.", needed: true },
      { text: "The fake score comes from a denoiser trained on the generator’s outputs.", needed: true },
      { text: "The generator moves toward the real score and away from the fake score.", needed: true },
      { text: "The fake denoiser is kept frozen.", needed: false },
    ] },
  },
  {
    id: "noise",
    name: "Noise and overlap",
    intro: "DMD adds noise to each generated image before asking either denoiser for a score. Noise blurs both distributions so they overlap.",
    diagnostic: p("Why does DMD add noise to a generated image before scoring it?", ["So the real and fake distributions overlap and both scores are defined", "To make the final image grainy", "To hide the image from the generator"], 0, "Diffusion blurs both distributions into overlap."),
    probes: [
      p("If real and generated images occupy completely separate regions, what goes wrong without noise?", ["A generated image has no useful real score", "Both scores become identical", "The generator runs twice"], 0, "Without overlap, a fake sample sits where the real density is essentially zero.",
        p("Can you measure the slope of a hill from a place where that hill has no height at all?", ["No, there is no slope to follow", "Yes, the slope is steepest there", "Only at night"], 0, "Where a density vanishes, its score is not useful.")),
      p("What kind of input is a diffusion denoiser built to handle?", ["A noisy image at a known noise level", "A text caption alone", "A FID number"], 0, "Diffusion models estimate scores of noised distributions.",
        p("During its original training, what did the diffusion model learn to clean up?", ["Images with added noise", "Perfectly clean images only", "Spreadsheets"], 0, "Denoisers learn from noisy inputs.")),
      p("Which noise levels does DMD sample for the matching loss by default?", ["Between 2% and 98% of the schedule", "Only the cleanest level", "Only pure noise"], 0, "The paper samples t between 0.02T and 0.98T.",
        p("Does DMD use one fixed noise level or a range?", ["A range of levels", "One fixed level", "No noise"], 0, "A range covers both coarse and fine structure.")),
      p("What is the purpose of DMD’s weighting factor on the matching gradient?", ["To keep gradient sizes similar across noise levels", "To double the image resolution", "To remove the fake score"], 0, "The weight normalizes gradient magnitude across noise levels.",
        p("If some noise levels produced huge gradients and others tiny ones, what would training be like?", ["Unstable and uneven", "Perfectly balanced", "Faster at generation time"], 0, "Normalizing the scale steadies training.")),
    ],
    challenge: p("If noise helps, why not always use the maximum noise?", ["Too much noise erases fine detail, so a range of levels is needed", "Maximum noise is always best", "Noise is only used at generation time"], 0, "Different noise levels describe structure at different scales."),
    edge: p("Why can the real score be unreliable when only a little noise is added?", ["The real density near a generated image can still be near zero", "The fake denoiser is frozen", "LPIPS cannot run at low noise"], 0, "Small noise may leave the distributions separated."),
    teach: { prompt: "Pick every point a clear explanation of the noise step should include.", points: [
      { text: "Without noise, real and generated distributions may not overlap.", needed: true },
      { text: "Adding noise blurs them so both scores are defined.", needed: true },
      { text: "The added noise appears in the final generated image.", needed: false },
      { text: "Diffusion denoisers estimate scores of noisy distributions.", needed: true },
    ] },
  },
  {
    id: "regression",
    name: "Regression anchors",
    intro: "Before training, the teacher saves pairs of noise and the image it makes from that noise. The regression loss compares the generator’s image for the same noise with the saved one.",
    diagnostic: p("What does the regression loss compare?", ["The generator’s image and the teacher’s image from the same noise", "Two random real images", "The two scores"], 0, "It measures the distance between outputs that share an input noise."),
    probes: [
      p("What tends to happen when the regression loss is removed?", ["Training becomes unstable and variety drops", "Image quality improves", "Generation becomes slower"], 0, "The ablation without regression shows instability and mode collapse.",
        p("If a generator keeps drawing the same grey car, what has it lost?", ["Variety", "Speed", "Its prompt"], 0, "Mode collapse means lost variety.")),
      p("How are the paired examples created?", ["By running the teacher with a deterministic sampler before training", "By labeling photos by hand", "By the fake denoiser during generation"], 0, "A deterministic ODE solver maps each noise input to one teacher output.",
        p("Why should the sampler be deterministic for these pairs?", ["So one noise input always gives one image", "So the images are random each time", "So no noise is needed"], 0, "A fixed mapping makes each pair a stable target.")),
      p("What happens when only the regression loss is used?", ["Images lack realism and structure", "Images match the teacher perfectly", "The generator needs more steps"], 0, "Without distribution matching, images lose realism and structural integrity.",
        p("Is copying a limited set of examples enough to make every new image look real?", ["No, realism needs the matching signal", "Yes, always", "Only for text"], 0, "Regression anchors structure, and matching supplies realism.")),
      p("Which distance does the main regression loss use?", ["LPIPS, a perceptual image distance", "FID", "CLIP score"], 0, "LPIPS compares how similar two images look.",
        p("Which of these compares one pair of images?", ["LPIPS", "FID", "Frames per second"], 0, "FID compares whole collections, while LPIPS compares a pair.")),
    ],
    challenge: p("If DMD matches distributions, isn’t a paired loss a contradiction?", ["It is a light regularizer that keeps modes from being dropped", "Yes, it replaces distribution matching", "It is only used at generation time"], 0, "The regression loss stabilizes matching and preserves variety."),
    edge: p("The authors swapped LPIPS for a plain L2 distance on CIFAR-10. What did they find?", ["FID 2.78 with L2 versus 2.66 with LPIPS, so the method is fairly robust", "Training failed completely", "L2 reached FID 0.5"], 0, "Appendix I reports 2.78 for L2 and 2.66 for LPIPS."),
    teach: { prompt: "Pick every point a clear explanation of the regression loss should include.", points: [
      { text: "Pairs of noise and teacher images are saved in advance.", needed: true },
      { text: "The generator is compared with the teacher on the same noise.", needed: true },
      { text: "This helps preserve variety and broad structure.", needed: true },
      { text: "The regression loss alone gives the best realism.", needed: false },
    ] },
  },
  {
    id: "evidence",
    name: "Results and limits",
    intro: "FID measures how far generated images are from real ones, and lower is better. Compare FID only within the same evaluation setup.",
    diagnostic: p("On ImageNet 64×64, how close was one-step DMD to its teacher?", ["FID 2.62 versus the teacher’s 2.32", "FID 15.39 versus 2.32", "FID 0.5 versus 2.32"], 0, "Table 1 reports 2.62 for DMD and 2.32 for the 512-pass teacher."),
    probes: [
      p("How fast was DMD compared with Stable Diffusion 1.5 in Table 3?", ["0.09 s versus 2.59 s", "2.59 s versus 0.09 s", "Both took 0.26 s"], 0, "Table 3 reports 0.09 s for DMD and 2.59 s for SD 1.5.",
        p("Which model runs fewer network evaluations per image?", ["One-step DMD", "50-step Stable Diffusion", "They run the same number"], 0, "One evaluation is much faster than dozens.")),
      p("Did DMD beat Stable Diffusion 1.5 on COCO-30k FID in Table 3?", ["No, DMD scored 11.49 and the teacher 8.78", "Yes, DMD scored lower", "They tied"], 0, "DMD came within about 2.7 FID of the teacher.",
        p("Is a lower or higher FID better?", ["Lower", "Higher", "Neither"], 0, "Lower FID means closer to the real images.")),
      p("What limitation does the paper name about training?", ["Fine-tuning both the generator and the fake denoiser uses a lot of memory", "The generator cannot run on a GPU", "No teacher is available"], 0, "The authors mention high training memory and suggest LoRA as a possible remedy.",
        p("How many full networks are being updated during DMD training?", ["Two, the generator and the fake denoiser", "None", "Only the frozen teacher"], 0, "Updating two networks raises memory use.")),
      p("Why shouldn’t you compare Table 3’s 11.49 directly with Table 4’s 14.93 as a quality ranking?", ["They use different guidance scales and training setups", "FID is random", "Table 4 uses ImageNet"], 0, "Table 3 uses guidance 3 and Table 4 uses guidance 8.",
        p("Should two FID numbers be compared when the evaluation settings differ?", ["Only with care, since settings change FID", "Yes, always", "FID never changes"], 0, "Settings such as guidance scale shift FID.")),
    ],
    challenge: p("The paper says both 100× and 30×. How can both be true?", ["100× counts fewer network evaluations, and about 30× is measured latency", "They are the same measurement", "100× is the training speed"], 0, "The introduction cites 100× fewer evaluations, and Section 4.3 reports about 30× faster generation."),
    edge: p("GigaGAN reports FID 9.09 in Table 3. What does that imply for DMD’s claim?", ["DMD led the diffusion acceleration methods listed, while GigaGAN had a lower FID", "DMD had the lowest FID in the whole table", "GigaGAN is a diffusion model"], 0, "DMD outperformed the other diffusion acceleration methods in Table 3. GigaGAN, a GAN, scored 9.09."),
    teach: { prompt: "Pick every point a fair summary of the results should include.", points: [
      { text: "DMD is much faster than its teacher.", needed: true },
      { text: "Its quality is close to the teacher’s but still slightly behind.", needed: true },
      { text: "DMD beats every model in every table.", needed: false },
      { text: "Training is memory-hungry.", needed: true },
    ] },
  },
];

export const levelNames = ["unaware", "heard of it", "can follow along", "can do with help", "independent", "can teach it"];

export type SkillState = { level: number; credit: number; misses: number; next: number };
export type Mode = "diagnostic" | "map" | "learn" | "follow" | "challenge" | "review" | "explain" | "edge" | "teach" | "final" | "done";
export type TutorState = {
  mode: Mode;
  skills: SkillState[];
  focus: number;
  active: number;
  target: number;
  probe: number;
  failures: number;
  told: boolean;
  asked: number;
  step: number;
  finalMisses: number[];
  note: string;
};

export function initialState(target = 4): TutorState {
  return { mode: "diagnostic", skills: skills.map(() => ({ level: 0, credit: 0, misses: 0, next: 0 })), focus: 0, active: 0, target, probe: 0, failures: 0, told: false, asked: 0, step: 0, finalMisses: [], note: "" };
}

export const diagnosticSkills = [0, 1, 3, 4];

export function currentProbe(s: TutorState): Probe | null {
  const skill = skills[s.active];
  const base = skill.probes[s.probe % skill.probes.length];
  switch (s.mode) {
    case "diagnostic": return skills[diagnosticSkills[s.step]].diagnostic;
    case "learn": case "review": return base;
    case "follow": return base.follow ?? base;
    case "challenge": return skill.challenge;
    case "edge": return skill.edge;
    case "final": return s.step < skills.length ? skills[s.step].probes[(skills[s.step].probes.length - 1 + s.skills[s.step].next) % skills[s.step].probes.length] : integrative;
    default: return null;
  }
}

export const integrative = p("A team trains DMD but forgets to add noise before scoring and also drops the regression loss. Which pair of problems should they expect?",
  ["Unreliable scores and lost variety", "Slower generation and larger images", "Better realism and more variety"], 0,
  "Without noise the distributions may not overlap, and without regression the generator tends toward mode collapse.");

function update(s: TutorState, i: number, change: Partial<SkillState>): SkillState[] {
  return s.skills.map((k, j) => (j === i ? { ...k, ...change } : k));
}

function weakest(list: SkillState[], target: number) {
  let best = -1;
  list.forEach((k, i) => { if (k.level < target && (best < 0 || k.level < list[best].level)) best = i; });
  return best;
}

function ask(s: TutorState, i: number, mode: Mode = "learn"): TutorState {
  const probe = s.skills[i].next;
  return { ...s, mode, active: i, probe, skills: update(s, i, { next: probe + 1 }) };
}

/** Choose the next question after a completed exchange. */
function advance(s: TutorState): TutorState {
  const asked = s.asked + 1;
  const next = { ...s, asked, failures: 0 };
  if (next.skills[next.focus].level >= next.target) {
    const other = weakest(next.skills, next.target);
    if (other < 0) return { ...next, mode: "final", step: 0, finalMisses: [], note: "Every skill has reached the target. Now a final mixed assessment." };
    return ask({ ...next, focus: other, told: false, note: `Moving on to ${skills[other].name}. ${skills[other].intro}` }, other);
  }
  if (asked % 4 === 0) {
    const reviewable = next.skills.map((k, i) => i).filter((i) => i !== next.focus && next.skills[i].level >= 2);
    if (reviewable.length) return ask({ ...next, told: false, note: "A quick return to an earlier idea." }, reviewable[asked % reviewable.length], "review");
  }
  if (next.skills[next.focus].level === 4 && next.target === 5) return { ...next, mode: "edge", active: next.focus };
  return ask(next, next.focus);
}

function credit(s: TutorState, i: number): SkillState[] {
  const k = s.skills[i];
  if (s.told) return s.skills;
  const total = k.credit + 1;
  if (total >= 2 && k.level < 4) return update(s, i, { level: k.level + 1, credit: 0 });
  return update(s, i, { credit: total });
}

export function choose(s: TutorState, option: number): TutorState {
  const probe = currentProbe(s);
  if (!probe) return s;
  const right = option === probe.answer;
  const i = s.active;
  switch (s.mode) {
    case "diagnostic": {
      const d = diagnosticSkills[s.step];
      const list = update(s, d, { level: right ? 2 : 1, credit: right ? 1 : 0 });
      if (s.step + 1 < diagnosticSkills.length) return { ...s, skills: list, step: s.step + 1 };
      const placed = list.map((k) => ({ ...k, level: Math.max(1, k.level) }));
      return { ...s, skills: placed, mode: "map", focus: weakest(placed, s.target), note: "Here is your starting map." };
    }
    case "learn":
    case "review":
      if (!right) {
        const k = s.skills[i];
        const level = s.mode === "review" ? Math.max(1, k.level - 1) : k.level;
        return { ...s, skills: update(s, i, { level, credit: 0, misses: k.misses + 1 }), mode: "follow", failures: 1, focus: s.mode === "review" ? i : s.focus,
          note: s.mode === "review" ? `Not quite. Let’s revisit ${skills[i].name}.` : "Not quite. Try this narrower question." };
      }
      if (s.mode === "learn" && !s.told && s.asked % 3 === 2) return { ...s, skills: credit(s, i), mode: "challenge", note: "Are you sure?" };
      return advance({ ...s, skills: credit(s, i), told: false, note: s.told ? "Correct. One more from a new angle will count toward the next level." : "Correct." });
    case "follow":
      if (right) return advance({ ...s, told: false, note: "That step holds. Now the original idea from another angle." });
      if (s.failures >= 2) return { ...s, mode: "explain", note: skills[i].probes[s.probe % skills[i].probes.length].explain };
      return { ...ask(s, i), failures: s.failures + 1, mode: "follow", note: "Still not quite. Look at it this way." };
    case "challenge":
      if (right) return advance({ ...s, skills: credit(s, i), note: "You held your ground." });
      return { ...s, mode: "explain", skills: update(s, i, { credit: 0, misses: s.skills[i].misses + 1 }), note: probe.explain };
    case "edge":
      if (right) return { ...s, mode: "teach", note: "Good handling of that edge case. Now show you could teach it." };
      return { ...s, mode: "explain", skills: update(s, i, { misses: s.skills[i].misses + 1 }), note: probe.explain };
    case "final": {
      const misses = right ? s.finalMisses : [...s.finalMisses, ...(s.step < skills.length ? [s.step] : [2, 3])];
      if (s.step < skills.length) return { ...s, step: s.step + 1, finalMisses: misses, note: "" };
      if (!misses.length) return { ...s, mode: "done", finalMisses: [], note: "You passed the final assessment." };
      const list = s.skills.map((k, j) => (misses.includes(j) ? { ...k, level: Math.max(1, k.level - 1), credit: 0, misses: k.misses + 1 } : k));
      const focus = weakest(list, s.target);
      return ask({ ...s, skills: list, focus, finalMisses: misses, told: false, note: "Some final answers missed. Back to practice on those skills." }, focus);
    }
    default: return s;
  }
}

export function start(s: TutorState, focus: number): TutorState {
  if (s.skills[focus].level >= s.target) {
    const other = weakest(s.skills, s.target);
    if (other < 0) return { ...s, mode: "final", step: 0, finalMisses: [], note: "Every skill has reached the target. Now a final mixed assessment." };
    focus = other;
  }
  return ask({ ...s, focus, told: false, note: skills[focus].intro }, focus);
}

export function tellMe(s: TutorState): TutorState {
  const probe = currentProbe(s);
  if (!probe || s.mode === "diagnostic" || s.mode === "final") return s;
  return { ...s, mode: "explain", note: `${probe.options[probe.answer]}. ${probe.explain}` };
}

export function resume(s: TutorState): TutorState {
  return ask({ ...s, told: true, failures: 0, note: "Now try the same idea from a different angle." }, s.focus);
}

export function teach(s: TutorState, picked: boolean[]): TutorState {
  const points = skills[s.active].teach.points;
  if (points.every((point, i) => point.needed === Boolean(picked[i]))) return advance({ ...s, skills: update(s, s.active, { level: 5, credit: 0 }), note: "That explanation covers the essentials." });
  return { ...s, mode: "explain", skills: update(s, s.active, { misses: s.skills[s.active].misses + 1 }), note: "That explanation is missing a key point or includes a wrong one. " + skills[s.active].intro };
}

export function setTarget(s: TutorState, target: number): TutorState {
  const t = Math.min(5, Math.max(3, target));
  const next = { ...s, target: t };
  if (s.mode === "diagnostic" || s.mode === "map") return next;
  const focus = weakest(s.skills, t);
  if (focus < 0) return { ...next, mode: "final", step: 0, finalMisses: [], note: "Every skill meets the new target. Final assessment next." };
  return start({ ...next, mode: "map" }, s.skills[s.focus].level < t ? s.focus : focus);
}

export function save(s: TutorState): string {
  return JSON.stringify({ topic: "DMD", target: s.target, skills: s.skills.map((k) => [k.level, k.credit, k.misses, k.next]) });
}

export function load(text: string): TutorState | null {
  try {
    const data = JSON.parse(text);
    if (data.topic !== "DMD" || !Array.isArray(data.skills) || data.skills.length !== skills.length) return null;
    const list: SkillState[] = data.skills.map((row: unknown) => {
      if (!Array.isArray(row) || row.length !== 4 || !row.every((n) => Number.isInteger(n) && n >= 0)) throw new Error("bad");
      return { level: Math.min(5, row[0]), credit: Math.min(1, row[1]), misses: row[2], next: row[3] };
    });
    const base = { ...initialState(Math.min(5, Math.max(3, Number(data.target) || 4))), skills: list };
    const focus = weakest(list, base.target);
    return { ...base, mode: "map", focus: focus < 0 ? 0 : focus, note: "Restored your saved map." };
  } catch {
    return null;
  }
}
