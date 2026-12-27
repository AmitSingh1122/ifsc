import fs from "node:fs";
import path from "node:path";

const distIndexDir = path.join(process.cwd(), "dist", "ifsc-index");
const distBanksDir = path.join(distIndexDir, "b");
const tmpCsvPath = "/tmp/IFSC.csv";
const fallbackCsvPath = path.join(process.cwd(), "data", "bank_data.csv");

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

async function resolveCsvText() {
  if (fs.existsSync(tmpCsvPath)) {
    return fs.readFileSync(tmpCsvPath, "utf8");
  }

  try {
    console.log("[Static Index] Downloading official Razorpay/RBI IFSC.csv...");
    const resp = await fetch("https://github.com/razorpay/ifsc/releases/latest/download/IFSC.csv");
    if (resp.ok) {
      const text = await resp.text();
      try {
        fs.writeFileSync(tmpCsvPath, text, "utf8");
      } catch {}
      return text;
    }
  } catch (err) {
    console.warn("[Static Index] Remote download failed, checking local fallback:", err?.message || err);
  }

  if (fs.existsSync(fallbackCsvPath)) {
    console.log("[Static Index] Using local fallback data/bank_data.csv...");
    return fs.readFileSync(fallbackCsvPath, "utf8");
  }

  return null;
}

async function main() {
  const csvText = await resolveCsvText();
  if (!csvText) {
    console.warn("[Static Index] No CSV data available; skipping static index generation.");
    return;
  }

  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return;

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toUpperCase());
  const idx = (name) => header.indexOf(name);

  const iBank = idx("BANK");
  const iIfsc = idx("IFSC");
  const iBranch = idx("BRANCH");
  const iCentre = idx("CENTRE");
  const iDistrict = idx("DISTRICT");
  const iCity1 = idx("CITY1");
  const iCity = idx("CITY");
  const iState = idx("STATE");

  const bankTree = new Map();
  const statesSet = new Set();
  let totalBranches = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    const cols = parseCsvLine(line);
    const bank = (iBank >= 0 ? cols[iBank] : "")?.trim();
    const ifsc = (iIfsc >= 0 ? cols[iIfsc] : "")?.trim().toUpperCase();
    const branch = (iBranch >= 0 ? cols[iBranch] : "")?.trim();
    const state = (iState >= 0 ? cols[iState] : "")?.trim();
    const district =
      (iDistrict >= 0 ? cols[iDistrict] : "")?.trim() ||
      (iCity1 >= 0 ? cols[iCity1] : "")?.trim() ||
      (iCity >= 0 ? cols[iCity] : "")?.trim() ||
      (iCentre >= 0 ? cols[iCentre] : "")?.trim();

    if (!bank || !ifsc || ifsc.length !== 11 || !branch || !state || !district) continue;

    statesSet.add(state);
    if (!bankTree.has(bank)) bankTree.set(bank, Object.create(null));
    const stateMap = bankTree.get(bank);
    if (!stateMap[state]) stateMap[state] = Object.create(null);
    if (!stateMap[state][district]) stateMap[state][district] = [];
    stateMap[state][district].push([branch, ifsc]);
    totalBranches++;
  }

  fs.mkdirSync(distBanksDir, { recursive: true });

  const sortedBanks = [...bankTree.keys()].sort((a, b) => a.localeCompare(b));
  const bankMap = {};
  let fileId = 0;

  for (const bankName of sortedBanks) {
    const id = String(fileId++);
    bankMap[bankName] = id;

    const rawStates = bankTree.get(bankName);
    const sortedStateObj = {};
    for (const st of Object.keys(rawStates).sort((a, b) => a.localeCompare(b))) {
      const sortedDistObj = {};
      for (const dt of Object.keys(rawStates[st]).sort((a, b) => a.localeCompare(b))) {
        sortedDistObj[dt] = rawStates[st][dt].sort((a, b) => a[0].localeCompare(b[0]));
      }
      sortedStateObj[st] = sortedDistObj;
    }

    fs.writeFileSync(path.join(distBanksDir, `${id}.json`), JSON.stringify(sortedStateObj), "utf8");
  }

  fs.writeFileSync(
    path.join(distIndexDir, "banks.json"),
    JSON.stringify({
      totalBranches,
      totalBanks: sortedBanks.length,
      totalStates: statesSet.size,
      banks: bankMap,
    }),
    "utf8"
  );

  console.log(
    `[Static Index] Generated ${sortedBanks.length} bank index files (${totalBranches.toLocaleString()} branches) in dist/ifsc-index`
  );
}

main().catch((err) => {
  console.error("[Static Index] Generation warning:", err);
});
