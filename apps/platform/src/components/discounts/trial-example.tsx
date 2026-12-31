"use client";

import { useRef, useState } from "react";

export function TrialExample({ days, example }: { days?: 30 | 60 | 90; example?: string }) {
  const [stage, setStage] = useState<"details" | "review" | "cancelled">("details");
  const [recipient, setRecipient] = useState("");
  const [email, setEmail] = useState(false);
  const [text, setText] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const duration = days ? ` de ${days} días` : "";

  function changeStage(next: typeof stage) {
    setStage(next);
    if (next === "cancelled") {
      setEmail(false);
      setText(false);
    }
    if (next === "details") setRecipient("");
    heading.current?.focus();
  }

  return (
    <section className="trial-panel" aria-labelledby="datos">
      <h2 id="datos" tabIndex={-1} ref={heading} aria-live="polite">
        {stage === "details" ? "Tus datos" : stage === "review" ? `Así sería tu prueba${duration}` : "Prueba de ejemplo cancelada"}
      </h2>
      {stage === "details" && <>
        <p>Usarías la misma cuenta de BOSS para la prueba y para Premium.</p>
        <p className="trial-hint">Usa solo datos de ejemplo. Esta demostración no guarda tus datos ni activa una membresía.</p>
        {/* Contact fields deliberately have no name. They never become submission data. */}
        <form autoComplete="off" onSubmit={event => { event.preventDefault(); changeStage("review"); }}>
          <div className="trial-pair">
            <label>Nombre<input required maxLength={80} defaultValue="Ana" /></label>
            <label>Apellido<input required maxLength={80} defaultValue="Luna" /></label>
            <label>Correo electrónico<input required type="email" maxLength={254} defaultValue="ana@example.invalid" /></label>
            <label>Celular<input required type="tel" maxLength={32} defaultValue="512-555-0101" /></label>
            <label>Código postal
              <input required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} title="Escribe los cinco dígitos del código postal" defaultValue={example?.split(" ")[0] ?? "78701"} />
            </label>
            <label>Equipo u organización
              <select required value={recipient}
                onInvalid={event => event.currentTarget.setCustomValidity("Elige un equipo o una organización.")}
                onChange={event => {
                  event.currentTarget.setCustomValidity("");
                  setRecipient(event.currentTarget.value);
                }}
              >
                <option value="" disabled>Elige a quién apoyar</option>
                <option>Owls Basketball</option>
                <option>Hawks Soccer</option>
                <option>Lake District</option>
              </select>
            </label>
          </div>
          <label>Dirección completa (opcional)<input maxLength={240} aria-describedby="direccion" /></label>
          <p className="trial-hint" id="direccion">El código postal serviría para buscar ofertas en tu zona. Con tu dirección, la búsqueda sería más precisa.</p>
          <details>
            <summary>Códigos postales y dirección de ejemplo</summary>
            {example ? <p>{example}</p> : <>
            <p>78701 · Austin, TX</p>
            <p>75201 · Dallas, TX</p>
            <p>100 Sample Street, Austin, TX 78701</p>
            </>}
          </details>
          <fieldset>
            <legend>Avisos de ofertas cercanas</legend>
            <p className="trial-hint">Elige cómo recibir avisos de nuevas ofertas en un radio de 30 millas de tu casa. Puedes dejar ambas opciones desactivadas.</p>
            <div className="trial-pair">
              <label>Correo electrónico<input type="checkbox" role="switch" checked={email} onChange={event => setEmail(event.currentTarget.checked)} /></label>
              <label>Mensaje de texto<input type="checkbox" role="switch" checked={text} onChange={event => setText(event.currentTarget.checked)} /></label>
            </div>
          </fieldset>
          <button type="submit">Ver cómo sería mi prueba{duration}</button>
        </form>
      </>}
      {stage === "review" && <>
        <p>En este ejemplo apoyarías a <strong>{recipient}</strong>.</p>
        <p>{email && text ? "Elegiste avisos por correo y mensaje de texto." : email ? "Elegiste avisos por correo." : text ? "Elegiste avisos por mensaje de texto." : "No elegiste recibir avisos."}</p>
        <p>Al cancelar, la prueba terminaría de inmediato y se desactivarían los avisos. Conservarías tu cuenta de BOSS.</p>
        <details>
          <summary>Cancelar la prueba de ejemplo</summary>
          <button type="button" onClick={() => changeStage("cancelled")}>Confirmar cancelación</button>
        </details>
      </>}
      {stage === "cancelled" && <>
        <p>En este ejemplo, la prueba terminó y los avisos quedaron desactivados. Tu cuenta de BOSS no cambió.</p>
        <button type="button" onClick={() => changeStage("details")}>Volver al ejemplo</button>
      </>}
    </section>
  );
}
