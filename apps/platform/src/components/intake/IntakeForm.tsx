"use client";

import { useRef, useState } from "react";
import { benefitsLine, sponsorTiers } from "@/lib/intake/model";
import { maxCsvBytes, maxPhotoLength, parseIntakeCsv, parseIntake } from "@/lib/intake/parse";
import styles from "./IntakeForm.module.css";

// The original file (including camera metadata) stays on this device.
async function resizePhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) return null;
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return null;
    for (const side of [1200, 960, 720, 480, 320]) {
      const scale = Math.min(1, side / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/jpeg", .82);
      if (photo.length <= maxPhotoLength) return photo;
    }
    return null;
  } finally {
    image.close();
  }
}

const names = {
  school_team: "Team name",
  church: "Church name",
  nonprofit: "Organization name",
  individual: "Fundraiser name",
};

export function IntakeForm({ organizationId, requestId }: { organizationId: string; requestId: string }) {
  const [orgType, setOrgType] = useState<keyof typeof names>("school_team");
  const [board, setBoard] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [rosterError, setRosterError] = useState("");
  const [roster, setRoster] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function choosePhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    setPhoto("");
    setPhotoError("");
    if (!file) return;
    setPending("Preparing photo…");
    try {
      const jpeg = await resizePhoto(file);
      if (!jpeg) throw new Error();
      setPhoto(jpeg);
    } catch {
      input.value = "";
      setPhotoError("Choose a JPEG, PNG or WebP photo up to 10 MB.");
    } finally {
      setPending("");
    }
  }

  async function importRoster(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setRosterError("");
    setPending("Reading roster…");
    try {
      if (file.size > maxCsvBytes) throw new Error();
      const csv = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const names = parseIntakeCsv(csv);
      if (!names) throw new Error();
      setRoster(previous => [previous.trim(), ...names].filter(Boolean).join("\n"));
    } catch {
      setRosterError("Use a UTF-8 CSV file up to 48 KB with one column called name. Include one display name per row.");
    } finally {
      input.value = "";
      setPending("");
    }
  }

  const count = roster.split("\n").filter(name => name.trim()).length;
  return (
    <form className={styles.form} method="post" action="/app/fundraising/intake/create"
      onSubmit={event => {
        if (pending || photoError || rosterError) return event.preventDefault();
        const result = parseIntake(new FormData(event.currentTarget));
        if ("error" in result) {
          event.preventDefault();
          setError(result.error);
        } else {
          setError("");
          setPending("Creating pages…");
        }
      }}>
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="requestId" value={requestId} />
      <fieldset>
        <legend><span>1</span>Fundraiser details</legend>
        <div className={styles.fields}>
          <label>Fundraiser type
            <select name="orgType" value={orgType} onChange={event => setOrgType(event.target.value as keyof typeof names)}>
              <option value="school_team">School team</option>
              <option value="church">Church</option>
              <option value="nonprofit">Nonprofit</option>
              <option value="individual">Individual fundraiser</option>
            </select>
          </label>
          <label>{names[orgType]}
            <input name="name" required maxLength={120} />
          </label>
          <label>Goal in dollars
            <input name="goal" type="number" inputMode="numeric" required min={1} max={100000000} />
          </label>
          <label>End date
            <input type="date" name="endsOn" required />
            <small>Choose a date in the next 365 days. Pages close at the end of that day in UTC.</small>
          </label>
          <label className={styles.wide}>Why are you raising money?
            <textarea name="why" required rows={3} maxLength={1200} placeholder="Tell supporters what their gift will pay for." />
          </label>
          <label className={styles.wide}>Where the money goes
            <select name="purpose">
              <option value="designated">To the stated purpose</option>
              <option value="camp">Parent and child camp fees</option>
            </select>
            <small>Camp money goes to the parent’s Boss Bucks account first, then to the organization.
              Individuals can’t take the money as cash.</small>
          </label>
          <label>Fundraiser photo (optional)
            <input type="file" ref={fileInput} accept="image/jpeg,image/png,image/webp" disabled={!!pending}
              onChange={event => void choosePhoto(event.currentTarget)} />
            <small>JPEG, PNG or WebP up to 10 MB. Use a photo you have permission to share.</small>
            {photoError && <small className={styles.error} role="alert">{photoError}</small>}
          </label>
          <input type="hidden" name="photo" value={photo} />
          <label>YouTube links (optional)
            <textarea name="youtube" rows={3} maxLength={6146} />
            <small>Add up to three video links, one per line.</small>
          </label>
          {photo && <div>
            <div className={styles.preview} role="img" aria-label="Selected photo" style={{ backgroundImage: `url(${photo})` }} />
            <button className="button button-outline button-small" type="button" onClick={() => {
              if (fileInput.current) fileInput.current.value = "";
              setPhoto("");
            }}>Remove photo</button>
          </div>}
        </div>
      </fieldset>
      <fieldset>
        <legend><span>2</span>{orgType === "individual" ? "Participant" : "Roster"}</legend>
        <div className={styles.fields}>
          <label>Add names from a CSV file
            <input type="file" accept=".csv,text/csv" disabled={!!pending}
              onChange={event => void importRoster(event.currentTarget)} />
            <small>Use one column called name. We’ll add each row to the list for you to review.</small>
            {rosterError && <small className={styles.error} role="alert">{rosterError}</small>}
          </label>
          <label>Display names
            <textarea name="roster" rows={5} required value={roster} onChange={event => setRoster(event.target.value)} />
            <small>Type one name per line, up to 200 names. Use only names you have permission to publish.</small>
          </label>
          <p className={styles.hint} aria-live="polite">{count} participant {count === 1 ? "page" : "pages"}</p>
        </div>
      </fieldset>
      <fieldset>
        <legend><span>3</span>Ways to give</legend>
        <div className={styles.fields}>
          <label className={styles.wide}>Support amounts in dollars
            <input name="support" defaultValue="10, 25, 50, 100" required maxLength={100} />
            <small>Separate up to 12 whole dollar amounts with commas.</small>
            <small>{benefitsLine}</small>
          </label>
          <div className={styles.wide}>
            <strong>Sponsor tiers</strong>
            <ul className={styles.tiers}>
              {sponsorTiers.map(({ tier, amount }) => <li key={tier}>{tier}<strong>${amount.toLocaleString("en-US")}</strong></li>)}
            </ul>
            <p className={styles.hint}>{benefitsLine}</p>
          </div>
          <label className={`${styles.check} ${styles.wide}`}>
            <input type="checkbox" name="board" checked={board} onChange={event => setBoard(event.target.checked)} />
            Show a Money Board starting at $10
          </label>
          {board && <>
            <label>Number of tiles
              <input type="number" name="count" min={3} max={120} defaultValue={30} required inputMode="numeric" />
            </label>
            <label>Increase per tile in dollars
              <input type="number" name="step" min={1} max={100} defaultValue={5} required inputMode="numeric" />
            </label>
            <p className={`${styles.hint} ${styles.wide}`}>{benefitsLine}</p>
          </>}
        </div>
      </fieldset>
      {(photoError || rosterError) && <div className={styles.error}>
        <p>A file couldn’t be added. Choose a different file or check the details above before continuing.</p>
        <button className="button button-outline" type="button" onClick={() => {
          setPhotoError("");
          setRosterError("");
        }}>Continue without the failed upload</button>
      </div>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.submit}>
        <p role="status" className={styles.hint}>{pending || "Preview only. These pages can’t collect payments."}</p>
        <button type="submit" className="button button-primary" disabled={!!pending || !!photoError || !!rosterError}>Create pages</button>
      </div>
    </form>
  );
}
