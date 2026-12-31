import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PlatformLandingPage from "../src/app/page";
import { SpanishTrialPage, trialCampaigns } from "../src/components/discounts/spanish-trial";

const html = renderToStaticMarkup(createElement(SpanishTrialPage));

test("members can find the Spanish trial and switch to English", () => {
  const home = renderToStaticMarkup(createElement(PlatformLandingPage));
  assert.match(home, /href="\/es\/trial">Prueba de Boss Bucks en español/);
  assert.match(html, /lang="es"/);
  assert.match(html, /href="#main-content">Saltar al contenido/);
  assert.match(html, /<main id="main-content">/);
  assert.match(html, /href="https:\/\/theboss\.biz\/trial" lang="en" hrefLang="en">English/);
  assert.doesNotMatch(html, /\u2014|&mdash;|&#8212;/i);
});

test("the member preview keeps the approved team photo, Boss Plus mark and signup layout", async () => {
  const photo = await readFile("public/images/approved/hero-team-single-b.webp");
  assert.equal(createHash("sha256").update(photo).digest("hex"),
    "a83769bc67976b5657cb8db5f59c66c9650296427bd4fb89a2d968ea61a137e8");
  const css = await readFile("src/app/es/trial/trial.css", "utf8");
  assert.match(css, /url\("\/images\/approved\/hero-team-single-b\.webp"\)/);
  assert.match(html, /src="\/brand\/boss-plus-approved\.png"/);
  assert.match(html, /<h1[^>]*>Prueba gratis de .*Tus datos.*<form.*<aside.*Cómo obtener Premium/s);
});

test("the city campaign fixes the trial length and survives the language switch", () => {
  assert.match(html, /campaña de tu ciudad determina si la prueba dura 30, 60 o 90 días/);
  const expected = { austin: 30, "round-rock": 60, dallas: 90, manhattan: 60, pensacola: 30,
    navarre: 60, "fort-walton-beach": 90, destin: 30, niceville: 60 };
  assert.equal(trialCampaigns.length, Object.keys(expected).length);
  for (const campaign of trialCampaigns) {
    const page = renderToStaticMarkup(createElement(SpanishTrialPage, { campaign }));
    assert.ok(page.includes(`<em>${expected[campaign.id]} días</em>`));
    assert.ok(page.includes(`La campaña de ${campaign.city} fija la duración`));
    assert.ok(page.includes(`href="https://theboss.biz/trial/${campaign.id}"`));
    assert.equal(page.match(/<select/g)?.length, 1);
    assert.doesNotMatch(page, /<option[^>]*>[^<]*días|type="radio"/);
  }
});

test("the free trial can be cancelled anytime and needs no donation or card", () => {
  assert.match(html, /Puedes cancelar la prueba en cualquier momento/);
  assert.match(html, /No necesitas tarjeta. Donar es opcional/);
  assert.match(html, /misma cuenta de BOSS para la prueba y para Premium/);
});

test("Premium requires one qualifying donation and runs from that gift", () => {
  assert.match(html, /una sola donación de \$25 o más<\/strong> al equipo o a la organización que elegiste/);
  assert.match(html, /El plazo termina cuando se cumple un año desde el inicio de la prueba/);
  assert.match(html, /Las donaciones pequeñas no se suman/);
  assert.match(html, /un año completo<\/strong> desde la primera donación que cumpla los requisitos/);
  assert.doesNotMatch(html, /más de \$25/);
});

test("the form keeps contact, recipient and ZIP fields separate from optional address and alerts", () => {
  for (const field of ["Nombre", "Apellido", "Correo electrónico", "Celular", "Código postal", "Equipo u organización"]) {
    assert.match(html, new RegExp(`<label>${field}<(?:input|select)[^>]*required`));
  }
  assert.match(html, /Dirección completa \(opcional\)<input[^>]*aria-describedby="direccion"/);
  assert.match(html, /30 millas/);
  assert.equal(html.match(/role="switch"/g)?.length, 2);
  assert.doesNotMatch(html, /checked=|<fieldset[^>]*disabled/);
});

test("the preview cannot submit personal data or request a payment", () => {
  assert.match(html, /no guarda tus datos ni activa una membresía/);
  assert.match(html, /BOSS aún no está en funcionamiento ni procesa pagos/);
  assert.match(html, /No se envían correos ni mensajes de texto/);
  assert.doesNotMatch(html, /<(form|button|input|select)[^>]* (name|action|formAction)=|\/checkout|\/auth\/|\/mutate/i);
});

test("all campaign examples are reachable and show local ZIP guidance when available", () => {
  for (const campaign of trialCampaigns) {
    assert.ok(html.includes(`href="/es/trial/${campaign.id}"`));
    const page = renderToStaticMarkup(createElement(SpanishTrialPage, { campaign }));
    assert.match(page, /href="\/es\/trial">Ver todas las ciudades/);
    if (campaign.id === "fort-walton-beach") {
      assert.match(page, /32548 · Fort Walton Beach/);
      assert.doesNotMatch(page, /78701/);
    }
  }
});
