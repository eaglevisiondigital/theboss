import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { PilotNavigation } from "@/components/pilot-navigation";
import { AdminConsole } from "@/components/admin/console";
import { loadAttendance } from "@/lib/attendance/data";
import { loadVolunteers } from "@/lib/volunteers/data";
import { parseAttendanceQuery } from "@/lib/attendance/input";
import { parseVolunteerQuery } from "@/lib/volunteers/input";
import { CoordinationHub } from "@/components/coordination/hub";
import { loadGames } from "@/lib/games/data";
import { parseGameQuery } from "@/lib/games/input";
import { GameHub } from "@/components/games/hub";
import { loadEngageTeams } from "@/lib/engage-parity/data";
import { EngageTeamChooser } from "@/components/engage-parity/team-chooser";
import { followTeamsPath } from "@/lib/engage-family/contracts";
import { familyMoneyStatusPath } from "@/lib/family-hub/money-status";

export const metadata: Metadata = { title: "Home" };

export default async function AppHomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession();
  const query = await searchParams;
  const attendanceQuery = parseAttendanceQuery({ org: query.org, view: "family" })!, volunteerQuery = parseVolunteerQuery({ org: query.org, view: "family" })!;
  const gameQuery = parseGameQuery({ org: query.org, view: "all" });
  if (!attendanceQuery || !volunteerQuery || !gameQuery) return <p role="status" className="form-notice">Review the organization selection.</p>;
  const [data, attendance, volunteers, staff, games, engageTeams] = await Promise.all([
    loadAdminView("home", typeof query.org === "string" ? query.org : undefined),
    loadAttendance(attendanceQuery),
    loadVolunteers(volunteerQuery),
    loadAttendance({ ...attendanceQuery, view: "staff" }),
    loadGames(gameQuery),
    loadEngageTeams(),
  ]);
  return <>
    <AdminConsole view="home" data={data} />
    <PilotNavigation surface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} data={data} />
    <EngageTeamChooser teams={engageTeams} showSingle={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform"} />
    <Link className="button button-outline button-small" href={followTeamsPath}>Follow teams</Link>
    <Link className="button button-outline button-small" href={familyMoneyStatusPath}>Boss Bucks money status</Link>
    <CoordinationHub attendance={attendance} volunteers={volunteers} staff={staff} attendanceQuery={attendanceQuery} volunteerQuery={volunteerQuery} />
    <GameHub data={games} query={gameQuery} />
  </>;
}
