// Dividing large journal totals by 100 before formatting can lose a cent.
export function Money({ cents }: { cents: number }) {
  const fraction = cents % 100;
  const whole = ((cents - fraction) / 100).toLocaleString("en-US");
  return <span className="money"><sup>$</sup>{whole}.{String(fraction).padStart(2, "0")}</span>;
}

// Free-form discount and ledger copy can also contain dollar amounts.
export function copy(text: string) {
  return text.replaceAll("\u2014", "-").split(/(\$)(?=\d)/).map((part, index) =>
    part === "$" ? <sup key={index}>$</sup> : part);
}

const stamp = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC",
});
export function Timestamp({ value }: { value: string }) {
  return <time dateTime={value}>{stamp.format(new Date(value))} UTC</time>;
}
