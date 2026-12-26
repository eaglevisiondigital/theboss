export const benefitsLine = "Donations over $25 come with a free year of Boss Bucks discount benefits, our thank-you gift.";
export const sponsorTiers = [
  { tier: "Bronze", amount: 250 },
  { tier: "Silver", amount: 500 },
  { tier: "Gold", amount: 750 },
  { tier: "Platinum", amount: 1000 },
] as const;

export type Intake = {
  orgType: "school_team" | "church" | "nonprofit" | "individual";
  name: string;
  why: string;
  goal: number;
  endsOn: string;
  purpose: "designated" | "camp";
  photo: string | null;
  youtube: string[];
  roster: string[];
  support: number[];
  board: { enabled: boolean; count: number; step: number };
};

export type PublicSet = {
  id: string;
  intake: Omit<Intake, "roster">;
  endsOn: string;
  participants: { id: string; name: string }[];
};

type Controls = {
  organizationId: string;
  status: "active" | "paused" | "ended";
  version: number;
};

export type ManagedSet = PublicSet & Controls & {
  payoutRoute: "designated_purpose" | "parent_boss_bucks_then_organization";
  personalCash: false;
};

export type IntakeList = {
  organizations: { id: string; name: string }[];
  sets: (Controls & { id: string; name: string; participantCount: number; endsOn: string })[];
};

export const intakePath = "/app/fundraising/intake";
