import QRCode from "qrcode";
import type { Redemption } from "../../lib/member/deals";

function ReceiptQR({ value }: { value: string }) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "Q" });
  const size = modules.size + 8; // Four white modules on every side.
  let path = "";
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1Z`;
    }
  }
  return <svg className="bucks-qr" viewBox={`0 0 ${size} ${size}`} width={size * 7}
    shapeRendering="crispEdges" role="img" aria-label="BOSS redemption QR code">
    <rect width={size} height={size} fill="white" />
    <path d={path} fill="black" />
  </svg>;
}

// Code 39. Each group of ten symbols shares a wide space. The digit within
// the group selects two wide bars out of five. The asterisks frame the data.
const alphabet = "1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ-. *";
const spaces = [1, 2, 3, 0];
const bars = [[0, 4], [1, 4], [0, 1], [2, 4], [0, 2], [1, 2], [3, 4], [0, 3], [1, 3], [2, 3]];

function ReceiptBarcode({ value }: { value: string }) {
  const quiet = 10;
  let x = quiet;
  let path = "";
  for (const char of "*" + value + "*") {
    const index = alphabet.indexOf(char);
    const wideSpace = spaces[Math.floor(index / 10)];
    for (let bar = 0; bar < 5; bar++) {
      const width = bars[index % 10].includes(bar) ? 2 : 1;
      path += `M${x} 4h${width}v48h-${width}Z`;
      x += width + (bar === wideSpace ? 2 : 1);
    }
  }
  const width = x - 1 + quiet; // No separator after the stop character.
  return <svg className="bucks-barcode" viewBox={`0 0 ${width} 56`} width={width}
    shapeRendering="crispEdges" role="img" aria-label="BOSS redemption barcode">
    <rect width={width} height="56" fill="white" />
    <path d={path} fill="black" />
  </svg>;
}

// Only a completed receipt supplies these fields. Never encode an address,
// embed third-party artwork or interpret the merchant's words as markup.
export function RedemptionAsset({ receipt }: { receipt: Redemption }) {
  const { asset, mode, instructions } = receipt;
  if (!receipt.id || !receipt.redeemedAt || !["show", "code", "barcode", "qr"].includes(mode) ||
      typeof asset !== "string" || !/^[A-Z0-9]{12}$/.test(asset) ||
      typeof instructions !== "string" || !instructions.trim() || instructions.length > 300 ||
      !/^[A-Za-z ,]+[.!]?$/.test(instructions)) {
    return <p role="alert">This receipt is unavailable.</p>;
  }
  return <div className="bucks-asset">
    <p>{instructions}</p>
    {mode === "code" && <strong>{asset}</strong>}
    {mode === "barcode" && <ReceiptBarcode value={asset} />}
    {mode === "qr" && <ReceiptQR value={asset} />}
  </div>;
}
