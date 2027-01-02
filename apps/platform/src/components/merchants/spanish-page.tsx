import { copy as offerCopy } from "../member/format";
import Image from "next/image";
import { Brand } from "@/components/brand";

const merchantInquiry = "https://theboss.biz/merchant-partner";
const information = "https://theboss.biz/request-information";

type Card = [title: string, copy: string];

const discovery: Card[] = [
  ["Cerca de casa", "Los miembros podrían buscar ofertas cerca de su casa, del trabajo o de donde estén en ese momento."],
  ["De viaje", "Una familia que viaje a un torneo podría buscar descuentos en otra ciudad, según la cobertura de su membresía y los locales que participen."],
  ["Al pasar por tu local", "La aplicación podría avisarles de tu oferta cuando estén cerca, solo si dan permiso para usar su ubicación y recibir avisos."],
  ["En el mapa", "Desde la dirección de tu negocio podrían abrir el mapa y ver cómo llegar."],
  ["En tu sitio web", "Podrías incluir un enlace a tu menú, a tus reservas o a tu página de pedidos."],
  ["En la próxima visita", "Tú decidirías en qué locales y para qué compras se podría usar el descuento, y con qué frecuencia."],
];

const offers = [
  ["%", "Porcentaje", "10 % de descuento en el almuerzo."],
  ["$", "Cantidad fija", "$5 de descuento en compras de $30 o más."],
  ["2", "Dos por uno", "Compra un café y llévate otro gratis."],
  ["+", "Algo gratis", "Una bebida gratis con tu comida."],
  ["★", "Precio para miembros", "Corte de pelo a $15 para miembros de Boss Bucks."],
];

// These crops match the phone frames in the approved English merchant artwork.
const examples = [
  { file: "merchant-deals-sonic.png", title: "Comida rápida", copy: "Un dos por uno o un extra con tu pedido.", x: 140, y: 6, width: 744, height: 1503, radius: 128 },
  { file: "merchant-deals-dining.png", title: "Comidas en familia", copy: "Un descuento en la cuenta o un menú a precio especial.", x: 144, y: 10, width: 733, height: 1464, radius: 128 },
  { file: "merchant-deals-restaurants.png", title: "Restaurantes", copy: "Un plato de cortesía o un porcentaje de descuento.", x: 130, y: 10, width: 762, height: 1489, radius: 132 },
  { file: "merchant-deals-services.png", title: "Servicios", copy: "Descuentos en talleres, servicios para el hogar y salones de belleza.", x: 130, y: 10, width: 762, height: 1489, radius: 132 },
];

const steps: Card[] = [
  ["Cuéntanos sobre tu negocio", "Indica a qué te dedicas, dónde están tus locales y qué descuento tienes en mente. Puedes solicitar que tu negocio aparezca gratis en Boss Bucks Digital."],
  ["Revisamos tu propuesta", "Nuestro equipo revisaría contigo los datos del negocio, los locales que participarían y las condiciones de la oferta."],
  ["Prepara a tu personal", "Si se aprueba tu propuesta, acordaríamos cuándo publicar la oferta y cómo enseñar a tu personal a reconocerla y aplicar el descuento."],
];

const tools: Card[] = [
  ["Tarjeta física o digital", "Elegir si tu descuento se ofrece en la aplicación, en las tarjetas físicas de las campañas o en ambas."],
  ["Varias ofertas", "Añadir otros descuentos y fijar condiciones distintas para cada uno."],
  ["Ofertas por local", "Decidir qué oferta aceptar en cada sucursal y actualizar sus datos."],
  ["Avisos en días de poca venta", "Enviar una promoción para ese día a quienes hayan aceptado recibir avisos."],
  ["Promociones especiales", "Proponer una oferta por tiempo limitado para que aparezca en Boss Bucks."],
  ["Datos de tu negocio", "Registrar tu negocio, actualizar tu perfil y enviar tus ofertas a revisión desde un mismo lugar."],
];

function MerchantBrand() {
  return <Brand href="https://theboss.biz" previewSurface="bossplus" homeLabel="Inicio de The Boss" />;
}

function OfferExamples() {
  return (
    <div className="appShowcase" id="ejemplos">
      <div className="showcaseHeading">
        <p className="eyebrow">Boss Bucks Digital</p>
        <h2>Así se verían <em>las ofertas</em></h2>
        <p>Estas pantallas de ejemplo están en inglés. Puedes abrir cada imagen para verla en detalle.</p>
      </div>
      <div className="mockupGrid">
        {examples.map(({ file, title, copy, x, y, width, height, radius }, index) => {
          const src = `/images/approved/${file}`;
          const frame = `merchant-phone-${index}`;
          return (
            <figure key={file}>
              <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`Ampliar imagen de ${title.toLowerCase()} en otra pestaña`}>
                <svg viewBox="115 0 794 1536" aria-hidden="true">
                  <defs><clipPath id={frame}><rect x={x} y={y} width={width} height={height} rx={radius} /></clipPath></defs>
                  <image href={src} width="1024" height="1536" clipPath={`url(#${frame})`} />
                </svg>
                <span>Ampliar imagen <span aria-hidden="true">↗</span></span>
              </a>
              <figcaption><h3>{title}</h3><p>{copy}</p></figcaption>
            </figure>
          );
        })}
      </div>
      <p className="note">Las imágenes no confirman que estas marcas participen ni que las ofertas estén disponibles.</p>
    </div>
  );
}

function NumberedCards({ items, heading: Heading = "h3" }: { items: Card[]; heading?: "h3" | "h4" }) {
  return (
    <div className="cards">
      {items.map(([title, copy], index) => (
        <article key={title}>
          <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <Heading>{title}</Heading>
          <p>{copy}</p>
        </article>
      ))}
    </div>
  );
}

export function SpanishMerchantPage() {
  return (
    <div lang="es" className="merchants-es">
      <a className="skip-link" href="#main-content">Saltar al contenido</a>
      <header>
        <MerchantBrand />
        <nav aria-label="Navegación principal">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#ejemplos">Ejemplos</a>
          <a href="https://theboss.biz/merchants" lang="en" hrefLang="en">English</a>
        </nav>
        <a className="primary" href="#participar">Cómo participar <span aria-hidden="true">›</span></a>
      </header>

      <main id="main-content">
        <section className="hero" aria-labelledby="titulo">
          <div className="heroCopy">
            <p className="eyebrow">Boss Bucks Digital · Para comercios</p>
            <h1 id="titulo">Ofrece un descuento. <em>Apoya a tu comunidad.</em></h1>
            <p>Tú eliges qué descuento ofrecer y en qué locales. Las familias que apoyen una campaña de recaudación podrían ahorrar al comprar en tu negocio.</p>
            <div className="actions">
              <a className="primary" href="#solicitud">Solicitar anuncio gratis <span aria-hidden="true">→</span></a>
              <a className="secondary" href="#como-funciona">Cómo funciona</a>
            </div>
            <p className="heroNote">Cada oferta requiere revisión y aprobación. BOSS aún no está en funcionamiento ni procesa pagos.</p>
          </div>
          <figure className="heroVisual">
            <Image src="/images/approved/account-discount-bbq-exact.webp" alt="Una clienta muestra un descuento de Boss Bucks en su teléfono" width={4608} height={3072} unoptimized preload />
            <figcaption><span>Ejemplo en un restaurante</span>El cliente muestra la oferta en caja.</figcaption>
          </figure>
        </section>

        <section id="como-funciona" className="impact" aria-labelledby="aporte">
          <div>
            <p className="eyebrow">Cómo funciona</p>
            <h2 id="aporte">¿Qué aporta <em>tu negocio?</em></h2>
          </div>
          <div>
            <p>Los equipos y las organizaciones podrían ofrecer membresías de Boss Bucks en campañas aprobadas para recaudar fondos. Las familias que compren una membresía podrían usar tu descuento incluso después de la campaña.</p>
            <p>Con lo recaudado, los equipos podrían cubrir gastos como inscripciones, campamentos, equipo deportivo y viajes autorizados.</p>
            <p className="note">Tu aporte es el descuento que te comprometes a respetar. Las compras en tu negocio no generan donaciones automáticas ni aumentan el saldo de Boss Bucks de las familias.</p>
          </div>
        </section>

        <section className="discovery" aria-labelledby="busqueda">
          <div className="sectionHeading">
            <div>
              <p className="eyebrow">En tu zona y de viaje</p>
              <h2 id="busqueda">Cómo encontrarían <em>tu negocio</em></h2>
            </div>
            <p>Estamos preparando una forma de buscar ofertas en la zona y en otras partes del país. Esto es lo que podrían hacer los miembros de Boss Bucks.</p>
          </div>
          <NumberedCards items={discovery} />
          <p className="note">Las búsquedas, los mapas, los avisos por ubicación y los anuncios están previstos. Su disponibilidad dependerá de la zona, el programa y la etapa de lanzamiento. Aparecer en la aplicación no garantiza visitas, ventas ni un lugar destacado.</p>
        </section>

        <section className="offer" aria-labelledby="oferta">
          <div>
            <p className="eyebrow">Condiciones de la oferta</p>
            <h2 id="oferta">¿Qué descuento <em>te conviene ofrecer?</em></h2>
            <p>Elige una oferta que tu personal pueda explicar y aplicar en caja. Si solo vale los martes o hay que gastar un mínimo, dilo desde el principio.</p>
            <a className="primary" href="#participar">Cómo proponer una oferta <span aria-hidden="true">→</span></a>
          </div>
          <div className="offerPanel">
            <div className="offerPanelHeader">
              <p className="eyebrow">Ejemplos</p>
              <h3>Cinco tipos de oferta</h3>
              <p>Tú decides cuánto descontar y en qué compras.</p>
            </div>
            <div className="offerPanelBody">
              <div className="offerTypes">
                {offers.map(([symbol, title, copy]) => (
                  <div key={title}>
                    <span aria-hidden="true">{symbol}</span>
                    <div><h4>{title}</h4><p>{offerCopy(copy)}</p></div>
                  </div>
                ))}
              </div>
              <div className="offerChecklist">
                <h4>Qué incluir en tu propuesta</h4>
                <ul>
                  <li>Cuánto ahorra el cliente y en qué compras.</li>
                  <li>En qué locales se acepta la oferta.</li>
                  <li>Qué se excluye, cuándo se puede usar y cuántas veces.</li>
                  <li>Qué debe mostrar el cliente para recibir el descuento.</li>
                </ul>
              </div>
              <p className="note">Revisaríamos tu propuesta contigo para asegurarnos de que se entienda y cumpla los requisitos del programa.</p>
            </div>
          </div>
          <OfferExamples />
        </section>

        <section className="join" id="participar" aria-labelledby="pasos">
          <div className="sectionHeading">
            <div>
              <p className="eyebrow">Uno o varios locales</p>
              <h2 id="pasos">Cómo solicitar <em>un anuncio gratis</em></h2>
            </div>
            <p>Puedes proponer una oferta para una tienda, un restaurante, un servicio o una actividad familiar, tanto si tienes un solo local como si tienes sucursales en todo el país.</p>
          </div>
          <NumberedCards items={steps} />
          <div className="future">
            <div className="sectionHeading">
              <div>
                <p className="eyebrow">Herramientas previstas</p>
                <h3>Tu panel para gestionar <em>ofertas y locales</em></h3>
              </div>
              <p>Estas herramientas aún no están disponibles. Esto es lo que podrías hacer desde el panel.</p>
            </div>
            <NumberedCards items={tools} heading="h4" />
            <div className="futureNext">
              <div><h4>¿Ya tienes una oferta en mente?</h4><p>Puedes consultar con el equipo de Boss Bucks mientras se prepara el panel.</p></div>
              <a className="primary" href="#solicitud">Consultar sobre mi oferta <span aria-hidden="true">→</span></a>
            </div>
            <p className="note">Las tarjetas físicas y las ofertas dependerán de la disponibilidad del programa y de su aprobación. Solo se enviarían avisos con permiso. Las promociones no garantizan visitas ni ingresos.</p>
          </div>
        </section>

        <section id="solicitud" className="closing" aria-labelledby="contacto">
          <p className="eyebrow">Boss Bucks Digital</p>
          <h2 id="contacto">Cuéntanos <em>qué quieres ofrecer</em></h2>
          <p>Solicita un anuncio gratis para tu negocio o envíanos una pregunta. Los dos formularios de theboss.biz están en inglés.</p>
          <div className="actions">
            <a className="primary" href={merchantInquiry} hrefLang="en">Solicitar anuncio gratis <span aria-hidden="true">→</span></a>
            <a className="secondary" href={information} hrefLang="en">Hacer una pregunta</a>
          </div>
          <p className="heroNote">Enviar una solicitud no publica tu anuncio ni garantiza su aprobación.</p>
        </section>
      </main>

      <footer>
        <MerchantBrand />
        <a href="https://theboss.biz">theboss.biz</a>
        <a href="#main-content">Volver arriba <span aria-hidden="true">↑</span></a>
      </footer>
    </div>
  );
}
