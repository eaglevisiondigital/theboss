import { createHash } from "node:crypto";

export function previewEmail(persona: string) {
  return `${persona}@r10-preview.example.invalid`;
}

export const accessIds = Object.fromEntries(
  ["org-A", "org-B", "guardian", "youth", "household", "guardianship", "participant"].map((label) => [
    label,
    createHash("md5").update(`r10-signed-preview:${label}`).digest("hex")
      .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"),
  ]),
);

// PR 100 uses a separate set of synthetic Auth identities. These are fixture
// names, never authorization claims. The private password file stays outside git.
export const review100Identities = {
  superAdmin: "owner@pr100-preview.example.invalid",
  guardian: "guardian@pr100-preview.example.invalid",
  merchant: "merchant@pr100-preview.example.invalid",
  coach: "coach@pr100-preview.example.invalid",
  teamAdmin: "team-admin@pr100-preview.example.invalid",
  schoolAdmin: "school-admin@pr100-preview.example.invalid",
} as const;
