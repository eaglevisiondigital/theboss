import assert from "node:assert/strict";
import test from "node:test";
import { maxCsvBytes, parseIntake, parseIntakeCsv } from "../src/lib/intake/parse";

test("intake imports one public CSV label per row, preserving duplicates and spreadsheet quoting", () => {
  assert.deepEqual(parseIntakeCsv('\ufeff"Name"\r\n"Kim, J."\r\n"Pat ""P"" D."\r\n\r\nRenée\r\nRenée'), [
    "Kim, J.", 'Pat "P" D.', "Renée", "Renée",
  ]);
  assert.deepEqual(parseIntakeCsv("display_name\n  Sam  \n"), ["Sam"]);
});

test("intake rejects private exports, extra cells, malformed rows and oversized CSV", () => {
  for (const csv of [
    "Sam", "name\n", "name,guardian_email\nSam,foo@example.invalid",
    "name\nSam,Lee", 'name\n"Sam', 'name\n"Sam"test', 'name\n""',
    "name\n" + "é".repeat(maxCsvBytes / 2),
  ]) assert.equal(parseIntakeCsv(csv), null);
});

const today = "2026-12-25";

function intake(overrides: Record<string, string> = {}) {
  const form = new FormData();
  const values = {
    orgType: "school_team", name: "Red Oaks", why: "Buses to camp", purpose: "camp",
    goal: "1500", endsOn: "2027-02-01", photo: "", roster: "Sam A.\n\nSam B.\n",
    youtube: "https://youtu.be/abcdefghijk?feature=shared\r\nhttps://m.youtube.com/watch?v=fedcba98765",
    support: "10, 25, 50", board: "on", count: "24", step: "5",
    ...overrides,
  };
  for (const [field, value] of Object.entries(values)) form.set(field, value);
  return form;
}

test("intake canonicalizes only public fields, video URLs and positive whole dollars", () => {
  for (const orgType of ["school_team", "church", "nonprofit", "individual"]) {
    const form = intake({ orgType });
    assert.deepEqual(parseIntake(form, today), { value: {
      orgType, name: "Red Oaks", why: "Buses to camp", purpose: "camp", goal: 1500,
      endsOn: "2027-02-01", photo: null, roster: ["Sam A.", "Sam B."],
      youtube: ["https://www.youtube.com/watch?v=abcdefghijk", "https://www.youtube.com/watch?v=fedcba98765"],
      support: [10, 25, 50], board: { enabled: true, count: 24, step: 5 },
    } });
  }
});

test("intake imports reviewed CSV labels and keeps only a bounded JPEG data URL", () => {
  const roster = parseIntakeCsv('name\n"Taylor, J."\nKris\n');
  assert.ok(roster);
  const photo = "data:image/jpeg;base64," + btoa("\xff\xd8\xff\xe0test\xff\xd9");
  const form = intake({ roster: roster.join("\n"), photo, purpose: "designated", youtube: "" });
  for (const name of ["board", "step", "count"]) form.delete(name);
  const submission = parseIntake(form, today);
  assert.ok("value" in submission);
  assert.equal(submission.value.photo, photo);
  assert.equal(submission.value.board.enabled, false);
  assert.equal(submission.value.purpose, "designated");
  assert.deepEqual(submission.value.roster, ["Taylor, J.", "Kris"]);
  assert.deepEqual(submission.value.youtube, []);
});

test("intake rejects unexpected destinations, private fields and invalid values before generation", () => {
  const invalid: Record<string, string[]> = {
    orgType: ["company"], name: ["", "a".repeat(121)], why: ["  ", "a".repeat(1201), "Test\u2014copy"],
    purpose: ["personal_cash"], personal_cash: ["true"], tiers: ["Bronze:1"], actor_id: ["fake"],
    roster: ["", "one\n".repeat(201), "Sam\ntest@example.invalid", "a".repeat(61)],
    goal: ["1.25", "1e4", "0", "100000001"], endsOn: ["2027-02-29", "2026-12-24", "2027-12-26"],
    support: ["1, 01", "10,0", "40,,60", "100001", "-50", "1,2,3,4,5,6,7,8,9,10,11,12,13"],
    board: ["maybe"], count: ["2", "121"], step: ["-1", "101"],
    youtube: ["https://youtube.com.invalid/watch?v=abcdefghijk", "javascript:alert(1)", "https://youtu.be/abcdefghijk\n".repeat(4)],
    photo: ["https://example.invalid/test.jpg", "data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64,/9j/AAAA",
      "data:image/jpeg;base64,/9j/" + "A".repeat(500_000) + "/9k="],
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) assert.ok("error" in parseIntake(intake({ [field]: value }), today), field);
  }
  const duplicate = intake();
  duplicate.append("purpose", "designated");
  assert.ok("error" in parseIntake(duplicate, today));
  const upload = intake();
  upload.set("photo", new File(["binary"], "image.jpg"));
  assert.ok("error" in parseIntake(upload, today));
});

test("intake accepts the inclusive date, roster, goal and Money Board boundaries", () => {
  for (const endsOn of [today, "2027-12-25"]) {
    const form = intake({
      endsOn, goal: "100000000", count: "120", step: "100",
      roster: Array.from({ length: 200 }, (_, index) => "Player " + index).join("\r\n"),
      support: "1, 100000",
    });
    const result = parseIntake(form, today);
    assert.ok("value" in result);
    assert.equal(result.value.roster.length, 200);
  }
  for (const key of ["name", "why", "goal", "purpose", "endsOn", "orgType", "support", "roster", "count", "step"]) {
    const form = intake();
    form.delete(key);
    assert.ok("error" in parseIntake(form, today), key);
  }
});
