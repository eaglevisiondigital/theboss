// Standalone TEST preview only. All timestamps cross the boundary as UTC ISO strings.
export type Campaign = { id: string; city: string; days: 30 | 60 | 90 };
export type Choice = { id: string; name: string };
export type Signup = {
  campaignId: string; firstName: string; lastName: string; email: string; mobile: string;
  zip: string; address: string | null; choiceId: string; emailAlerts: boolean; textAlerts: boolean;
};
export type Member = Signup & {
  person: string; city: string; days: Campaign["days"]; choiceName: string;
  start: string; trialEnd: string; trialBenefitEnd: string; benefitEnd: string; cancelledAt: string | null;
  premiumAt: string | null; status: "trial" | "cancelled" | "premium" | "expired";
};
export type Donation = { person: string; choiceId: string; cents: number; reference: string };
export type Point = { latitude: number; longitude: number };
export type Location = Point & { zip: string; address: string | null };
export type Deal = Point & { id: string; title: string; code: string };
export type Delivery = {
  person: string; dealId: string; channel: "email" | "text"; sentAt: string; message: string; miles: number;
};

type FormProps = { csrf: string; trialRevision: number; error?: string; name: string };
export type MemberProps = FormProps & {
  member: Member | null; campaign: Campaign | null; choices: Choice[];
  deals: Deal[]; alerts: Delivery[]; locations: Location[];
};
export type AdminProps = FormProps & {
  members: (Pick<Member,"person"|"city"|"campaignId"|"days"|"choiceName"|"choiceId"|"status"> & { account: string })[];
  campaigns: Campaign[]; locations: Location[]; deals: Deal[];
};
