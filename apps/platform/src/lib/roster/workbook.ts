import { Uint8ArrayReader, Uint8ArrayWriter, ZipReader } from "@zip.js/zip.js/index-native.js";
import { SaxesParser, type SaxesTagNS } from "saxes";
import { parseRosterCsv, rosterMaxBytes } from "./input";

// Accept only the XML parts needed for a single, plain roster worksheet.
const part = /^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:app|core|custom)\.xml|xl\/(?:_rels\/workbook\.xml\.rels|(?:workbook|styles|sharedStrings|theme\/theme1|worksheets\/sheet[1-9]\d*)\.xml))$/;
const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relationships = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

function invalid(): never {
  throw new Error("Unsupported roster workbook.");
}

type Element = { tag: SaxesTagNS; children: Element[]; text: string };
function attr(node: Element, key: string) {
  return node.tag.attributes[key]?.value ?? "";
}
function children(node: Element, name: string) {
  return node.children.filter(child => child.tag.local === name && child.tag.uri === node.tag.uri);
}
function one(node: Element, name: string) {
  const matches = children(node, name);
  return matches.length === 1 ? matches[0] : invalid();
}

function readXml(bytes: Uint8Array): Element {
  const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const parser = new SaxesParser({ xmlns: true });
  const stack: Element[] = [];
  let root: Element | undefined;
  let nodes = 0;
  parser.on("doctype", invalid);
  parser.on("processinginstruction", invalid);
  parser.on("cdata", invalid);
  parser.on("opentag", tag => {
    if (++nodes > 6000 || stack.length > 32 || /^(?:f|formula\d*|definedName|externalReference|hyperlink|mergeCell)$/i.test(tag.local)) invalid();
    const node: Element = { tag, children: [], text: "" };
    if (/macroenabled|vbaproject|macrosheet/i.test(attr(node, "ContentType")) || attr(node, "TargetMode") === "External") invalid();
    stack.at(-1)?.children.push(node);
    root ??= node;
    stack.push(node);
  });
  parser.on("text", text => {
    const node = stack.at(-1);
    if (node) node.text += text;
  });
  parser.on("closetag", () => { stack.pop(); });
  parser.write(xml).close();
  return root ?? invalid();
}

async function readParts(file: File) {
  const zip = new ZipReader(new Uint8ArrayReader(new Uint8Array(await file.arrayBuffer())), {
    strictness: "strict", filenameValidation: "strict", checkOverlappingEntry: true,
    checkCrc32: true, useWebWorkers: false,
  });
  const parts = new Map<string, Element>();
  let remaining = 512_000;
  try {
    // Bound the allocation before inflation. zip.js also checks emitted size and CRC.
    for await (const entry of zip.getEntriesGenerator()) {
      if (parts.size >= 16 || !part.test(entry.filename) || entry.directory || entry.encrypted ||
        ![0, 8].includes(entry.compressionMethod) || entry.uncompressedSize > remaining) invalid();
      remaining -= entry.uncompressedSize;
      parts.set(entry.filename, readXml(await entry.getData(new Uint8ArrayWriter())));
    }
  } finally {
    await zip.close();
  }
  return parts;
}

function workbookInfo(parts: Map<string, Element>) {
  const types = parts.get("[Content_Types].xml") ?? invalid();
  const main = parts.get("_rels/.rels") ?? invalid();
  const workbook = parts.get("xl/workbook.xml") ?? invalid();
  const links = parts.get("xl/_rels/workbook.xml.rels") ?? invalid();
  if (!children(types, "Override").some(t => attr(t, "PartName") === "/xl/workbook.xml" &&
    attr(t, "ContentType") === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml") ||
    !children(main, "Relationship").some(t => attr(t, "Type") === relationships + "/officeDocument" &&
      /^\/?xl\/workbook\.xml$/.test(attr(t, "Target"))) ||
    workbook.tag.uri !== spreadsheet || workbook.tag.local !== "workbook") invalid();

  const sheet = one(one(workbook, "sheets"), "sheet");
  const sheetId = Object.values(sheet.tag.attributes).find(a => a.uri === relationships && a.local === "id")?.value;
  const targets = children(links, "Relationship").filter(link => attr(link, "Type") === relationships + "/worksheet");
  if (!sheetId || !["", "visible"].includes(attr(sheet, "state")) || targets.length !== 1 || attr(targets[0], "Id") !== sheetId ||
    [...parts.keys()].filter(name => name.startsWith("xl/worksheets/")).length !== 1) invalid();
  const path = attr(targets[0], "Target").replace(/^\/xl\//, "");
  const worksheet = parts.get("xl/" + path) ?? invalid();
  if (worksheet.tag.uri !== spreadsheet || worksheet.tag.local !== "worksheet") invalid();
  const properties = children(workbook, "workbookPr")[0];
  const use1904 = properties && ["1", "true"].includes(attr(properties, "date1904"));
  return { worksheet, use1904 };
}

function dateValue(value: string, use1904: boolean) {
  if (!/^\d{1,7}$/.test(value)) invalid();
  const days = Number(value);
  // Excel's 1900 calendar contains a fictitious leap day at serial 60.
  if (!use1904 && (days === 0 || days === 60)) invalid();
  const epoch = use1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, days < 60 ? 31 : 30);
  return new Date(epoch + days * 86_400_000).toISOString().slice(0, 10);
}

function stringValue(node: Element) {
  const runs = children(node, "r");
  return runs.length ? runs.map(r => one(r, "t").text).join("") : one(node, "t").text;
}

function cellValue(cell: Element, shared: string[], date: boolean, use1904: boolean) {
  if (!cell.children.length) return "";
  if (cell.children.length !== 1 || cell.children[0].tag.uri !== spreadsheet) invalid();
  const type = attr(cell, "t");
  if (type === "inlineStr") return stringValue(one(cell, "is"));
  const value = one(cell, "v").text;
  if (type === "s" && /^\d+$/.test(value)) return shared[Number(value)] ?? invalid();
  if (type === "d" && date) return value.replace(/T00:00:00(?:\.000)?Z?$/, "");
  if (!["n", ""].includes(type) || !/^\d{1,15}$/.test(value)) invalid();
  return date ? dateValue(value, use1904) : value;
}

export async function parseRosterWorkbook(file: File) {
  try {
    if (file.size > rosterMaxBytes || !/\.xlsx$/i.test(file.name)) invalid();
    const parts = await readParts(file);
    const { worksheet, use1904 } = workbookInfo(parts);
    const strings = parts.get("xl/sharedStrings.xml");
    const shared = strings ? children(strings, "si").map(stringValue) : [];
    const data = one(worksheet, "sheetData");
    const rows = children(data, "row");
    if (rows.length < 2 || rows.length > 101 || rows.length !== data.children.length) invalid();

    const records: string[][] = [];
    for (const [index, row] of rows.entries()) {
      if (attr(row, "r") !== String(index + 1) || !["", "0", "false"].includes(attr(row, "hidden"))) invalid();
      const fields: string[] = [];
      for (const cell of row.children) {
        const ref = attr(cell, "r");
        if (cell.tag.local !== "c" || cell.tag.uri !== spreadsheet || !/^[A-F]\d+$/.test(ref) || ref.slice(1) !== String(index + 1)) invalid();
        const column = ref.charCodeAt(0) - 65;
        if (column < fields.length || (index && column >= records[0].length)) invalid();
        const value = cellValue(cell, shared, records[0]?.[column] === "birth_date", use1904).trim();
        if (/^[=+@-]/.test(value) || /[\r\n]/.test(value)) invalid();
        fields[column] = value;
      }
      const width = index ? records[0].length : fields.length;
      records.push(Array.from({ length: width }, (_, i) => fields[i] ?? ""));
    }
    // Reuse the existing CSV validation contract, including its field and size limits.
    const csv = records.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(",")).join("\n");
    return parseRosterCsv(csv);
  } catch {
    return { error: "Choose a plain XLSX workbook with one visible sheet, 1 to 100 roster rows and no formulas, macros or links." };
  }
}
