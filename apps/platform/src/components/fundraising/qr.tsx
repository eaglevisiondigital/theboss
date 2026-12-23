import Image from "next/image";
import { sharePath } from "@/lib/fundraising/contracts";

export function FundraisingQr({ path, name }: { path: string; name: string }) {
  if (!sharePath(path)) return null;
  const href = `/fundraise/${path}/qr`;
  return <div className="fundraising-qr">
    <Image unoptimized src={href} alt={`QR code for ${name}`} width={180} height={180} />
    <a href={href} download="boss-fundraiser.svg" aria-label={`Download QR code for ${name}`}>Download QR</a>
  </div>;
}
