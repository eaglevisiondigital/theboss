import { Intake } from "@/components/merchant-discounts/office";
import { loadOffice } from "@/lib/merchant-discounts/data";
import { notices } from "@/lib/merchant-discounts/responses";
import { save } from "../actions";
import styles from "../discounts.module.css";

export default async function MerchantIntake({ searchParams }: PageProps<"/app/merchants/discounts/intake">) {
  const { status } = await searchParams;
  const data = await loadOffice();
  if (!data) return <p role="alert">We could not load the TEST intake form.</p>;
  return <>
    <h1>Submit a business</h1>
    {typeof status === "string" && Object.hasOwn(notices, status) &&
      <p role="status" className={styles.status}>{notices[status as keyof typeof notices]}</p>}
    <Intake action={save} markets={data.markets} />
  </>;
}
