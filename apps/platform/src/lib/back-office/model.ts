import type { PortalAccess } from "../portal/access";
import type { Agreement, Payout } from "./agreements";
import type { Books, SettlementReport } from "./books";
import type { Sponsor } from "./sponsors";

export type Sale = {
  id: string;
  productId: "card" | "direct" | "board";
  quantity: number;
  grossCents: number;
  refundCents: number;
  day: string;
  participantId: string;
  teamId: string;
  settled?: boolean;
  reconciled?: boolean;
};
export type Participant = {
  id: string;
  kidId: string;
  name: string;
  teamId: string;
  jersey?: string;
};
export type Challenge = {
  id: string;
  title: string;
  prize: string;
  status: "open" | "closed";
  participantId?: string;
  outcome?: string;
};
export type Team = { id: string; name: string; organizationId: string };
export type PageSettings = { story: string; goalCents: number; deals: string[] };
export type Group = Team & { ownerId: string; settings: PageSettings };
export type Campaign = {
  settings?: PageSettings;
  // Recognition belongs to this campaign and is never part of copied page settings.
  sponsors?: Sponsor[];
  id: string;
  name: string;
  organizationId: string;
  teamIds: string[];
  start: string;
  end: string;
  status: "active" | "paused" | "ended";
  participants: Participant[];
  challenges: Challenge[];
  sales: Sale[];
  agreement: Agreement | null;
  payout: Payout | null;
};
export type State = { groups?: Group[]; teamSettings?: Record<string, PageSettings>; campaigns: Campaign[]; books: Books; revision: number };
export type Page = "preview" | "groups" | "sponsors" | "fundraisers" | "overview" | "challenges" | "roster" | "share" | "payouts" | "family" | "books" | "settlement" | "platform" | "school" | "organization" | "discounts";
export type Context = {
  testReport?: SettlementReport;
  state: State;
  actor: PortalAccess;
  role: "coordinator" | "coach" | "parent" | "team-admin" | "org-admin" | "school-admin" | "platform-admin";
  page: Page;
  teams: Team[];
  teamId: string;
  campaign: Campaign;
  origin: string;
  csrf: string;
};
