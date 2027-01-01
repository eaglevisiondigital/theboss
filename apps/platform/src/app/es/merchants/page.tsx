import type { Metadata } from "next";
import { SpanishMerchantPage } from "@/components/merchants/spanish-page";
import "./merchants.css";

export const metadata: Metadata = {
  title: "Boss Bucks para comercios",
  description: "Cómo proponer un descuento para las familias de tu comunidad y solicitar que tu negocio aparezca gratis en Boss Bucks Digital.",
  alternates: {
    languages: {
      en: "https://theboss.biz/merchants",
      es: "https://theboss.biz/es/merchants",
    },
  },
};

export default SpanishMerchantPage;
