import { money as formatMoney } from "@/lib/fundraising/contracts";

// Decorate only the symbol. Keep the formatter's sign, currency prefix and exact digits.
export function raisedDollar(formatted: string) {
  const at = formatted.indexOf("$");
  if (at < 0) return formatted;
  return <>{formatted.slice(0, at)}<sup style={{ fontSize: "0.5em", lineHeight: 0, verticalAlign: "0.72em" }}>$</sup>{formatted.slice(at + 1)}</>;
}

export function money(amount: number, currency: string) {
  return raisedDollar(formatMoney(amount, currency));
}
