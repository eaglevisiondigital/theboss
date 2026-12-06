import Image from "next/image";
import Link from "next/link";

export function Brand({ href = "/", previewSurface }: { href?: string; previewSurface?: string }) {
  const showBossPlusMark = previewSurface === "bossplus";

  return (
    <Link className={showBossPlusMark ? "brand brand-with-mark" : "brand"} href={href} aria-label="The Boss home">
      {showBossPlusMark && (
        <Image className="brand-mark" src="/brand/boss-plus-approved.png" width={1254} height={1254} alt="" unoptimized />
      )}
      THE BOSS
    </Link>
  );
}
