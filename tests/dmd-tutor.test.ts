import assert from "node:assert/strict";
import { test } from "node:test";
import { choose, currentProbe, initialState, load, resume, save, skills, start, teach, tellMe, type TutorState } from "../content/papers/58-distribution-matching-distillation/tutor";

function finish(state: TutorState) {
  let s = state;
  for (let i = 0; i < 500 && s.mode !== "done"; i++) {
    if (s.mode === "map") s = start(s, s.focus);
    else if (s.mode === "explain") s = resume(s);
    else if (s.mode === "teach") s = teach(s, skills[s.active].teach.points.map((p) => p.needed));
    else s = choose(s, currentProbe(s)!.answer);
  }
  return s;
}

test("the DMD tutor can be completed at both targets", () => {
  for (const target of [4, 5]) {
    const end = finish(initialState(target));
    assert.equal(end.mode, "done");
    assert.ok(end.skills.every((k) => k.level >= target));
  }
});

test("wrong answers narrow the question and told answers earn no credit", () => {
  let s = initialState();
  while (s.mode === "diagnostic") s = choose(s, (currentProbe(s)!.answer + 1) % 3);
  s = start(s, 0);
  const wrong = choose(s, (currentProbe(s)!.answer + 1) % 3);
  assert.equal(wrong.mode, "follow");
  const told = resume(tellMe(s));
  assert.equal(choose(told, currentProbe(told)!.answer).skills[0].credit, 0);
  assert.deepEqual(load(save(s))?.skills, s.skills);
  assert.equal(load("nope"), null);
});
