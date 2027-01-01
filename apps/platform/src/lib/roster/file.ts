import { parseRosterCsv, rosterMaxBytes } from "./input";

export async function parseRosterFile(file: File, surface: string | undefined) {
  const csv = /\.csv$/i.test(file.name);
  const workbook = surface === "platform" && /\.xlsx$/i.test(file.name);
  if (file.size > rosterMaxBytes || (!csv && !workbook)) {
    return { error: surface === "platform" ? "Select a CSV or XLSX file up to 48 KB." : "Select a CSV file under 48 KB." };
  }
  if (csv) return parseRosterCsv(await file.text());
  const { parseRosterWorkbook } = await import("./workbook");
  return parseRosterWorkbook(file);
}
