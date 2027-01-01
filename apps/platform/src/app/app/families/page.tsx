import { ChildWallet } from "@/components/boss-bucks/child-wallet";
import { integratedReview } from "@/lib/portal-review";
import { Suspense } from "react";
import { loadCommunications } from "@/lib/communications/data";
import { FamilyMessages } from "@/components/family-hub/messages";
import { loadDiscounts } from "@/lib/discounts/data";
import { DigitalCard } from "@/components/discounts/console";
import { BucksConsole } from "@/components/boss-bucks/console";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { AdminConsole } from "@/components/admin/console";
import { loadAttendance } from "@/lib/attendance/data";
import { loadVolunteers } from "@/lib/volunteers/data";
import { parseAttendanceQuery } from "@/lib/attendance/input";
import { parseVolunteerQuery } from "@/lib/volunteers/input";
import { CoordinationHub } from "@/components/coordination/hub";
import { loadGames } from "@/lib/games/data";
import { parseGameQuery } from "@/lib/games/input";
import { GameHub } from "@/components/games/hub";
import { loadAthleteHistory } from "@/lib/athlete-history/data";
import { parseAthleteHistoryQuery } from "@/lib/athlete-history/input";
import { AthleteHistoryHub } from "@/components/athlete-history/hub";

import { loadStats } from "@/lib/stat-intelligence/data";
import { StatIntelligenceHub } from "@/components/stat-intelligence/hub";
import { parseStatQuery } from "@/lib/stat-intelligence/input";
import Link from "next/link";
import { loadAchievements } from "@/lib/achievements/data";
import { AchievementBadges } from "@/components/achievements/badges";
import type { Json } from "@/lib/supabase/database.types";
import { loadFundraising } from "@/lib/fundraising/data";
import { fundraisingQuery } from "@/lib/fundraising/input";
import { FundraisingConsole } from "@/components/fundraising/console";
import { loadAthleteProfiles } from "@/lib/athlete-profiles/data";
import { HouseholdCalendar } from "@/components/family-hub/household-calendar";
import { loadFamilySchedule, loadHouseholdWallet } from "@/lib/family-hub/data";
import { familyCalendarSelection } from "@/lib/family-hub/input";
import { familyViewersPath } from "@/lib/engage-family/contracts";
import { familyMoneyStatusHref } from "@/lib/family-hub/money-status";

export const metadata: Metadata = { title: "Family Hub" };
export const dynamic = "force-dynamic";

export default async function FamiliesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession("/app/families");
  const query = await searchParams;
  const calendarSelection = familyCalendarSelection(query);
  const organization = typeof query.org === "string" ? query.org : undefined;
  const search = typeof query.q === "string" ? query.q : undefined;
  const attendanceQuery = parseAttendanceQuery({ org: query.org, child: query.child, view: "family" }), volunteerQuery = parseVolunteerQuery({ org: query.org, view: "family" });
  const gameQuery = parseGameQuery({ org: query.org, child: query.child, view: "family" });
  const historyQuery = parseAthleteHistoryQuery(query);
  if (calendarSelection.invalid || !attendanceQuery || !volunteerQuery || !gameQuery || !historyQuery) {
    return <><h1>Family Hub</h1><p role="status" className="form-notice">Review the household, calendar and family filters.</p><Link href="/app/families">Reset Family Hub filters</Link></>;
  }
  const [data, attendance, volunteers, games, history, profiles, family] = await Promise.all([loadAdminView("families", typeof query.org === "string" ? query.org : undefined, search), loadAttendance(attendanceQuery), loadVolunteers(volunteerQuery), loadGames(gameQuery), loadAthleteHistory(historyQuery), loadAthleteProfiles(), loadFamilySchedule(calendarSelection)]);
  const familySubject = typeof query.child === "string" ? profiles.subjects.find(p => p.person_id === query.child) : profiles.subjects[0];
  const achievements = familySubject ? await loadAchievements({ profile_id: familySubject.profile_id }) : null;
  const moneyStatusHousehold = calendarSelection.householdId === family.household_id ? calendarSelection.householdId : undefined;
  return <>
    <div className="page-heading">
      <h1>Family Hub</h1>
      <Link href={familyMoneyStatusHref(moneyStatusHousehold)}>Boss Bucks money status</Link>
      <Link href={familyViewersPath}>Family viewer access</Link>
    </div>
    <HouseholdCalendar data={family} date={calendarSelection.date} org={organization}
      child={attendanceQuery.child_person_id} previewSurface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} />
    <Suspense fallback={null}><Inbox organization={organization} /></Suspense>
    <CoordinationHub family attendance={attendance} volunteers={volunteers} attendanceQuery={attendanceQuery} volunteerQuery={volunteerQuery} />
    <GameHub family data={games} query={gameQuery} />
    <Suspense fallback={null}>
      <Career query={query} person={history.subject_person_id} organization={data.organizationId} />
    </Suspense>
    <AthleteHistoryHub data={history} query={historyQuery} organizationId={organization} />
    {family.household_id && <Suspense fallback={null} key={family.household_id}>
      <FamilyWallet selection={calendarSelection} household={family.household_id} query={query} />
    </Suspense>}
    <Suspense fallback={null}><Memberships /></Suspense>
    <Suspense fallback={null}><FamilyFundraising query={query} /></Suspense>
    {achievements && <section className="admin-section"><h2>Family achievements</h2><p>{familySubject?.display_name}: authorized verified recognition and awards.</p>{achievements.unavailable ? <p role="status">Recognition is temporarily unavailable.</p> : <AchievementBadges allowHistoryLink items={achievements.recognitions as unknown as Record<string, Json>[]} />}</section>}
    {profiles.subjects.length > 0 && <section className="admin-section"><h2>Athlete profiles and recruiting</h2><p>Review verified history, presentation completeness and private recruiting controls for an authorized athlete.</p><div className="athlete-profile-subjects">{profiles.subjects.map(subject => <Link className="button button-outline button-small" key={subject.profile_id} href={`/app/athletes?profile=${subject.profile_id}`}>{subject.display_name}</Link>)}</div></section>}
    <AdminConsole view="families" data={data} query={search} embedded />
  </>;
}

type Filters = Record<string, string | string[] | undefined>;

async function Inbox({ organization }: { organization?: string }) {
  const data = await loadCommunications({ view: "messages", organization_id: organization });
  return <FamilyMessages data={data} />;
}

async function Career({ query, person, organization }: {
  query: Filters; person?: string | null; organization?: string | null;
}) {
  const stats = parseStatQuery(query);
  if (!stats) return null;
  const subject = person || stats.person_id;
  const career = await loadStats("athlete_career", {
    sport_key: stats.sport_key, ...(subject ? { person_id: subject } : {}),
  });
  const params = new URLSearchParams({ stats_sport: stats.sport_key });
  if (person) params.set("child", person);
  if (organization) params.set("org", organization);
  return <>
    <StatIntelligenceHub data={career} title={`Family ${stats.sport_key} career summary`} />
    <Link className="button button-outline button-small" href={`/app/statistics?${params}`}>Season and career details</Link>
  </>;
}

async function FamilyWallet({ selection, household, query }: {
  selection: ReturnType<typeof familyCalendarSelection>; household: string; query: Filters;
}) {
  if (integratedReview()) return <ChildWallet child={query.child} />;
  const wallet = await loadHouseholdWallet(selection, household);
  const filters = Object.fromEntries(
    Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  return <BucksConsole data={wallet} filters={filters}
    walletId={wallet.walletIds.length === 1 ? wallet.walletIds[0] : undefined}
    familyContext={{ householdId: household, date: selection.date }} />;
}

async function Memberships() {
  const discounts = await loadDiscounts({ mode: "consumer" });
  return <section className="admin-section"><h2>Boss Bucks Discounts memberships</h2><p>View your claimed personal or explicitly configured household Discounts membership separately from your family Wallet.</p>{discounts.unavailable ? <p role="status">Discounts membership is temporarily unavailable.</p> : <div className="discount-grid">{discounts.memberships.map(m => <DigitalCard key={m.id} membership={m} />)}</div>}<Link className="button button-outline" href="/app/boss-bucks/discounts">Open Discounts memberships</Link></section>;
}

async function FamilyFundraising({ query }: { query: Filters }) {
  const filter = fundraisingQuery(query, true);
  if (!filter) return null;
  const fundraising = await loadFundraising(filter);
  return <FundraisingConsole data={fundraising} family showParticipantBoards={false} />;
}
