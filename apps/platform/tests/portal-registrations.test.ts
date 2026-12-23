import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Fees } from "../src/components/portal/fees";
import { Registrations } from "../src/components/portal/registrations";
import { portalAccess } from "../src/lib/portal/access";
import { familyFunds, teamFunds } from "../src/lib/portal/bucks";
import { portalFixtures as directory, portalPreviewTime } from "../src/lib/portal/fixtures";
import {
  attachDocument, changeRegistration, createOffering, initialBook, readDocument, registrationScope, type Book,
} from "../src/lib/portal/registrations";

function actor(id: string) {
  const access = portalAccess(directory, id, new Date(portalPreviewTime));
  assert.ok(access);
  return access;
}

function render(book: Book, id: string, path = "team=owls&kid=mia&form=winter") {
  return renderToStaticMarkup(createElement(Registrations, {
    access: actor(id), query: new URLSearchParams(path), book,
  }));
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const winter = { offeringId: "winter", kidId: "mia" };
const sign = { ...winter, action: "sign", signature: actor("parent").name, agree0: winter.offeringId, agree1: winter.offeringId };
const definition = { teamId: "owls", name: "Skills lab", scope: "Camp", fee: "21.05",
  fields: "I agree to the camp rules.\r\nI agree to the pickup policy.", required: "Sports physical" };
const offline = { ...winter, action: "offline", method: "Cash", notes: "Received at practice" };

function change(book: Book, id: string, fields: Record<string, string>) {
  return changeRegistration(directory, actor(id), book, form(fields));
}

test("teams create separate definitions for each scope, each with its own terms, amount and document list", () => {
  const book = initialBook();
  const existing = structuredClone(book.offerings);
  for (const scope of ["Sport", "Season", "Special event", "Camp"]) {
    const created = createOffering(actor("coach"), book, form({ ...definition, scope }));
    assert.ok(created);
    assert.equal(created.amountCents, 2105);
    assert.equal(created.scope, scope);
    assert.deepEqual(created.fields, ["I agree to the camp rules.", "I agree to the pickup policy."]);
    assert.deepEqual(created.requirements, ["Sports physical", "Release form"]);
    const html = render(book, "parent", "team=owls&kid=mia&form=" + created.id);
    assert.match(html, /\$21.05/);
    assert.match(html, /I agree to the pickup policy/);
    assert.doesNotMatch(html, /code of conduct|\$45.00/);
  }
  assert.deepEqual(book.offerings.slice(0, existing.length), existing);
  assert.equal(new Set(book.offerings.map(o => o.id)).size, existing.length + 4);
  assert.match(render(book, "team-admin", "team=owls"), /Create a registration/);
  assert.doesNotMatch(render(book, "parent", "team=owls"), /Create a registration|Avery King/);
});

test("bad definitions, missing roles and cross-team writes leave the registration list unchanged", () => {
  const book = initialBook();
  for (const id of ["parent", "org-admin", "kid", "platform-admin"]) {
    assert.equal(createOffering(actor(id), book, form(definition)), null);
  }
  for (const invalid of [{ scope: "Any" }, { name: " " }, { fields: "\n" }, { teamId: "bears" },
    { fee: "1.000" }, { fee: "0" }, { fee: "-5" }, { fee: "1e2" }, { fee: "1,200" }]) {
    assert.equal(createOffering(actor("coach"), book, form({ ...definition, ...invalid })), null);
  }
  assert.deepEqual(book, initialBook());
});

test("a guardian signs every field for one child and one registration before the fee can be settled", () => {
  const book = initialBook();
  assert.equal(change(book, "team-admin", offline), false);
  assert.equal(change(book, "parent", { ...winter, action: "bucks" }), false);
  for (const id of ["kid", "parent-empty", "spouse", "team-admin", "coach", "school-admin"]) {
    assert.equal(change(book, id, { ...sign, signature: actor(id).name }), false);
  }
  for (const invalid of [{ kidId: "avery" }, { kidId: "leo" }, { signature: "" }, { signature: "Someone else" },
    { agree0: "" }, { agree1: "no" }, { offeringId: "missing" }, { offeringId: "camp" }]) {
    assert.equal(change(book, "parent", { ...sign, ...invalid }), false);
  }
  const ambiguous = form(sign);
  ambiguous.append("offeringId", "camp");
  assert.equal(changeRegistration(directory, actor("parent"), book, ambiguous), false);
  assert.deepEqual(book, initialBook());
  assert.equal(change(book, "parent", sign), true);
  assert.equal(change(book, "parent", sign), false);
  assert.equal(book.enrollments.length, 1);
  const [record] = book.enrollments;
  assert.equal(record.signedBy, "parent");
  assert.equal(record.offeringId, "winter");
  assert.equal(record.kidId, "mia");
  assert.ok(Number.isFinite(Date.parse(record.signedAt)));
  assert.deepEqual(record.payment, { status: "unpaid" });
  assert.match(render(book, "parent"), /Signed by Jordan Lane/);
  const camp = render(book, "parent", "team=owls&kid=mia&form=camp");
  assert.match(camp, /camp pickup and release policy/);
  assert.match(camp, /\$30.00/);
  assert.match(camp, /Sign registration/);
  assert.doesNotMatch(camp, /Signed by|code of conduct|Use Boss Bucks/);
  assert.equal(render(book, "parent", "team=owls&kid=mia&form=soccer"), "");
  assert.equal(render(book, "parent", "team=owls&kid=avery&form=winter"), "");
  assert.equal(render(book, "kid"), "");
});

test("only the assigned team admin can record an offline method and note on an unpaid fee", () => {
  for (const method of ["Check", "Cash", "Cash App", "Venmo", "Other"]) {
    const book = initialBook();
    assert.equal(change(book, "parent", sign), true);
    for (const id of ["parent", "coach", "school-admin", "platform-admin", "kid"]) {
      assert.equal(change(book, id, { ...offline, method }), false);
    }
    const before = structuredClone(book);
    for (const invalid of [{ method: "Card" }, { method: "" }, { notes: "x".repeat(401) }]) {
      assert.equal(change(book, "team-admin", { ...offline, ...invalid }), false);
    }
    assert.deepEqual(book, before);
    assert.match(render(book, "team-admin"), /Mark paid offline/);
    assert.doesNotMatch(render(book, "coach"), /Mark paid offline|Signed by/);
    assert.equal(change(book, "team-admin", { ...offline, method }), true);
    assert.deepEqual(book.enrollments[0].payment, { status: "offline", method, notes: offline.notes, recordedBy: "team-admin" });
    assert.ok(render(book, "parent").includes("Paid offline by " + method + " · " + offline.notes));
    assert.equal(change(book, "team-admin", offline), false);
    assert.equal(change(book, "parent", { ...winter, action: "bucks" }), false);
    assert.deepEqual(book.ledger, before.ledger);
  }
});

test("card is display only, and a single Boss Bucks transfer settles the exact assigned fee", () => {
  const book = initialBook();
  assert.equal(change(book, "parent", sign), true);
  const before = structuredClone(book);
  const screen = render(book, "parent");
  assert.match(screen, /Paid by card \(design only\)/);
  assert.doesNotMatch(screen, /value="card"|name="card"|autocomplete="cc-/);
  assert.equal(change(book, "parent", { ...winter, action: "card" }), false);
  assert.equal(change(book, "team-admin", { ...winter, action: "card" }), false);
  const pay = { ...winter, action: "bucks", amount: "0.01", teamId: "hawks" };
  assert.equal(change(book, "team-admin", pay), false);
  assert.equal(change(book, "kid", pay), false);
  assert.deepEqual(book, before);
  assert.equal(change(book, "parent", pay), true);
  assert.deepEqual(book.enrollments[0].payment, { status: "bucks" });
  const entry = book.ledger.transfers.at(-1);
  assert.equal(entry?.feeId, book.enrollments[0].id);
  assert.equal(entry?.teamCreditCents, 4500);
  assert.equal(familyFunds(actor("parent"), book.ledger)?.total.balanceCents, 21500);
  assert.equal(teamFunds(actor("coach"), book.ledger, "owls")?.balanceCents, 7000);
  assert.equal(teamFunds(actor("coach"), book.ledger, "hawks")?.balanceCents, 0);
  assert.match(render(book, "parent"), /Paid from Boss Bucks/);
  assert.equal(change(book, "parent", pay), false);
  assert.equal(change(book, "team-admin", offline), false);
  assert.equal(book.ledger.transfers.length, before.ledger.transfers.length + 1);
});

test("insufficient Boss Bucks leaves both the enrollment and ledger intact", () => {
  const book = initialBook();
  const created = createOffering(actor("team-admin"), book, form({ ...definition, fee: "260.01" }));
  assert.ok(created);
  assert.equal(change(book, "parent", { ...sign, offeringId: created.id, agree0: created.id, agree1: created.id }), true);
  const before = structuredClone(book);
  assert.equal(change(book, "parent", { action: "bucks", offeringId: created.id, kidId: "mia" }), false);
  assert.deepEqual(book, before);
});

// One synthetic pixel, never a child's document.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
const physical = { ...winter, kind: "Sports physical" };

test("upload rejects wrong bytes, MIME type, oversize files, unrelated kids and non-required kinds", () => {
  const book = initialBook();
  for (const bytes of [Buffer.alloc(0), Buffer.from("redacted"), Buffer.alloc(5 * 1024 * 1024 + 1)]) {
    assert.equal(attachDocument(directory, actor("parent"), book, form(physical), bytes, "image/png"), null);
  }
  assert.equal(attachDocument(directory, actor("parent"), book, form(physical), png, "application/pdf"), null);
  for (const id of ["kid", "team-admin", "coach", "parent-empty", "supporter", "school-admin"]) {
    assert.equal(attachDocument(directory, actor(id), book, form(physical), png, "image/png"), null);
  }
  for (const invalid of [{ kind: "Birth certificate" }, { kidId: "avery" }, { kidId: "leo" }, { offeringId: "camp" }]) {
    assert.equal(attachDocument(directory, actor("parent"), book, form({ ...physical, ...invalid }), png, "image/png"), null);
  }
  assert.deepEqual(book.files, []);
});

test("registration and child scope isolate the four upload kinds and team releases on reads and in markup", () => {
  const book = initialBook();
  function upload(id: string, offeringId: string, kind: string) {
    const data = form({ offeringId, kidId: "mia", kind, filename: "secret-name.png" });
    const file = attachDocument(directory, actor(id), book, data, png, "image/png");
    assert.ok(file);
    assert.equal(file.uploadedBy, id);
    assert.equal(readDocument(directory, actor("parent"), book, file.id), file);
    for (const other of ["kid", "parent-empty", "platform-admin", "org-admin", "school-admin", "supporter"]) {
      assert.equal(readDocument(directory, actor(other), book, file.id), null);
    }
    return file;
  }
  const first = upload("parent", "winter", "Sports physical");
  const release = upload("coach", "winter", "Release form");
  const second = upload("parent", "winter", "Release form");
  const birth = upload("parent", "soccer", "Birth certificate");
  const other = upload("parent", "camp", "Other required document");
  assert.equal(readDocument(directory, actor("team-admin"), book, first.id), first);
  assert.equal(readDocument(directory, actor("coach"), book, first.id), null);
  assert.equal(readDocument(directory, actor("team-admin"), book, birth.id), null);
  assert.equal(readDocument(directory, actor("coach"), book, second.id), second);
  assert.equal(readDocument(directory, actor("coach"), book, "missing"), null);
  const coach = render(book, "coach");
  assert.ok(coach.includes(release.id) && coach.includes(second.id));
  assert.ok(!coach.includes(first.id));
  const parent = render(book, "parent");
  assert.ok(parent.includes(first.id) && parent.includes(release.id));
  assert.ok(!parent.includes(birth.id) && !parent.includes(other.id));
  assert.doesNotMatch(parent, /secret-name.png|base64/);
  assert.deepEqual(registrationScope(directory, actor("coach"), book, "winter", "avery")?.files, []);
});

test("school admins can publish to their teams without reading a child's registration or documents", () => {
  const school = actor("school-admin");
  const book = initialBook();
  for (const teamId of ["hawks", "bears", "other"]) {
    assert.equal(createOffering(school, book, form({ ...definition, teamId })), null);
    assert.equal(render(book, "school-admin", "team=" + teamId), "");
  }
  const created = createOffering(school, book, form({ ...definition, date: "2028-02-29" }));
  assert.equal(created?.date, "2028-02-29");
  assert.equal(change(book, "parent", sign), true);
  const list = render(book, "school-admin", "");
  assert.match(list, /Create a registration/);
  assert.match(list, /Skills lab/);
  assert.match(list, /2028-02-29/);
  assert.doesNotMatch(list, /Mia Lane|Avery King|Jordan Lane|Leo Lane|Mark paid offline|Download|Upload document/);
  assert.equal(render(book, "school-admin"), "");
  assert.equal(render(book, "school-admin", "team=owls&kid=mia"), "");
  assert.equal(registrationScope(directory, school, book, "winter", "mia"), null);
  assert.match(render(book, "parent", "team=owls&kid=mia&form=" + created.id), /2028-02-29/);
});

test("optional calendar days reject invalid, duplicate and ambiguous dates without creating an offering", () => {
  const book = initialBook();
  for (const date of ["2026-02-29", "2026-02-31", "2028-14-02", "2027-2-01", "2027-01-01Z", "0000-01-01", " "]) {
    assert.equal(createOffering(actor("coach"), book, form({ ...definition, date })), null);
  }
  const multiple = form({ ...definition, date: "2027-01-01" });
  multiple.append("date", "2027-01-02");
  assert.equal(createOffering(actor("coach"), book, multiple), null);
  assert.deepEqual(book, initialBook());
  const undated = createOffering(actor("coach"), book, form({ ...definition, date: "" }));
  assert.ok(undated);
  assert.equal(undated.date, undefined);
});

test("registration fees separate unsigned offers from amounts owed and paid per child and team", () => {
  const book = initialBook();
  const fees = (id = "parent") => renderToStaticMarkup(createElement(Fees, { access: actor(id), book }));
  const initial = fees();
  assert.match(initial, /team=owls&amp;kid=mia&amp;form=winter/);
  assert.match(initial, /Mia Lane · Owls Basketball/);
  assert.match(initial, /Leo Lane · Bears Baseball/);
  assert.ok(!initial.includes("Avery King"));
  assert.equal((initial.match(/Open for registration/g) ?? []).length, 4);
  assert.equal((initial.match(/Owed<\/dt><dd>\$0.00/g) ?? []).length, 4);
  assert.equal(change(book, "parent", sign), true);
  assert.match(fees(), /Owed<\/dt><dd>\$45.00/);
  assert.equal(change(book, "team-admin", offline), true);
  assert.match(fees(), /Paid offline by Cash · Received at practice/);
  assert.match(fees(), /Paid<\/dt><dd>\$45.00/);
  const clinic = { offeringId: "clinic", kidId: "leo" };
  assert.equal(change(book, "parent", { ...sign, ...clinic, agree0: "clinic" }), true);
  assert.match(fees(), /Owed<\/dt><dd>\$18.00/);
  assert.equal(change(book, "parent", { ...clinic, action: "bucks" }), true);
  assert.match(fees(), /Paid from Boss Bucks/);
  assert.match(fees(), /Paid<\/dt><dd>\$18.00/);
  assert.doesNotMatch(fees(), /Owed<\/dt><dd>\$(18|45).00/);
  for (const id of ["kid", "parent-empty", "spouse", "coach", "team-admin", "school-admin", "org-admin", "platform-admin"]) {
    assert.equal(fees(id), "");
  }
});

test("a signed form displays only eligible funds and disables payment for a one-cent shortage", () => {
  const book = initialBook();
  const offer = createOffering(actor("coach"), book, form({ ...definition, fee: "95.01" }));
  assert.ok(offer);
  const target = { offeringId: offer.id, kidId: "mia" };
  assert.equal(change(book, "parent", { ...sign, ...target, agree0: offer.id, agree1: offer.id }), true);
  const screen = render(book, "parent", "team=owls&kid=mia&form=" + offer.id);
  assert.match(screen, /\$95.00 available for Mia Lane on Owls Basketball/);
  assert.match(screen, /<button [^>]*disabled/);
  assert.match(screen, /\$0.01 more/);
  assert.doesNotMatch(screen, /\$260.00|\$180.00/);
  const before = structuredClone(book);
  assert.equal(change(book, "parent", { ...target, action: "bucks" }), false);
  assert.deepEqual(book, before);
});
