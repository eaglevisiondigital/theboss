import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PlatformLandingPage from "../src/app/page";
import { SpanishMerchantPage } from "../src/components/merchants/spanish-page";

const html = renderToStaticMarkup(createElement(SpanishMerchantPage));

test("the public landing page links to Spanish merchant information", () => {
  const home = renderToStaticMarkup(createElement(PlatformLandingPage));
  assert.match(home, /<a[^>]*lang="es"[^>]*href="\/es\/merchants">Para comercios en español<\/a>/);
  assert.match(html, /lang="es"/);
  assert.match(html, /href="#main-content">Saltar al contenido/);
  assert.match(html, /<h1[^>]*>Ofrece un descuento/);
  assert.match(html, /href="https:\/\/theboss\.biz\/merchants"[^>]*>English/);
  assert.doesNotMatch(html, /\u2014|&mdash;|&#8212;/i);
});

test("the merchant page uses the approved Boss Plus mark and four full-size examples", async () => {
  assert.match(html, /aria-label="Inicio de The Boss"[^>]*href="https:\/\/theboss\.biz"/);
  assert.match(html, /<img[^>]*src="\/brand\/boss-plus-approved\.png"/);
  assert.ok(html.includes('src="/images/approved/account-discount-bbq-exact.webp"'));
  await access("public/images/approved/account-discount-bbq-exact.webp");
  for (const name of ["sonic", "dining", "restaurants", "services"]) {
    const src = `/images/approved/merchant-deals-${name}.png`;
    await access(`public${src}`);
    assert.ok(html.includes(`<image href="${src}"`));
    assert.ok(html.includes(`<a href="${src}" target="_blank" rel="noopener noreferrer" aria-label="Ampliar imagen`));
  }
  assert.match(html, /no confirman que estas marcas participen ni que las ofertas estén disponibles/);
});

test("the Spanish sections follow the English merchant outline with concrete offer terms", () => {
  assert.match(html, /class="merchants-es"/);
  const sections = [...html.matchAll(/<section [^>]*aria-labelledby="([^"]+)"[^>]*>(.*?)<\/section>/gs)];
  assert.deepEqual(sections.map(match => match[1]), ["titulo", "aporte", "busqueda", "oferta", "pasos", "contacto"]);
  const discovery = sections[2][2], offers = sections[3][2], participation = sections[4][2];
  assert.equal(discovery.match(/<article>/g)?.length, 6);
  assert.match(discovery, /permiso para usar su ubicación y recibir avisos/);
  for (const type of ["Porcentaje", "Cantidad fija", "Dos por uno", "Algo gratis", "Precio para miembros"]) {
    assert.ok(offers.includes(`<h4>${type}</h4>`));
  }
  assert.equal(offers.match(/<li>/g)?.length, 4);
  for (const amount of [5, 30, 15]) assert.ok(offers.includes("<sup>$</sup>" + amount));
  assert.doesNotMatch(offers, /\$\d/);
  const cards = participation.match(/<article>.*?<\/article>/gs) ?? [];
  assert.equal(cards.filter(card => card.includes("<h3>")).length, 3);
  assert.equal(cards.filter(card => card.includes("<h4>")).length, 6);
});

test("discounts, fundraising and planned tools stay separate from payment and sales claims", () => {
  assert.match(html, /BOSS aún no está en funcionamiento ni procesa pagos/);
  assert.match(html, /no generan donaciones automáticas ni aumentan el saldo de Boss Bucks/);
  assert.match(html, /no garantiza visitas, ventas ni un lugar destacado/);
  assert.match(html, /Estas herramientas aún no están disponibles/);
  assert.match(html, /Las promociones no garantizan visitas ni ingresos/);
  assert.doesNotMatch(html, /<form|<input|<button|\/checkout|\/mutate/);
});

test("all local links resolve and the two inquiry links identify English destinations", () => {
  for (const [, fragment] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes(`id="${fragment}"`), fragment);
  }
  assert.match(html, /href="https:\/\/theboss\.biz\/merchant-partner" hrefLang="en"/);
  assert.match(html, /href="https:\/\/theboss\.biz\/request-information" hrefLang="en"/);
  assert.match(html, /Enviar una solicitud no publica tu anuncio ni garantiza su aprobación/);
});
