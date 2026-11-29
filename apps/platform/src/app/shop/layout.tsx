import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import styles from "./shop.module.css";

export const metadata: Metadata = { title: "BOSS Commerce", robots: { index: false, follow: false } };

export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={styles.shop}>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Brand />
          <nav aria-label="Store">
            <Link href="/shop">Catalog</Link>
            <Link href="/shop/cart">Cart</Link>
          </nav>
        </div>
      </header>
      <main className={`container ${styles.main}`} id="main-content">
        {children}
      </main>
    </div>
  );
}
