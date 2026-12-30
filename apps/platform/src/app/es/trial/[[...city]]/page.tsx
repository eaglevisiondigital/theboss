import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpanishTrialPage, trialCampaigns } from "@/components/discounts/spanish-trial";
import "../trial.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ city: [] }, ...trialCampaigns.map(({ id }) => ({ city: [id] }))];
}

type TrialProps = { params: Promise<{ city?: string[] }> };

async function campaignFor({ params }: TrialProps) {
  const { city } = await params;
  if (!city?.length) return undefined;
  const campaign = trialCampaigns.find(({ id }) => id === city[0]);
  if (!campaign || city.length !== 1) notFound();
  return campaign;
}

export async function generateMetadata(props: TrialProps): Promise<Metadata> {
  const campaign = await campaignFor(props);
  const path = campaign ? `/trial/${campaign.id}` : "/trial";
  return {
    title: "Prueba gratis de Boss Bucks",
    description: "Consulta cuánto dura la prueba de Boss Bucks, cómo cancelarla y qué donación daría acceso a Premium.",
    alternates: {
      languages: { en: `https://theboss.biz${path}`, es: `https://theboss.biz/es${path}` },
    },
  };
}

export default async function TrialPage(props: TrialProps) {
  return <SpanishTrialPage campaign={await campaignFor(props)} />;
}
