import test from "node:test";
import assert from "node:assert/strict";
import { intake, templates } from "../src/lib/fundraising/intake";
import { parseFundraisingCommand } from "../src/lib/fundraising/input";

function answers(kind: string, launch_mode = "approval") {
  const form = new FormData();
  for (const [key, value] of Object.entries({kind, launch_mode, group: "North", need: "a van", impact: "Reach rural towns."})) form.set(key, value);
  return form;
}
for (const kind of Object.keys(templates)) {
  test(`generates distinct supporter copy from ${kind} answers`, () => {
    const draft = intake(answers(kind))!;
    assert.match(draft.name, /North/);
    assert.match(draft.headline, /North/);
    assert.match(draft.description, /a van. Reach rural towns\./);
    if (kind === "stl") assert.match(draft.description, /Speed the Light/);
    for (const other of Object.keys(templates)) if (other !== kind) {
      assert.notEqual(draft.description, intake(answers(other))!.description);
    }
  });
}
for (const mode of ["approval", "immediate"]) {
  test(`preserves ${mode} through the command boundary`, () => {
    const draft = intake(answers("stl", mode))!;
    const command = parseFundraisingCommand({action:"campaign.create", request_id:crypto.randomUUID(), input:{launch_mode:draft.launch_mode}});
    assert.equal(command?.input.launch_mode, mode);
  });
}
test("rejects unsupported or incomplete intake", () => {
  assert.equal(intake(answers("constructor")), null);
  assert.equal(intake(answers("stl", "bypass")), null);
  const form = answers("school");
  form.set("group", " ");
  assert.equal(intake(form), null);
});
