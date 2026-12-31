import type { PortalDirectory } from "./access";
import { discountGrant } from "./bucks";

// Synthetic preview only. Evaluate the fixtures at this instant for repeatable
// event ordering and discount expiry checks. This is never an identity provider.
export const portalPreviewTime = "2026-12-22T18:00:00.000Z";

export const portalFixtures: PortalDirectory = {
  people: [
    { id: "parent", name: "Jordan Lane", active: true, minor: false, tags: ["parent"] },
    { id: "parent-empty", name: "Casey Park", active: true, minor: false, tags: ["parent"] },
    { id: "spouse", name: "Sam Taylor", active: true, minor: false, tags: [] },
    { id: "serving", name: "Alex Taylor", active: true, minor: false, tags: [] },
    { id: "coach", name: "Robin West", active: true, minor: false, tags: [] },
    { id: "school-admin", name: "Lee Brown", active: true, minor: false, tags: [] },
    { id: "team-admin", name: "Morgan Bell", active: true, minor: false, tags: [] },
    { id: "org-admin", name: "Taylor Hart", active: true, minor: false, tags: [] },
    { id: "platform-admin", name: "Jamie Finch", active: true, minor: false, tags: ["eagle-vision", "platform-admin"] },
    { id: "supporter", name: "Reese Allen", active: true, minor: false, tags: [] },
    { id: "supporter-bucks", name: "Riley Gray", active: true, minor: false, tags: [] },
    { id: "kid", name: "Mia Lane", active: true, minor: true, tags: [] },
  ],
  kids: [
    { id: "mia", name: "Mia Lane", personId: "kid" },
    { id: "leo", name: "Leo Lane" },
    { id: "avery", name: "Avery King" },
  ],
  households: [
    { id: "family", guardians: [{ personId: "parent", kidId: "mia" }, { personId: "parent", kidId: "leo" }], servingSpouses: [] },
    { id: "service", guardians: [], servingSpouses: [{ personId: "spouse", spouseId: "serving" }] },
  ],
  grants: [
    discountGrant("supporter-bucks", "support", 2500, "2026-12-01T00:00:00.000Z")!,
    discountGrant("parent", "purchase", 2500, "2026-12-15T00:00:00.000Z")!,
  ],
  schools: [
    { id: "north", name: "North High", admins: ["school-admin"], stats: false },
    { id: "south", name: "South High", admins: [], stats: false },
    { id: "west", name: "West Middle", admins: [], stats: true },
  ],
  organizations: [{ id: "district", name: "Lake District", admins: ["org-admin"] }],
  teams: [
    {
      id: "owls", activeDrives: ["owls-fall"], name: "Owls Basketball", schoolId: "north", organizationId: "district", stats: true,
      staff: [
        { personId: "coach", role: "coach", actions: ["registration", "release"] },
        { personId: "team-admin", role: "team-admin", actions: ["registration", "release", "documents", "offline"] },
      ],
      contactRoles: ["coach", "team-admin"],
      roster: [
        { kidId: "mia", number: "11", contact: "lane@example.invalid" },
        { kidId: "avery", number: "24", contact: "king@example.invalid" },
      ],
      feed: ["We worked on passing at practice. Next up is defense."],
      announcements: ["Use the side entrance while the main doors are being repaired."],
      schedule: [
        { id: "owls-practice", title: "Basketball practice", starts: "2026-12-23T22:00:00.000Z", location: "North gym" },
        { id: "owls-game", title: "Owls vs. Tigers", starts: "2027-01-05T23:00:00.000Z", location: "North gym" },
      ],
    },
    {
      id: "hawks", activeDrives: ["hawks-winter"], name: "Hawks Soccer", schoolId: "south", organizationId: "district", stats: false,
      staff: [{ personId: "coach", role: "coach", actions: ["registration", "release"] }],
      contactRoles: ["team-admin"],
      roster: [{ kidId: "mia", number: "7", contact: "lane@example.invalid" }],
      feed: ["The winter practice schedule is ready."],
      announcements: ["Bring both jerseys to the scrimmage."],
      schedule: [{ id: "hawks-scrimmage", title: "Winter scrimmage", starts: "2026-12-29T16:00:00.000Z", location: "South field" }],
    },
    {
      id: "bears", activeDrives: ["bears-winter"], name: "Bears Baseball", schoolId: "west", organizationId: "district", stats: false,
      staff: [], contactRoles: ["team-admin"],
      roster: [{ kidId: "leo", number: "3", contact: "lane@example.invalid" }],
      feed: ["Coach posted a new drill for fielding ground balls."],
      announcements: ["Bring a glove to practice."],
      schedule: [{ id: "bears-practice", title: "Fielding practice", starts: "2027-01-04T21:00:00.000Z", location: "West field" }],
    },
  ],
};
