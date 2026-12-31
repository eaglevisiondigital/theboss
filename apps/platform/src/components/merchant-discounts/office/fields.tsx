"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { offerTypes, type Deal, type Location, type OfferType } from "@/lib/merchant-discounts/contracts";
import styles from "./office.module.css";

export function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button className="button button-primary" disabled={pending} type="submit">
    {pending ? "Saving…" : children}
  </button>;
}

// Downsize before sending so even the combined intake stays within the server action limit.
async function prepareImage(file: File, kind: "logo" | "photo") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20_000_000) return;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const maxBytes = kind === "logo" ? 74_000 : 185_000;
  try {
    if (!context) return;
    let scale = Math.min(1, (kind === "logo" ? 512 : 1440) / Math.max(bitmap.width, bitmap.height));
    for (let step = 0; step < 5; step++, scale *= 0.75) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.85));
      if (blob && blob.size <= maxBytes && blob.type === "image/webp") {
        return { canvas, image: new File([blob], kind + ".webp", { type: blob.type }) };
      }
    }
  } finally {
    bitmap.close();
  }
}

export function ImageInput({ kind, required }: { kind: "logo" | "photo"; required: boolean }) {
  const [status, setStatus] = useState("");
  const preview = useRef<HTMLCanvasElement>(null);
  async function read(input: HTMLInputElement) {
    const file = input.files?.[0];
    const target = preview.current;
    if (target) target.hidden = true;
    const pending = file ? "Please wait for the image." : "";
    input.setCustomValidity(pending);
    setStatus(pending);
    if (!file) return;
    const result = await prepareImage(file, kind).catch(() => undefined);
    if (input.files?.[0] !== file) return;
    if (!result) {
      const error = "Choose a JPEG, PNG or WebP up to 20 MB. Your browser needs to support WebP export.";
      input.setCustomValidity(error);
      setStatus(error);
      return;
    }
    const transfer = new DataTransfer();
    transfer.items.add(result.image);
    input.files = transfer.files;
    input.setCustomValidity("");
    if (target) {
      target.width = result.canvas.width;
      target.height = result.canvas.height;
      target.getContext("2d")?.drawImage(result.canvas, 0, 0);
      target.hidden = false;
    }
    setStatus("Image ready");
  }

  return <label className={styles.full}>
    {kind === "logo" ? "Business logo" : "Food or product photo"}
    <input type="file" name={kind} accept="image/jpeg,image/png,image/webp" required={required}
      onChange={event => void read(event.currentTarget)} />
    <canvas hidden ref={preview} aria-label="Selected image" />
    <small role="status">{status || (required ? "JPEG, PNG or WebP up to 20 MB." : "Leave blank to keep the current image.")}</small>
  </label>;
}

export function LocationChoices({ locations, selected, variants }: {
  locations: Pick<Location, "id" | "name" | "city">[]; selected?: string[]; variants?: Record<string, string>;
}) {
  const [chosen, setChosen] = useState(() => locations.filter(location =>
    selected ? selected.includes(location.id) : locations.length === 1
  ).map(location => location.id));
  return <fieldset className={styles.full}>
    <legend>Where members can redeem this offer</legend>
    {locations.map(({ id, name, city }, index) => <div key={id}>
      <label className={styles.check}>
        <input type="checkbox" name="location_ids" value={id} checked={chosen.includes(id)}
          required={index === 0 && !chosen.length} disabled={chosen.length >= 100 && !chosen.includes(id)}
          onChange={event => setChosen(event.target.checked ? [...chosen, id] : chosen.filter(value => value !== id))} />
        {name} · {city}
      </label>
      {chosen.includes(id) && <label>Coupon wording for {name} only (optional)
        <textarea name={"variant." + id} rows={2} maxLength={500} defaultValue={variants?.[id]} />
      </label>}
    </div>)}
    {locations.length > 1 && <small>Choose {locations.length > 100 ? "1 to 100 locations" : "at least one location"}.</small>}
  </fieldset>;
}

export function MemberLimits({ daily, total }: { daily?: number | null; total?: number | null }) {
  const [all, setAll] = useState(total?.toString() ?? "");
  return <>
    <label>Daily uses per member (optional)
      <input name="daily_limit" type="number" min="1" max={all || 2147483647} defaultValue={daily ?? ""} />
    </label>
    <label>Total uses per member (optional)
      <input name="total_limit" type="number" min="1" max="2147483647" value={all} onChange={e => setAll(e.target.value)} />
    </label>
  </>;
}

const offerLabels: Record<OfferType, string> = {
  percentage_off: "Percentage off",
  fixed_amount_off: "Dollar amount off",
  buy_one: "Buy one, get one free",
  buy_two: "Buy two, get one free",
  free_item: "Free item with purchase",
  other: "Other, in your own words",
};

type Terms = Pick<Deal, "offer_type" | "discount_bps" | "maximum_minor" | "amount_minor" | "minimum_minor">;

function Amount({ name, label, value, required = false }: {
  name: string; label: string; value?: number | null; required?: boolean;
}) {
  return <label>{label}
    <input name={name} type="number" min="0.01" step="0.01" max={name === "percentage" ? 100 : 10_000_000}
      inputMode="decimal" required={required} defaultValue={value ? value / 100 : ""} />
  </label>;
}

export function TermsFields({ terms }: { terms?: Terms }) {
  const [type, setType] = useState(terms?.offer_type ?? "percentage_off");
  return <>
    <label className={styles.full}>Offer type
      <select name="offer_type" value={type} onChange={event => setType(event.target.value as OfferType)}>
        {offerTypes.map(key => <option key={key} value={key}>{offerLabels[key]}</option>)}
      </select>
    </label>
    {type === "percentage_off" && <>
      <Amount name="percentage" label="Percent off (%)" value={terms?.discount_bps} required />
      <Amount name="max_discount" label="Maximum discount ($, optional)" value={terms?.maximum_minor} />
    </>}
    {type === "fixed_amount_off" && <>
      <Amount name="amount" label="Amount off ($)" value={terms?.amount_minor} required />
      <Amount name="minimum" label="Minimum spend ($, optional)" value={terms?.minimum_minor} />
    </>}
  </>;
}

function utc(value?: string) {
  return value ? new Date(value).toISOString().slice(0, 16) : "";
}

export function WindowFields({ start, end, until }: { start?: string; end?: string; until: string }) {
  const [from, setFrom] = useState(utc(start));
  const [to, setTo] = useState(utc(end));
  function duration(days: number | "month") {
    const date = from ? new Date(from + "Z") : new Date();
    if (days === "month") {
      const day = date.getUTCDate();
      date.setUTCMonth(date.getUTCMonth() + 2, 0);
      date.setUTCDate(Math.min(day, date.getUTCDate()));
    } else {
      date.setUTCDate(date.getUTCDate() + days);
    }
    setTo(utc(date.toISOString()));
  }

  return <>
    <label>Starts (UTC)
      <input type="datetime-local" name={start && from === utc(start) ? undefined : "starts_at"}
        required={!!start} max={utc(until)} value={from} onChange={e => setFrom(e.target.value)} />
      {!start && <small>Leave blank to start now.</small>}
    </label>
    <label>Ends (UTC)
      <input type="datetime-local" name={end && to === utc(end) ? undefined : "ends_at"}
        required={!!end} min={from} max={utc(until)} value={to} onChange={e => setTo(e.target.value)} />
      {!end && <small>Leave blank to end with the standing offer.</small>}
    </label>
    <div className={styles.shortcuts}>
      <strong>Set the end date</strong>
      <button type="button" onClick={() => duration(1)}>1 day</button>
      <button type="button" onClick={() => duration(7)}>1 week</button>
      <button type="button" onClick={() => duration(14)}>2 weeks</button>
      <button type="button" onClick={() => duration("month")}>1 month</button>
    </div>
  </>;
}
