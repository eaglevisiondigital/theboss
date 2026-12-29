import Link from "next/link";
import { notFound } from "next/navigation";
import { basePath } from "@/lib/merchant-discounts/contracts";
import { inDiscountTest } from "@/lib/merchant-discounts/data";
import styles from "./discounts.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Merchant discounts | BOSS Plus", robots: { index: false, follow: false } };

export default function Discounts({ children }: { children: React.ReactNode }) {
  if (!inDiscountTest()) notFound();
  return <div className={styles.shell}>
    <div className={styles.bar}>
      <span>BOSS <b>PLUS</b> · TEST</span>
      <nav aria-label="Merchant discounts">
        <Link href={basePath}>Back office</Link>
        <Link href={basePath + "/intake"}>Submit a business</Link>
        <Link href={basePath + "/offers"}>Member offers</Link>
      </nav>
    </div>
    {children}
  </div>;
}
