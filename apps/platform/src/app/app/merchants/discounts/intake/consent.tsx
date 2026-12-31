import type { Consent } from "@/lib/merchant-discounts/consent";
import { decideConsent } from "../actions";
import styles from "../discounts.module.css";

export function ConsentReview({ intake, consent }: { intake: string; consent: Consent }) {
  const last = consent.events.find(row => row.intake === intake);
  const withdrawing = last?.decision === "accept";
  const version = withdrawing ? last.revision : consent.form?.revision;
  return <section id={"consent-" + intake} className={styles.group}>
    {last && <p role="status">TEST consent {withdrawing ? "recorded" : "withdrawn"} for version {last.revision}
      {" on "}<time dateTime={last.recorded_at}>{new Date(last.recorded_at).toUTCString()}</time>.</p>}
    {version && <details>
      <summary>{withdrawing ? "Withdraw TEST consent" : "Review TEST consent"}</summary>
      <p>This step cannot approve your business, publish an offer or grant account access.</p>
      {!withdrawing && <div className={styles.wording}>Version {version}{"\n"}{consent.form?.body}</div>}
      <form action={decideConsent} className={styles.group}>
        <input type="hidden" name="intake" value={intake} />
        <input type="hidden" name="decision" value={withdrawing ? "withdraw" : "accept"} />
        <input type="hidden" name="revision" value={version} />
        <input type="hidden" name="previous" value={last?.id ?? ""} />
        <label><input type="checkbox" required name="confirm" value="yes" />{" "}
          {withdrawing ? "I want to withdraw my TEST consent." : "I have read and accept the TEST form above."}</label>
        <button className="button button-primary">{withdrawing ? "Confirm withdrawal" : "Record TEST consent"}</button>
      </form>
    </details>}
  </section>;
}
