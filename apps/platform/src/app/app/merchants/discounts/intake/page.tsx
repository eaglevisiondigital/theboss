import { Intake } from "@/components/merchant-discounts/office";
import { ConsentReview } from "./consent";
import { parseConsent } from "@/lib/merchant-discounts/consent";
import { consentRequest, loadOffice, loadSubmissions } from "@/lib/merchant-discounts/data";
import { notices } from "@/lib/merchant-discounts/responses";
import { save } from "../actions";
import styles from "../discounts.module.css";

export default async function MerchantIntake({ searchParams }: PageProps<"/app/merchants/discounts/intake">) {
  const { status, receipt } = await searchParams;
  const [data, recent, result] = await Promise.all([loadOffice(), loadSubmissions(), consentRequest({ action: "read" })]);
  const consent = result.error ? null : parseConsent(result.data);
  if (!data) return <p role="alert">We could not load the TEST intake form.</p>;
  return <>
    <h1>Submit a business</h1>
    {typeof status === "string" && Object.hasOwn(notices, status) && status !== "pending" &&
      <p role="status" className={styles.status}>{notices[status as keyof typeof notices]}</p>}
    {!consent && <p role="alert">Consent history unavailable. Check again before making changes.</p>}
    {recent === null ? <p role="alert">Submission history unavailable. Check again before resubmitting.</p> :
      recent.length > 0 && <section className={styles.group}>
        <h2>Your latest TEST submissions</h2>
        {status === "pending" && recent.some(row => row.id === receipt) &&
          <p role="status" className={styles.status}>{notices.pending}</p>}
        <div className={styles.grid}>
          {recent.map(row => <article key={row.id} className={styles.check}>
            <h3>{row.business}</h3>
            <p>{row.location} · {row.market}</p>
            <p>{row.offer}</p>
            <strong>Pending authorization</strong>
            <p><time dateTime={row.created}>{new Date(row.created).toUTCString()}</time></p>
            <small>Reference {row.id}</small>
            {consent && <ConsentReview intake={row.id} consent={consent} />}
          </article>)}
        </div>
      </section>}
    {consent && consent.events.filter(event => event.decision === "accept" &&
      !recent?.some(row => row.id === event.intake)).map(event =>
      <article className={styles.check} key={event.id}>
        <h2>Submission {event.intake}</h2>
        <ConsentReview intake={event.intake} consent={consent} />
      </article>)}
    <Intake action={save} markets={data.markets} />
  </>;
}
