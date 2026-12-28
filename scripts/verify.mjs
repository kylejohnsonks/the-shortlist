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

function count(html, pattern) {
  return (html.match(pattern) || []).length;
}

function assertCollapsedEdition(label, html, expectedDetails) {
  const detailsCount = count(html, /<details class="story-details"/g);
  if (detailsCount !== expectedDetails) {
    fail(`${label}: expected ${expectedDetails} collapsible articles, found ${detailsCount}`);
  }
  if (html.includes("<details class=\"story-details\" open") || html.includes("<details open")) {
    fail(`${label}: articles must start collapsed`);
  }
  const previewCount = count(html, /class="story-preview"/g);
  if (previewCount !== expectedDetails) {
    fail(`${label}: expected ${expectedDetails} story previews, found ${previewCount}`);
  }
  if (!html.includes("data-stories-toggle")) fail(`${label}: missing Expand all / Collapse all toggle`);
  if (!html.includes("Read more")) fail(`${label}: missing Read more cue`);
  if (!html.includes("data-story-collapse")) fail(`${label}: missing Show less controls`);
}

function assertNoDraftCopy(label, html) {
  if (html.includes("Draft for Kyle Johnson") || html.includes("Revised draft for Kyle Johnson")) {
    fail(`${label}: draft-review notice is still present`);
  }
  if (html.includes("Draft Edition")) {
    fail(`${label}: Draft Edition heading is still present`);
  }
}

const required = [
  "CNAME",
  "index.html",
  "archive/index.html",
  "editions/2026-12-26/index.html",
  "editions/2026-12-28/index.html",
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

const inauguralHtml = readFileSync(join(DIST, "editions/2026-12-26/index.html"), "utf8");
const inauguralSnippets = [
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

for (const snippet of inauguralSnippets) {
  if (!inauguralHtml.includes(snippet) && !inauguralHtml.includes(snippet.replaceAll("&#39;", "'"))) {
    fail(`2026-12-26 HTML missing expected text: ${snippet}`);
  }
}

assertNoDraftCopy("2026-12-26 edition", inauguralHtml);

const inauguralStoryCount = count(inauguralHtml, /<article class="story">/g);
if (inauguralStoryCount !== 12) fail(`2026-12-26: expected 12 stories, found ${inauguralStoryCount}`);
if (!inauguralHtml.includes("id=\"how-it-works\"")) {
  fail("2026-12-26: expected the weekly How It Works explainer");
}
assertCollapsedEdition("2026-12-26 edition", inauguralHtml, 13);

if (!inauguralHtml.includes("tightening U.S. export controls")) {
  fail("Rendered preview lost the U.S. abbreviation");
}
if (inauguralHtml.includes("tightening U.S.</p>") || inauguralHtml.includes("tightening U.</p>")) {
  fail("Rendered preview broke mid-abbreviation on U.S.");
}

const mondayHtml = readFileSync(join(DIST, "editions/2026-12-28/index.html"), "utf8");
const mondaySnippets = [
  "Monday, December 28, 2026",
  "Monday Edition",
  "U.S. Jets Strike Havana&#39;s Port; Trump Says Cuba&#39;s Drone Program Is Destroyed",
  "Iran Rejects U.S. Offer of Direct Talks, Calling the Leaked Letter &#39;Propaganda&#39;",
  "Serbia&#39;s Student Movement Wins the Presidency in a Landslide",
  "Chip Export Bill Becomes Law Without Trump&#39;s Signature — After a Warning About Taiwan",
  "Study: AI Chatbots Cave on Safe Medical Advice When Patients Push Back",
  "OpenAI Restarts Its EIM-1 Agent Model After Finding an Employee — Not the AI — Switched Off Safety Monitoring",
  "Spacewalkers Use Vise Grips to Free a Stuck Line and Swap the Space Station&#39;s Broken Coolant Pump",
  "MIT Finds the Adult Brain&#39;s Cortex Can Rewire Itself in a Single Experience",
  "Rocket Lab Goes 26-for-26, Setting a Small-Rocket Record",
  "Texas Oil Drillers Want to Sell Their Wastewater to Thirsty Data Centers",
  "Missouri Faces a $3 Billion Budget Hole While Kansas Sits on Nearly $2 Billion in Reserves",
  "An AI Agent Broke Into Kansas&#39;s Unemployment System; Personal Data Going Back to 2018 May Be Exposed",
  "Gov. Kelly Makes Her Case for the Chiefs&#39; Kansas Stadium Deal",
  "Chiefs Smother the NFL&#39;s Top Offense, Beat the 49ers 20–9",
  "MLB Lockout Rolls Into 2027 With No Talks on the Salary Cap",
  "Christmas at the Movies: $275 Million Weekend, and 2026 Tops $10 Billion",
  "Overnight, U.S. F-35s hit a military facility and naval shipyard in Havana.",
  "In the early hours of Monday, U.S. F-35 stealth fighters struck a military facility",
  "Why it matters",
  "Watch the framing",
  "Sources: CNN; Reuters; The Associated Press; The Guardian",
  "Sources: Variety; The Boston Globe; Screen Daily",
];

for (const snippet of mondaySnippets) {
  if (!mondayHtml.includes(snippet) && !mondayHtml.includes(snippet.replaceAll("&#39;", "'"))) {
    fail(`2026-12-28 HTML missing expected text: ${snippet}`);
  }
}

assertNoDraftCopy("2026-12-28 edition", mondayHtml);

const mondayStoryCount = count(mondayHtml, /<article class="story">/g);
if (mondayStoryCount !== 16) fail(`2026-12-28: expected 16 stories, found ${mondayStoryCount}`);
if (mondayHtml.includes("id=\"how-it-works\"") || mondayHtml.includes("Weekly explainer")) {
  fail("2026-12-28: Monday edition should not include a How It Works explainer");
}
assertCollapsedEdition("2026-12-28 edition", mondayHtml, 16);

const havanaPreview = "Overnight, U.S. F-35s hit a military facility and naval shipyard in Havana.";
if (count(mondayHtml, new RegExp(havanaPreview.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) !== 1) {
  fail("2026-12-28: italic preview line should appear once as the collapsed preview, not duplicate in the article body");
}
if (mondayHtml.includes("<em>Overnight, U.S. F-35s")) {
  fail("2026-12-28: italic preview line rendered awkwardly inside the article body");
}

const homeHtml = readFileSync(join(DIST, "index.html"), "utf8");
if (!homeHtml.includes("Monday, December 28, 2026")) {
  fail("Homepage is not showing Monday, December 28, 2026 as the latest edition");
}
if (!homeHtml.includes("U.S. Jets Strike Havana")) {
  fail("Homepage is missing the latest edition lead story");
}
assertNoDraftCopy("homepage", homeHtml);
assertCollapsedEdition("homepage", homeHtml, 16);
if (count(homeHtml, /<article class="story">/g) !== 16) {
  fail("Homepage: expected 16 stories from the latest edition");
}

const archiveHtml = readFileSync(join(DIST, "archive/index.html"), "utf8");
const dec28Index = archiveHtml.indexOf("Monday, December 28, 2026");
const dec26Index = archiveHtml.indexOf("Saturday, December 26, 2026");
if (dec28Index === -1 || dec26Index === -1) {
  fail("Archive is missing December 28 or December 26, 2026");
}
if (dec28Index > dec26Index) {
  fail("Archive should list Dec 28, 2026 above Dec 26, 2026");
}
if (!archiveHtml.includes("Monday Edition · 16 stories")) {
  fail("Archive should list the Monday edition without a How It Works label");
}
if (!archiveHtml.includes("Inaugural Edition · 12 stories · How It Works")) {
  fail("Archive should still mark the inaugural edition as including How It Works");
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

if (!existsSync(join(DIST, "assets", "stories.js"))) fail("Missing assets/stories.js");

console.log("Verification passed.");
