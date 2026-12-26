import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { makePreview, splitSentences } from "./preview.mjs";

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

const homeHtml = readFileSync(join(DIST, "index.html"), "utf8");
for (const [label, html] of [
  ["homepage", homeHtml],
  ["edition page", editionHtml],
]) {
  const detailsCount = (html.match(/<details class="story-details"/g) || []).length;
  if (detailsCount !== 13) fail(`${label}: expected 13 collapsible articles, found ${detailsCount}`);
  if (html.includes("<details class=\"story-details\" open") || html.includes("<details open")) {
    fail(`${label}: articles must start collapsed`);
  }
  const previewCount = (html.match(/class="story-preview"/g) || []).length;
  if (previewCount !== 13) fail(`${label}: expected 13 story previews, found ${previewCount}`);
  if (!html.includes("data-stories-toggle")) fail(`${label}: missing Expand all / Collapse all toggle`);
  if (!html.includes("Read more")) fail(`${label}: missing Read more cue`);
  if (!html.includes("data-story-collapse")) fail(`${label}: missing Show less controls`);
}

const previewChecks = [
  {
    source:
      "President Donald Trump announced on Christmas Eve that he will sign sweeping bipartisan legislation tightening U.S. export controls on advanced artificial intelligence chips and semiconductor manufacturing equipment headed to China. Congress passed the bill unanimously this week.",
    mustInclude: "U.S. export controls",
    mustNotMatch: /\bU\.$/,
  },
  {
    source:
      "The Kansas City Chiefs (9–5) face their toughest regular-season test of December on Sunday, December 27 at 3:25 p.m. CST, hosting the NFC's top-seeded San Francisco 49ers (13–1) at GEHA Field at Arrowhead Stadium. With only two weeks left in the regular season.",
    mustInclude: "3:25 p.m. CST",
    mustNotMatch: /p\.m\.$/,
  },
  {
    source:
      "Year-end economic data painted an upbeat headline picture of the U.S. economy heading into 2027. On December 23, federal figures confirmed growth.",
    mustInclude: "U.S. economy heading into 2027. On December 23",
    mustNotMatch: /\bU\.$/,
  },
];

for (const check of previewChecks) {
  const preview = makePreview(check.source);
  if (!preview.includes(check.mustInclude)) {
    fail(`Preview missed expected text "${check.mustInclude}": ${preview}`);
  }
  if (check.mustNotMatch.test(preview)) {
    fail(`Preview broke on an abbreviation: ${preview}`);
  }
}

const usSentences = splitSentences(
  "Congress tightened U.S. export controls. Beijing vowed countermeasures.",
);
if (usSentences.length !== 2 || usSentences[0] !== "Congress tightened U.S. export controls.") {
  fail(`U.S. sentence split failed: ${JSON.stringify(usSentences)}`);
}

if (!editionHtml.includes("tightening U.S. export controls")) {
  fail("Rendered preview lost the U.S. abbreviation");
}
if (editionHtml.includes("tightening U.S.</p>") || editionHtml.includes("tightening U.</p>")) {
  fail("Rendered preview broke mid-abbreviation on U.S.");
}

if (!existsSync(join(DIST, "assets", "stories.js"))) fail("Missing assets/stories.js");

console.log("Verification passed.");
