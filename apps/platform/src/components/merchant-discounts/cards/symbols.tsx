import QRCode from "qrcode";

// ISO/IEC 15417. Each digit is a module count, alternating black and white.
// Set B starts at 104, the stop character (106) includes a final black bar.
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

function barcode(code: string) {
  const values = Array.from(code, char => char.charCodeAt(0) - 32);
  const checksum = values.reduce((sum, value, i) => sum + (i + 1) * value, 104) % 103;
  const quiet = 10;
  let x = quiet;
  let path = "";
  for (const value of [104, ...values, checksum, 106]) {
    const pattern = patterns[value];
    for (let i = 0; i < pattern.length; i++) {
      const run = Number(pattern[i]);
      if (i % 2 === 0) path += `M${x} 4h${run}v48h-${run}z`;
      x += run;
    }
  }
  return { width: x + quiet, height: 56, path };
}

function qr(code: string) {
  const { modules } = QRCode.create(code, { errorCorrectionLevel: "M" });
  const quiet = 4;
  let path = "";
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) path += `M${col + quiet} ${row + quiet}h1v1h-1z`;
    }
  }
  return { width: modules.size + quiet * 2, height: modules.size + quiet * 2, path };
}

// Render locally so the redemption value never goes to an image service.
export function ScanSymbol({ code, format }: { code: string; format: "barcode" | "qr" }) {
  if (!/^(?:TEST|[A-F0-9]{4})[A-F0-9]{8}$/.test(code)) return null;
  const linear = format === "barcode";
  const { width, height, path } = linear ? barcode(code) : qr(code);
  const scale = linear ? 2 : 7;
  return (
    <svg role="img" aria-label={linear ? "Code 128 barcode" : "QR code"} shapeRendering="crispEdges"
      viewBox={`0 0 ${width} ${height}`} width={width * scale} height={height * scale}>
      <rect width={width} height={height} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
