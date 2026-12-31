import { Intake } from "@/components/merchant-discounts/office";
import { loadOffice, loadSubmissions } from "@/lib/merchant-discounts/data";
import { notices } from "@/lib/merchant-discounts/responses";
import { save } from "../actions";
import styles from "../discounts.module.css";

export default async function MerchantIntake({ searchParams }: PageProps<"/app/merchants/discounts/intake">) {
  const { status, receipt } = await searchParams;
  const [data, recent] = await Promise.all([loadOffice(), loadSubmissions()]);
  if (!data) return <p role="alert">We could not load the TEST intake form.</p>;
  return <>
    <h1>Submit a business</h1>
    {typeof status === "string" && Object.hasOwn(notices, status) && status !== "pending" &&
      <p role="status" className={styles.status}>{notices[status as keyof typeof notices]}</p>}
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
          </article>)}
        </div>
      </section>}
    <Intake action={save} markets={data.markets} />
  </>;
}
