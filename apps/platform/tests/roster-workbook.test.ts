import assert from "node:assert/strict";
import test from "node:test";
import { TextReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js/index-native.js";
import { parseRosterFile } from "../src/lib/roster/file";
import { parseRosterCommand, parseRosterCsv, rosterMaxBytes } from "../src/lib/roster/input";

const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkg = "http://schemas.openxmlformats.org/package/2006/relationships";
const sheet = "xl/worksheets/sheet1.xml";
const header = ["reference", "name", "birth_date", "jersey_number"];
const row1 = header.map((name, i) => '<c r="' + "ABCD"[i] + '1" t="inlineStr"><is><t>' + name + '</t></is></c>').join("");
const xml = `<worksheet xmlns="${ns}"><sheetData><row r="1">${row1}</row>
  <row r="2"><c r="A2" t="inlineStr"><is><t>ROW-1</t></is></c><c r="B2" t="s"><v>0</v></c>
  <c r="C2" t="n"><v>40968</v></c><c r="D2" t="inlineStr"><is><t>09</t></is></c></row>
  </sheetData></worksheet>`;
const workbook = `<workbook xmlns="${ns}" xmlns:r="${rel}"><workbookPr date1904="0"/><sheets>
  <sheet name="Roster" sheetId="1" r:id="rId1"/></sheets></workbook>`;
const strings = `<sst xmlns="${ns}"><si><t>Player, &quot;Junior&quot;</t></si></sst>`;
const types = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  </Types>`;

async function fixture(overrides: Record<string, string> = {}) {
  const entries = {
    "[Content_Types].xml": types,
    "_rels/.rels": `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": workbook,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/sharedStrings.xml": strings,
    [sheet]: xml,
    ...overrides,
  };
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  for (const [name, value] of Object.entries(entries)) await writer.add(name, new TextReader(value));
  return new File([await writer.close()], "roster.XLSX");
}

const csv = 'reference,name,birth_date,jersey_number\nROW-1,"Player, ""Junior""",2012-02-29,09';

test("Platform XLSX yields only the same validated roster fields as CSV, with leading zeros and dates", async () => {
  const result = await parseRosterFile(await fixture(), "platform");
  assert.deepEqual(result, parseRosterCsv(csv));
  assert.ok("rows" in result);
  const team_id = "00000000-0000-4000-8000-000000000002";
  const command = { operation: "import", team_id, rows: result.rows };
  assert.deepEqual(parseRosterCommand(command), command);
  const mac = await fixture({ "xl/workbook.xml": workbook.replace('date1904="0"', 'date1904="1"'), [sheet]: xml.replace("40968", "39506") });
  assert.deepEqual(await parseRosterFile(mac, "platform"), result);
  const sparse = await fixture({ [sheet]: xml.replace('<c r="C2" t="n"><v>40968</v></c>', "") });
  assert.deepEqual(await parseRosterFile(sparse, "platform"), parseRosterCsv(csv.replace("2012-02-29", "")));
});

test("ordinary and Bossplus builds retain CSV only, and no surface accepts renamed or oversized files", async () => {
  const xlsx = await fixture();
  for (const surface of [undefined, "bossplus", "unknown", "platform"]) {
    assert.deepEqual(await parseRosterFile(new File([csv], "roster.csv"), surface), parseRosterCsv(csv));
    if (surface !== "platform") assert.ok("error" in await parseRosterFile(xlsx, surface));
    for (const file of [new File([xlsx], "roster.xlsm"), new File([csv], "roster.xlsx"),
      new File([new Uint8Array(rosterMaxBytes + 1)], "roster.xlsx")]) {
      assert.ok("error" in await parseRosterFile(file, surface));
    }
  }
});

test("XLSX rejects cached formulas, active content, invalid XML, external links and compressed expansion", async () => {
  const cases: Record<string, string>[] = [
    { [sheet]: xml.replace("<v>40968", "<f>1+1</f><v>40968") },
    { "xl/sharedStrings.xml": strings.replace("Player", "=Player") },
    { "xl/vbaProject.bin": "macro" },
    { "[Content_Types].xml": types.replace("worksheet+xml", "macroEnabled+xml") },
    { [sheet]: "<!DOCTYPE worksheet>" + xml },
    { [sheet]: xml.slice(0, -10) },
    { "xl/styles.xml": "<styleSheet>" + " ".repeat(530_000) + "</styleSheet>" },
    { "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" TargetMode="External" Target="worksheets/sheet1.xml"/></Relationships>` },
  ];
  for (const invalid of cases) {
    const file = await fixture(invalid);
    assert.ok(file.size < rosterMaxBytes);
    assert.ok("error" in await parseRosterFile(file, "platform"));
  }
});

test("XLSX rejects ambiguous rows, unauthorized columns, missing strings and invalid calendar values", async () => {
  for (const invalid of [
    xml.replace("jersey_number", "participant_email"),
    xml.replace("jersey_number", "reference"),
    xml.replace("40968", "60"),
    xml.replace("40968", "1234.5"),
    xml.replace("D2", "C2"),
    xml.replace("D2", "G2"),
    xml.replace('r="2"', 'r="2" hidden="1"'),
    xml.replace("<v>0", "<v>2"),
    xml.replace("</sheetData>", '<row r="3"/>'.repeat(100) + "</sheetData>"),
  ]) assert.ok("error" in await parseRosterFile(await fixture({ [sheet]: invalid }), "platform"));
  assert.ok("error" in await parseRosterFile(await fixture({ "xl/worksheets/sheet2.xml": xml }), "platform"));
});
