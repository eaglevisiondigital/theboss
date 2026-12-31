import Link from "next/link";
import { Brand } from "@/components/brand";
import { TrialExample } from "./trial-example";

// The English member preview uses these campaign fixtures. Members cannot change the term.
export const trialCampaigns = [
  { id: "austin", city: "Austin", days: 30 },
  { id: "round-rock", city: "Round Rock", days: 60 },
  { id: "dallas", city: "Dallas", days: 90 },
  { id: "manhattan", city: "Manhattan, KS", days: 60 },
  { id: "pensacola", city: "Pensacola", days: 30 },
  { id: "navarre", city: "Navarre", days: 60 },
  { id: "fort-walton-beach", city: "Fort Walton Beach", days: 90 },
  { id: "destin", city: "Destin", days: 30 },
  { id: "niceville", city: "Niceville", days: 60 },
] as const;

// ZIP examples follow the member TEST fixtures. Round Rock uses the
// original back-office campaign without a dedicated member ZIP fixture.
const examples: Record<string, string> = {
  "austin": "78701 · Austin",
  "dallas": "75201 · Dallas",
  "manhattan": "66502 · Manhattan, KS",
  "pensacola": "32502 · Pensacola",
  "navarre": "32566 · Navarre",
  "fort-walton-beach": "32548 · Fort Walton Beach",
  "destin": "32541 · Destin",
  "niceville": "32578 · Niceville",
};

type Campaign = typeof trialCampaigns[number];

export function SpanishTrialPage({ campaign }: { campaign?: Campaign }) {
  const englishUrl = campaign ? `https://theboss.biz/trial/${campaign.id}` : "https://theboss.biz/trial";
  return (
    <div className="trial-es" lang="es">
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <header>
        <Brand href="https://theboss.biz" previewSurface="bossplus" homeLabel="Inicio de The Boss" />
        <nav aria-label="Navegación principal">
          <a href="#premium">Cómo obtener Premium</a>
          <a href={englishUrl} lang="en" hrefLang="en">English</a>
        </nav>
      </header>

      <main id="main-content">
        <section className="trial-intro" aria-labelledby="titulo">
          <p className="eyebrow">Boss Bucks Discounts · {campaign?.city ?? "Para miembros"}</p>
          <h1 id="titulo">Prueba gratis de <em>{campaign ? `${campaign.days} días` : "Boss Bucks"}</em></h1>
          <p>{campaign
            ? `La campaña de ${campaign.city} fija la duración de tu prueba.`
            : "La campaña de tu ciudad determina si la prueba dura 30, 60 o 90 días."} Elige el equipo o la organización que quieres apoyar.</p>
          <p><strong>Puedes cancelar la prueba en cualquier momento.</strong> No necesitas tarjeta. Donar es opcional.</p>
        </section>

        <nav className="trial-cities" aria-label="Campañas de ejemplo">
          {campaign ? <Link href="/es/trial">Ver todas las ciudades</Link> :
            trialCampaigns.map(row => <Link key={row.id} href={`/es/trial/${row.id}`}>{row.city} · {row.days} días</Link>)}
        </nav>
        <div className="trial-layout">
          <TrialExample key={campaign?.id} days={campaign?.days} example={campaign && examples[campaign.id]} />
          <aside className="trial-panel" id="premium" aria-labelledby="membresia">
            <div>
              <p className="eyebrow">Tu membresía</p>
              <h2 id="membresia">Cómo obtener Premium</h2>
            </div>
            <p>Durante la prueba podrías ver ofertas cerca de ti. Con Premium podrías usar los códigos de descuento en las zonas que cubra tu membresía.</p>
            <p>Para obtener Premium, tendrías que hacer <strong>una sola donación de $25 o más</strong> al equipo o a la organización que elegiste. El plazo termina cuando se cumple un año desde el inicio de la prueba.</p>
            <p>Las donaciones pequeñas no se suman. Premium duraría <strong>un año completo</strong> desde la primera donación que cumpla los requisitos.</p>
            <p className="trial-notice">Esta página es una demostración. BOSS aún no está en funcionamiento ni procesa pagos.</p>
          </aside>
        </div>
        <footer>
          <span>Datos de ejemplo. No se envían correos ni mensajes de texto.</span>
          <a href="https://theboss.biz">theboss.biz</a>
        </footer>
      </main>
    </div>
  );
}
