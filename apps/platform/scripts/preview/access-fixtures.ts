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
