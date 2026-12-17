import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FanExperience, fanPath, parseFanSelection } from "@/components/games/fan-experience";
import { requireSession } from "@/lib/auth/session";
import { loadGames } from "@/lib/games/data";

export const metadata: Metadata = { title: "Fan Experience" };
export const dynamic = "force-dynamic";

export default async function FanPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE !== "platform") notFound();
  await requireSession(fanPath);
  const selection = parseFanSelection(await searchParams);
  if (!selection) notFound();
  // Read the signed user's schedule only. A fan detail never requests a private game console.
  const data = selection.query ? await loadGames(selection.query) : undefined;
  return <FanExperience selection={selection} data={data} />;
}
