import { randomUUID } from "node:crypto";
import { validDocumentBytes } from "../registration/documents";
import { canManageKid, canManageTeam, type PortalAccess, type PortalDirectory } from "./access";
import { payFromBucks, previewLedger, type BucksLedger } from "./bucks";

export const scopes = ["Sport", "Season", "Special event", "Camp"] as const;
export const methods = ["Check", "Cash", "Cash App", "Venmo", "Other"] as const;
export const documents = ["Sports physical", "Birth certificate", "Release form", "Other required document"] as const;
type DocumentKind = typeof documents[number];

export type Offering = Readonly<{
  id: string;
  teamId: string;
  name: string;
  scope: typeof scopes[number];
  amountCents: number;
  date?: string; // Local calendar day, with no implied time of day.
  fields: readonly string[];
  requirements: readonly DocumentKind[];
}>;

type Payment = { status: "unpaid" } | { status: "card" } | { status: "bucks" } |
  { status: "offline"; method: typeof methods[number]; notes: string; recordedBy: string };

export type Enrollment = {
  id: string;
  offeringId: string;
  kidId: string;
  signedBy: string;
  signature: string;
  signedAt: string;
  payment: Payment;
};

export type Attachment = {
  id: string;
  offeringId: string;
  kidId: string;
  kind: DocumentKind;
  uploadedBy: string;
  mime: string;
  size: number;
};

export type Book = {
  offerings: Offering[];
  enrollments: Enrollment[];
  files: Attachment[];
  ledger: BucksLedger;
};

export function initialBook(): Book {
  return {
    offerings: [
      { id: "winter", name: "Winter basketball", teamId: "owls", scope: "Season", amountCents: 4500, date: "2026-12-28",
        fields: ["I give my child permission to play this season.", "I agree to the team code of conduct."],
        requirements: ["Sports physical", "Release form"] },
      { id: "camp", name: "Shooting camp", teamId: "owls", scope: "Camp", amountCents: 3000, date: "2027-01-18",
        fields: ["I agree to the camp pickup and release policy."], requirements: ["Release form", "Other required document"] },
      { id: "soccer", name: "Youth soccer", teamId: "hawks", scope: "Sport", amountCents: 6000, date: "2026-12-30",
        fields: ["I give my child permission to join the soccer program."],
        requirements: ["Sports physical", "Birth certificate", "Release form"] },
      { id: "clinic", name: "Fielding clinic", teamId: "bears", scope: "Special event", amountCents: 1800, date: "2027-01-09",
        fields: ["I agree to the clinic release."], requirements: ["Release form"] },
    ],
    enrollments: [],
    files: [],
    ledger: previewLedger,
  };
}

// A school may publish definitions for its own teams. This scope does not
// confer any player, document, payment, or roster privileges.
export function schoolRegistrationTeams(actor: PortalAccess) {
  return actor.minor ? [] : actor.staff.flatMap(scope => scope.role === "school-admin" ? scope.teams : []);
}

function calendarDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) return false;
  const instant = new Date(date + "T00:00:00Z");
  return Number.isFinite(instant.getTime()) && instant.toISOString().slice(0, 10) === date;
}

// The user supplies content, never the definition ID, team authority or fee state.
// Each published definition is immutable, so a signature always references the same terms.
export function createOffering(actor: PortalAccess, book: Book, data: FormData) {
  const teamId = value(data, "teamId");
  if (!canManageTeam(actor, teamId, "registration") &&
      !schoolRegistrationTeams(actor).some(team => team.id === teamId)) return null;
  const date = data.get("date");
  if (data.getAll("date").length > 1 ||
      (date !== null && (typeof date !== "string" || (date !== "" && !calendarDay(date))))) return null;
  const name = value(data, "name");
  const scope = scopes.find(s => s === value(data, "scope"));
  const amount = value(data, "fee");
  const fields = value(data, "fields").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const requirements = documents.filter(kind => kind === "Release form" || data.getAll("required").includes(kind));
  if (!scope || !name || name.length > 100 ||
      !/^\d{1,7}(\.\d{1,2})?$/.test(amount) || !fields.length || fields.length > 12 ||
      fields.some(field => field.length > 600) || book.offerings.length >= 200) return null;
  const amountCents = Math.round(Number(amount) * 100);
  if (amountCents <= 0) return null;
  const offering: Offering = { id: randomUUID(), teamId, name, scope, fields, amountCents, requirements, ...(date ? { date } : {}) };
  book.offerings.push(offering);
  return offering;
}

export function value(form: FormData, key: string) {
  const item = form.get(key);
  return typeof item === "string" && form.getAll(key).length === 1 ? item.trim() : "";
}

export function registrationScope(directory: PortalDirectory, actor: PortalAccess, book: Book, id: string, kidId: string) {
  const offering = book.offerings.find(o => o.id === id);
  if (!offering || actor.minor) return null;
  const teamId = offering.teamId;
  const parent = canManageKid(actor, kidId, teamId);
  const team = directory.teams.find(t => t.id === teamId);
  if (!team?.roster.some(row => row.kidId === kidId)) return null;
  const kid = directory.kids.find(k => k.id === kidId);
  const admin = canManageTeam(actor, teamId, "offline");
  const release = canManageTeam(actor, teamId, "release");
  const reviewer = canManageTeam(actor, teamId, "documents");
  if (!kid || !(parent || admin || release || reviewer)) return null;
  const record = book.enrollments.find(e => e.kidId === kidId && e.offeringId === id);
  const kinds = offering.requirements.filter(kind => parent || (release && kind === "Release form"));
  const files = book.files.filter(f => f.kidId === kidId && f.offeringId === id &&
    (parent || reviewer || (release && f.kind === "Release form")));
  return { offering, kid: { id: kid.id, name: kid.name }, parent, admin, kinds, files,
    record: parent || admin ? record : undefined };
}

export function changeRegistration(directory: PortalDirectory, actor: PortalAccess, book: Book, data: FormData) {
  const context = registrationScope(directory, actor, book, value(data, "offeringId"), value(data, "kidId"));
  if (!context) return false;
  const { offering, kid, record, admin, parent } = context;
  switch (value(data, "action")) {
    case "sign": {
      const signature = value(data, "signature");
      if (!parent || record || signature !== actor.name ||
          !offering.fields.every((_, i) => value(data, "agree" + i) === offering.id)) return false;
      book.enrollments.push({ id: randomUUID(), offeringId: offering.id, kidId: kid.id,
        signedBy: actor.personId, signature, signedAt: new Date().toISOString(), payment: { status: "unpaid" } });
      return true;
    }
    case "offline": {
      const method = methods.find(m => m === value(data, "method"));
      const notes = value(data, "notes");
      if (!admin || record?.payment.status !== "unpaid" || !method || notes.length > 400) return false;
      record.payment = { status: "offline", method, notes, recordedBy: actor.personId };
      return true;
    }
    case "bucks": {
      if (!parent || record?.payment.status !== "unpaid") return false;
      const ledger = payFromBucks(actor, book.ledger, { id: record.id, kidId: kid.id,
        teamId: offering.teamId, amountCents: offering.amountCents, status: record.payment.status });
      if (!ledger) return false;
      book.ledger = ledger;
      record.payment = { status: "bucks" };
      return true;
    }
    default: return false; // The card state is for display only. No card command exists.
  }
}

export function attachDocument(directory: PortalDirectory, actor: PortalAccess, book: Book, data: FormData,
  bytes: Uint8Array, mime: string) {
  const scope = registrationScope(directory, actor, book, value(data, "offeringId"), value(data, "kidId"));
  const kind = scope?.kinds.find(k => k === value(data, "kind"));
  if (!scope || !kind || !validDocumentBytes(bytes, mime) ||
      book.files.reduce((sum, f) => sum + f.size, 0) + bytes.length > 64 * 1024 * 1024) return null;
  const attachment = { id: randomUUID(), offeringId: scope.offering.id, kidId: scope.kid.id, kind,
    uploadedBy: actor.personId, size: bytes.length, mime };
  book.files.push(attachment);
  return attachment;
}

export function readDocument(directory: PortalDirectory, actor: PortalAccess, book: Book, id: string) {
  const file = book.files.find(f => f.id === id);
  if (!file) return null;
  return registrationScope(directory, actor, book, file.offeringId, file.kidId)?.files.find(f => f.id === id) ?? null;
}
