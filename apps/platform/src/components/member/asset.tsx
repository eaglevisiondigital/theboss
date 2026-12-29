import QRCode from "qrcode";
import type { Redemption } from "../../lib/member/deals";
import { copy } from "./format";

function ReceiptQR({ value }: { value: string }) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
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

// Code 128 set B, using the ISO/IEC 15417 widths from the merchant card.
// Each digit gives the run length in modules, alternating black and white.
const patterns = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

function ReceiptBarcode({ value }: { value: string }) {
  const start = 104;
  const stop = 106;
  const data = Array.from(value, char => char.charCodeAt(0) - 32);
  const checksum = data.reduce((sum, symbol, i) => sum + symbol * (i + 1), start) % 103;
  const quiet = 10;
  let x = quiet;
  let path = "";
  for (const symbol of [start, ...data, checksum, stop]) {
    const pattern = patterns[symbol];
    for (let i = 0; i < pattern.length; i++) {
      const width = Number(pattern[i]);
      if (i % 2 === 0) path += `M${x} 4h${width}v48h-${width}Z`;
      x += width;
    }
  }
  const width = x + quiet;
  return <svg className="bucks-barcode" viewBox={`0 0 ${width} 56`} width={width}
    shapeRendering="crispEdges" role="img" aria-label="Code 128 barcode">
    <rect width={width} height="56" fill="white" />
    <path d={path} fill="black" />
  </svg>;
}

// Match the merchant's deal_text_valid check and render the words as text.
function validInstructions(text: string) {
  return typeof text === "string" && text.trim() && Array.from(text).length <= 500 &&
    !/[<>\p{Cc}]|\/\/|\b(?:https?|ftp|mailto|tel|javascript|data):|www\.|[\p{L}\p{N}_-]\.\p{L}{2,}\b/iu.test(text);
}

// The signed member's receipt is the only source of the issued token. An
// expiring merchant token can also be entered by the clerk if a scan fails.
export function RedemptionAsset({ receipt }: { receipt: Redemption }) {
  const { asset, mode, instructions, expiresAt } = receipt;
  if (!receipt.id || !receipt.redeemedAt || !["show", "code", "barcode", "qr"].includes(mode) ||
      typeof asset !== "string" || !/^[A-F0-9]{12}$/.test(asset) || !validInstructions(instructions)) {
    return <p role="alert">This receipt is unavailable.</p>;
  }
  if (expiresAt !== undefined && !(Date.parse(expiresAt) > Date.now())) {
    return <p role="status">This code has expired. Your use was recorded.</p>;
  }
  return <div className="bucks-asset" data-expires={expiresAt}>
    <p>{copy(instructions)}</p>
    {mode === "barcode" && <ReceiptBarcode value={asset} />}
    {mode === "qr" && <ReceiptQR value={asset} />}
    {(mode === "code" || expiresAt) && <strong>{asset}</strong>}
  </div>;
}
