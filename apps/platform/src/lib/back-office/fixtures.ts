import { portalFixtures } from "../portal/fixtures";
import type { PortalDirectory } from "../portal/access";
import { sampleAgreement } from "./agreements";
import { initialBooks } from "./books";
import type { Campaign, Sale, State } from "./model";

export const directory: PortalDirectory = {
  ...portalFixtures,
  people: [
    ...portalFixtures.people,
    { id: "trial-one", name: "Blair West", active: true, minor: false, tags: [] },
    { id: "trial-two", name: "River Park", active: true, minor: false, tags: [] },
    { id: "trial-three", name: "Harper Evans", active: true, minor: false, tags: [] },
    { id: "coordinator", name: "Finley Ross", active: true, minor: false, tags: ["coordinator"] },
    { id: "merchant", name: "Pine Street Sports", active: true, minor: false, tags: ["merchant"] },
  ],
  teams: portalFixtures.teams.map(team => team.id === "bears" ? team : {
    ...team,
    staff: [...team.staff, { personId: "coordinator", role: "team-admin", actions: ["offline"] }],
  }),
};

function drive(id: string, name: string, teamIds: string[]): Campaign {
  const teams = directory.teams.filter(t => teamIds.includes(t.id));
  const participants = teams.flatMap(team => team.roster.map(({kidId, number}) => ({
    id: [id, team.id, kidId].join("-"), kidId, teamId: team.id,
    name: directory.kids.find(k => k.id === kidId)!.name, jersey: number,
  })));
  return {
    id, name, teamIds, organizationId: "district", status: "active",
    start: "2026-10-01", end: "2026-12-31",
    challenges: [], participants, sales: [], agreement: null, payout: null,
  };
}

export function initialState(): State {
  const fall = drive("fall", "Fall drive", ["owls", "hawks"]);
  fall.agreement = { ...sampleAgreement(), reference: "TEST-FALL-01" };
  function sale(day: string, participant: number, productId: Sale["productId"],
    quantity: number, grossCents: number, refundCents = 0) {
    const {id: participantId, teamId} = fall.participants[participant];
    fall.sales.push({id: "receipt-" + fall.sales.length, day, participantId, teamId, productId,
      quantity, grossCents, refundCents, settled: true, reconciled: true});
  }
  sale("2026-12-12", 0, "card", 8, 20000);
  sale("2026-12-12", 1, "direct", 1, 6000);
  sale("2026-12-13", 2, "board", 1, 8500);
  sale("2026-12-14", 1, "card", 5, 12500, 2500);
  sale("2026-12-14", 2, "card", 4, 10000);
  const winter = drive("winter", "Winter drive", ["owls", "hawks"]);
  winter.agreement = sampleAgreement();
  const spring = drive("spring", "Spring drive", ["bears"]);
  const clinic = drive("clinic", "Owls clinic", ["owls"]);
  return { campaigns: [fall, winter, spring, clinic], books: initialBooks(), revision: 0 };
}
