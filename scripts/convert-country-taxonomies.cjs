const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const root = path.resolve(__dirname, "..");
const sources = path.join(root, "data", "sources");
const output = path.join(root, "src");

function readSheet(fileName) {
  const workbook = XLSX.readFile(path.join(sources, fileName), { cellDates: false });
  return XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: "" });
}

function text(value) {
  return value == null ? "" : String(value).trim();
}

function unique(rows) {
  const seen = new Set();
  return rows.filter((row) => {
    if (!row.path || seen.has(row.path)) return false;
    seen.add(row.path);
    return true;
  });
}

function convertEgypt() {
  const rows = readSheet("Egypt-Latest.xlsx");
  return unique(rows.map((row) => {
    const l1 = text(row.l2_name);
    const l2 = text(row.l3_name);
    const l3 = text(row.l4_name);
    const l4 = text(row.l5_name);
    const miraklPath = text(row.l5_code);
    return {
      path: miraklPath,
      productType: l4,
      template: "",
      vertical: l2,
      l1,
      l2,
      l3,
      l4,
    };
  }));
}

function convertJordan() {
  const rows = readSheet("Jordan-Data.csv");
  return unique(rows.map((row) => {
    const miraklPath = text(row.miraklpath);
    const segments = miraklPath.split("_").filter(Boolean);
    const l1 = segments.length >= 2 ? segments[1] : "";
    const l2 = segments.length >= 3 ? segments[2] : "";
    const l3 = segments.length >= 4 ? segments[3] : "";
    const l4 = segments.length >= 5 ? segments.slice(4).join("_") : "";
    return {
      path: miraklPath,
      productType: text(row.producttype),
      template: text(row.template),
      vertical: l2,
      l1,
      l2,
      l3,
      l4,
    };
  }));
}

function convertKenya() {
  const rows = readSheet("Kenya-Mappings.xlsx");
  return unique(rows.map((row) => {
    const level1 = text(row["Level 1 Name [en]"]) || "Kenya";
    const level2 = text(row["Level 2 Name [en]"]) || level1;
    const level3 = text(row["Level 3 Name [en]"]) || level2;
    const level4 = text(row["Level 4 Name [en]"]) || level3;
    const codes = [
      text(row["Level 1 Code"]),
      text(row["Level 2 Code"]),
      text(row["Level 3 Code"]),
      text(row["Level 4 Code"]),
    ].filter(Boolean);
    const fallbackCodes = [
      text(row.Department),
      text(row.Section),
      text(row.Family),
      text(row["Sub Family"]),
    ].filter(Boolean);
    const miraklPath = codes.length
      ? codes.join("_")
      : `Kenya_${fallbackCodes.join("_")}`;
    return {
      path: miraklPath,
      productType: level4 || text(row["Classification Name [en]"]) || level3,
      template: [text(row.Type), text(row.Nature)].filter(Boolean).join(" / "),
      vertical: level2,
      l1: level1,
      l2: level2,
      l3: level3,
      l4: level4,
    };
  }));
}

const datasets = {
  "egyptCategoryPaths.json": convertEgypt(),
  "jordanCategories.json": convertJordan(),
  "kenyaCategories.json": convertKenya(),
};

for (const [fileName, rows] of Object.entries(datasets)) {
  fs.writeFileSync(path.join(output, fileName), JSON.stringify(rows, null, 2) + "\n");
  console.log(`${fileName}: ${rows.length} unique rows`);
}
