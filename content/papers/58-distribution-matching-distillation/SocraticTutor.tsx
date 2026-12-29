"use client";

import { useState } from "react";
import { Button, Callout, Section, Select, Text, useGrokTheme } from "grok/canvas";
import {
  choose, currentProbe, diagnosticSkills, initialState, levelNames, load, resume, save, setTarget, skills, start, teach, tellMe,
  type Probe, type TutorState,
} from "./tutor";

function order(probe: Probe) {
  const shift = probe.prompt.length % probe.options.length;
  return probe.options.map((_, i) => (i + shift) % probe.options.length);
}

function bar(level: number) {
  return "█".repeat(level * 2) + "░".repeat(10 - level * 2);
}

function SkillMap({ state }: { state: TutorState }) {
  const theme = useGrokTheme();
  const overall = Math.round((100 * state.skills.reduce((sum, k) => sum + Math.min(k.level, state.target), 0)) / (skills.length * state.target));
  return (
    <div aria-label="Skill map" style={{ border: `1px solid ${theme.border.default}`, borderRadius: 8, padding: 12, margin: "12px 0" }}>
      <p style={{ margin: "0 0 8px" }}><strong>Skill map · DMD</strong> · {overall}% of the {state.target}/5 target</p>
      {skills.map((skill, i) => {
        const k = state.skills[i];
        return (
          <div key={skill.id} style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", alignItems: "baseline", padding: "2px 0" }}>
            <span style={{ minWidth: 170 }}>{skill.name}</span>
            <span aria-hidden="true" style={{ fontFamily: theme.font.mono, color: theme.text.accent }}>{bar(k.level)}</span>
            <span>{k.level}/5 · {levelNames[k.level]}{i === state.focus && state.mode !== "done" ? " · current focus" : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SocraticTutor() {
  const theme = useGrokTheme();
  const [state, setState] = useState<TutorState | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [picked, setPicked] = useState<boolean[]>([]);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState("");
  const [paste, setPaste] = useState("");
  const [error, setError] = useState("");

  const go = (next: TutorState) => {
    if (next.mode === "teach" && state?.mode !== "teach") { setPicked([]); setDraft(""); }
    setState(next);
  };
  const row = { display: "flex", flexWrap: "wrap" as const, gap: 8, margin: "10px 0" };
  const field = { width: "100%", boxSizing: "border-box" as const, background: theme.bg.elevated, color: theme.text.primary, border: `1px solid ${theme.border.default}`, borderRadius: 8, padding: 8, font: "inherit" };

  const restore = (
    <div style={{ marginTop: 12 }}>
      <label>Resume from a saved state
        <textarea rows={2} value={paste} onChange={(e) => setPaste(e.target.value)} style={field} />
      </label>
      <Button label="Resume" onClick={() => {
        const restored = load(paste);
        setError(restored ? "" : "That saved state could not be read.");
        if (restored) setState(restored);
      }} />
      {error && <p role="alert">{error}</p>}
    </div>
  );

  if (!state) {
    return (
      <Section heading="Socratic tutor" caption="An optional guided session that teaches by asking one question at a time.">
        <Text>The tutor splits DMD into five skills and starts with four short questions to see what you already know. A wrong answer leads to a narrower question. Levels rise only after repeated correct answers, and earlier skills come back for review.</Text>
        <div style={row}>
          <Button variant="primary" label="Start the tutor" onClick={() => setState(initialState(4))} />
          <Button label="Aim for full mastery (5/5)" onClick={() => setState(initialState(5))} />
        </div>
        {restore}
      </Section>
    );
  }

  const probe = currentProbe(state);
  const skill = skills[state.active];
  const label = state.mode === "diagnostic" ? `Placement question ${state.step + 1} of ${diagnosticSkills.length}`
    : state.mode === "final" ? `Final assessment ${state.step + 1} of ${skills.length + 1}`
    : state.mode === "review" ? `Review · ${skill.name}` : skill.name;
  const weakest = [...state.skills.map((k, i) => ({ k, i }))].sort((a, b) => b.k.misses - a.k.misses || a.k.level - b.k.level).slice(0, 2);

  return (
    <Section heading="Socratic tutor" caption="One question at a time. Levels are earned through repeated correct answers.">
      {(showMap || state.mode === "map" || state.mode === "done") && <SkillMap state={state} />}
      <div aria-live="polite">
        {state.note && <Callout lead={state.mode === "explain" ? "Explanation." : undefined}>{state.note}</Callout>}
      </div>

      {state.mode === "map" && <>
        <Select label="Where to start" value={String(state.focus)} options={skills.map((s, i) => ({ value: String(i), label: s.name }))}
          onChange={(v) => setState({ ...state, focus: Number(v) })} />
        <div style={row}><Button variant="primary" label="Begin practice" onClick={() => go(start(state, state.focus))} /></div>
      </>}

      {probe && <div>
        <p style={{ color: theme.text.secondary, margin: "12px 0 4px" }}>{label}</p>
        <p><strong>{probe.prompt}</strong></p>
        <div style={{ display: "grid", gap: 8 }}>
          {order(probe).map((i) => <Button key={`${probe.prompt}-${i}`} label={probe.options[i]} onClick={() => go(choose(state, i))} />)}
        </div>
      </div>}

      {state.mode === "explain" && <div style={row}><Button variant="primary" label="Try it again from another angle" onClick={() => go(resume(state))} /></div>}

      {state.mode === "teach" && <div>
        <label>Write a two-sentence explanation for a friend
          <textarea rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} style={field} />
        </label>
        <p>{skill.teach.prompt}</p>
        {skill.teach.points.map((point, i) => (
          <p key={point.text} style={{ margin: "6px 0" }}><label>
            <input type="checkbox" checked={Boolean(picked[i])} onChange={(e) => setPicked(skill.teach.points.map((_, j) => (j === i ? e.target.checked : Boolean(picked[j]))))} /> {point.text}
          </label></p>
        ))}
        <Button variant="primary" label="Check my explanation" disabled={draft.trim().length < 20} onClick={() => go(teach(state, picked))} />
      </div>}

      {state.mode === "done" && <>
        <Text>{`Areas that took the most effort: ${weakest.map(({ k, i }) => `${skills[i].name} (${k.misses} missed)`).join(" and ")}.`}</Text>
        <div style={row}><Button label="Start over" onClick={() => { setState(null); setSaved(""); }} /></div>
      </>}

      {state.mode !== "diagnostic" && <div style={row}>
        <Button label={showMap ? "Hide progress" : "Show progress"} onClick={() => setShowMap(!showMap)} />
        <Button label="Harder" disabled={state.target >= 5} onClick={() => go(setTarget(state, state.target + 1))} />
        <Button label="Easier" disabled={state.target <= 3} onClick={() => go(setTarget(state, state.target - 1))} />
        <Button label="Just tell me" disabled={!probe || state.mode === "final"} onClick={() => go(tellMe(state))} />
        <Button label="Save state" onClick={() => setSaved(save(state))} />
      </div>}
      {saved && <label>Copy this to resume later
        <textarea rows={3} readOnly value={saved} style={field} />
      </label>}
    </Section>
  );
}
