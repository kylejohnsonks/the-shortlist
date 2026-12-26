import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

const required = [
  "CNAME",
  "index.html",
  "archive/index.html",
  "editions/2026-12-26/index.html",
];

for (const rel of required) {
  if (!existsSync(join(DIST, rel))) fail(`Missing ${rel}`);
}

const cname = readFileSync(join(DIST, "CNAME"), "utf8").trim();
if (cname !== "shortlist.ksjohnsons.com") {
  fail(`CNAME must be shortlist.ksjohnsons.com, got ${cname}`);
}

const htmlFiles = walk(DIST).filter((path) => path.endsWith(".html"));
const outbound = [];
const urlPattern = /https?:\/\//gi;

for (const path of htmlFiles) {
  const html = readFileSync(path, "utf8");
  const matches = html.match(urlPattern);
  if (matches) outbound.push(`${path}: ${matches.join(", ")}`);
}

if (outbound.length) {
  fail(`Outbound URLs found in HTML:\n${outbound.join("\n")}`);
}

const editionHtml = readFileSync(join(DIST, "editions/2026-12-26/index.html"), "utf8");
const requiredSnippets = [
  "Congress Passes Unanimous China AI Chip Export Curbs; Trump Set to Sign",
  "First Five-Year U.S. Farm Bill Since 2018 Becomes Law",
  "Pope Leo XIV Uses Christmas Address to Urge a &#39;Wake-Up Call&#39; on AI and Global Conflicts",
  "Astronomers Warn SpaceX&#39;s 1-Million-Satellite AI Plan Could Reshape the Night Sky",
  "FDA Approves First Targeted Oral Drug for Rare Brain Cancer in Record Year for New Medicines",
  "Largest U.S. Power Grid Falls 16.3 Gigawatts Short as AI Demand Outpaces New Supply",
  "U.S. Economy Holds 4.3% Q3 Growth as Holiday Spending Climbs 5%",
  "First Season Snowfall Tests Kansas City Plow Crews and Activates Nearly 500 Shelter Beds",
  "Chiefs Ownership Secures Kansas Land for $3 Billion Domed Stadium and Olathe HQ",
  "MLB Lockout Stretches Into 2027, Though Sides Align on Shared Local Media Revenue",
  "Chiefs Host 13–1 49ers Sunday at Arrowhead as Streaming Reshapes NFL Holiday Games",
  "&#39;Avengers: Doomsday&#39; Surges Past $1.2 Billion Globally After Near-Record Christmas Eve",
  "How the Electrical Grid Balances Power Second by Second",
  "Why it matters",
  "Watch the framing",
  "Source: Reuters, BBC News, CNN, Al Jazeera",
  "Source: U.S. Energy Information Administration, Federal Energy Regulatory Commission",
];

for (const snippet of requiredSnippets) {
  if (!editionHtml.includes(snippet) && !editionHtml.includes(snippet.replaceAll("&#39;", "'"))) {
    fail(`Edition HTML missing expected text: ${snippet}`);
  }
}

if (editionHtml.includes("Revised draft for Kyle Johnson")) {
  fail("Draft-review notice is still present");
}
if (editionHtml.includes("Draft Edition")) {
  fail("Draft Edition heading is still present");
}

const storyCount = (editionHtml.match(/<article class="story">/g) || []).length;
if (storyCount !== 12) fail(`Expected 12 stories, found ${storyCount}`);

console.log("Verification passed.");
