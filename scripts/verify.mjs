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
  "editions/2026-12-31/index.html",
  "editions/2027-01-02/index.html",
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

const thursdayHtml = readFileSync(join(DIST, "editions/2026-12-31/index.html"), "utf8");
const thursdaySnippets = [
  "Thursday, December 31, 2026",
  "Thursday Edition",
  "Iran Threatens &#39;Painful&#39; Regional War as Trump Weighs New Strikes and Oil Jumps 5%",
  "Russia and Ukraine Swap 700 Prisoners Ahead of a 48-Hour New Year&#39;s Truce",
  "U.S. Agencies Warn Frontier AI Math Discoveries Threaten Core Internet Encryption",
  "Google Says an Intruder Stole Code From Two Gemini 4 Models Over Christmas",
  "Broadcom Reportedly Lends Oracle Up to $15.7 Billion to Buy Chips for OpenAI",
  "Trump Signs 15-Year Ban on Chinese Cars While 50% Canadian Auto Tariffs Loom at Midnight",
  "S&amp;P 500 Ends 2026 on Its First Four-Month Losing Streak Since 1941 as Fed Signals More Rate Hikes",
  "Britain&#39;s Grid Operator Faces a Record £4.7 Billion Bill Just to Keep the Lights On",
  "MIT Neuroscientists Argue Brain Waves — Not Just Firing Neurons — Coordinate Consciousness",
  "FDA Approved About 30 Rare-Disease Treatments in 2026 — Roughly Triple Last Year&#39;s Total",
  "Kansas Faces a June Deadline to Overhaul Its $8.7 Billion School Formula — And the Special-Ed Numbers Tell Two Stories",
  "Missouri&#39;s Medicaid Work Rules Begin Tomorrow for 344,669 Adults as Program Costs Hit $20 Billion",
  "Watchdog Names the Royals&#39; $1.9 Billion Taxpayer-Backed Ballpark Deal 2026&#39;s Worst Economic Development Deal",
  "MLB&#39;s Looming Lockout Has a Hidden 60-Game Trigger That Could Delay Owners&#39; Next TV Windfall",
  "Dracula, Frankenstein and Charlie Chaplin Enter the Public Domain Tomorrow — After 95 Years of Corporate Lobbying",
  "Oil prices surged more than 5% today after reports that the White House is weighing major new military strikes on Iran.",
  "Crude oil prices jumped more than 5% on Thursday after multiple outlets reported",
  "a huge share of HTTPS website certificates",
  "Why it matters",
  "Watch the framing",
  "Sources: Reuters; CNN; The Financial Times; The Irish Times",
  "Sources: Duke Law School Center for the Study of the Public Domain; PCMag",
];

for (const snippet of thursdaySnippets) {
  if (!thursdayHtml.includes(snippet) && !thursdayHtml.includes(snippet.replaceAll("&#39;", "'"))) {
    fail(`2026-12-31 HTML missing expected text: ${snippet}`);
  }
}

assertNoDraftCopy("2026-12-31 edition", thursdayHtml);

const thursdayStoryCount = count(thursdayHtml, /<article class="story">/g);
if (thursdayStoryCount !== 15) fail(`2026-12-31: expected 15 stories, found ${thursdayStoryCount}`);
if (thursdayHtml.includes("id=\"how-it-works\"") || thursdayHtml.includes("Weekly explainer")) {
  fail("2026-12-31: Thursday edition should not include a How It Works explainer");
}
assertCollapsedEdition("2026-12-31 edition", thursdayHtml, 15);

const iranPreview = "Oil prices surged more than 5% today after reports that the White House is weighing major new military strikes on Iran.";
if (count(thursdayHtml, new RegExp(iranPreview.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) !== 1) {
  fail("2026-12-31: italic preview line should appear once as the collapsed preview, not duplicate in the article body");
}
if (thursdayHtml.includes("<em>Oil prices surged more than 5%")) {
  fail("2026-12-31: italic preview line rendered awkwardly inside the article body");
}

const saturdayHtml = readFileSync(join(DIST, "editions/2027-01-02/index.html"), "utf8");
const saturdaySnippets = [
  "Saturday, January 2, 2027",
  "Saturday Edition",
  "U.S. and Israel Launch Major New Strikes on Iran; Tehran Retaliates Across the Gulf",
  "House Democrats Bring Back Budget Rules — With Exemptions for Their Own Biggest Spending Bills",
  "New Democratic Bills Would Bar Lawmakers, Judges and the President From Owning Individual Stocks",
  "The FAA Gets an Option to Buy Up to 10% of the AI Company Modernizing Its Air Traffic Systems",
  "New State AI Laws Take Effect, Requiring Chatbots to Admit They Aren&#39;t Human",
  "Governments&#39; Investment Funds Pull Back From the U.S. and Pour More Into Asia and AI",
  "Medicare Starts Paying Negotiated Prices for 15 More Drugs, Including Ozempic",
  "Xcel Plans an $8 Billion Buildout to Power One Unnamed AI Data Center Customer",
  "Trump Signs NASA Law Backing a Permanent Moon Base and Extending the Space Station to 2032",
  "A Blood Test Pointed Doctors to the Right Diagnosis in About Three Out of Four Alzheimer&#39;s Cases They Got Wrong",
  "Northwestern Cancer Vaccine Works Better by Releasing Its Payload Slowly",
  "De Soto Council Blocks a Vote on a Data Center Ban After the County Counted Enough Petitions",
  "Jackson County&#39;s New Executive Rescinds Her Predecessor&#39;s Last-Day Cap on Home Assessments",
  "Chiefs-49ers Drew 34.2 Million Viewers, the Most Ever for an NFL Sunday Regular-Season Game",
  "Baseball Owners and Players Face a Double Deadline on February 1 as the Lockout Continues",
  "HBO&#39;s Harry Potter Premiere Draws a Record 46.8 Million Viewers Despite Calls for a Boycott",
  "How It Works — A Blood Test for Alzheimer&#39;s",
  "What&#39;s new since Thursday: The threatened strikes began Friday, and Iran fired back overnight.",
  "The United States and Israel began a joint campaign against Iran on Friday",
  "Alzheimer&#39;s disease is associated with amyloid",
  "Why it matters",
  "Watch the framing",
  "Sources: Reuters; Associated Press",
  "Sources: WashU Medicine; JAMA Neurology; ScienceDaily",
];

for (const snippet of saturdaySnippets) {
  if (!saturdayHtml.includes(snippet) && !saturdayHtml.includes(snippet.replaceAll("&#39;", "'"))) {
    fail(`2027-01-02 HTML missing expected text: ${snippet}`);
  }
}

assertNoDraftCopy("2027-01-02 edition", saturdayHtml);

const saturdayStoryCount = count(saturdayHtml, /<article class="story">/g);
if (saturdayStoryCount !== 16) fail(`2027-01-02: expected 16 stories, found ${saturdayStoryCount}`);
if (!saturdayHtml.includes("id=\"how-it-works\"")) {
  fail("2027-01-02: expected the weekly How It Works explainer");
}
if (!saturdayHtml.includes("Weekly explainer · How It Works")) {
  fail("2027-01-02: How It Works explainer should use the same kicker as the Dec 26 edition");
}
assertCollapsedEdition("2027-01-02 edition", saturdayHtml, 17);

const strikesPreview = "What's new since Thursday: The threatened strikes began Friday, and Iran fired back overnight. The escalation comes two days before a Democratic Congress, which has promised to restrict the war, takes office.";
const strikesPreviewEscaped = strikesPreview.replaceAll("'", "&#39;");
if (
  count(saturdayHtml, new RegExp(strikesPreview.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) +
    count(saturdayHtml, new RegExp(strikesPreviewEscaped.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) !==
  1
) {
  fail("2027-01-02: italic preview line should appear once as the collapsed preview, not duplicate in the article body");
}
if (saturdayHtml.includes("<em>What&#39;s new since Thursday") || saturdayHtml.includes("<em>What's new since Thursday")) {
  fail("2027-01-02: italic preview line rendered awkwardly inside the article body");
}

const homeHtml = readFileSync(join(DIST, "index.html"), "utf8");
if (!homeHtml.includes("Saturday, January 2, 2027")) {
  fail("Homepage is not showing Saturday, January 2, 2027 as the latest edition");
}
if (!homeHtml.includes("U.S. and Israel Launch Major New Strikes on Iran")) {
  fail("Homepage is missing the latest edition lead story");
}
assertNoDraftCopy("homepage", homeHtml);
assertCollapsedEdition("homepage", homeHtml, 17);
if (count(homeHtml, /<article class="story">/g) !== 16) {
  fail("Homepage: expected 16 stories from the latest edition");
}
if (!homeHtml.includes("id=\"how-it-works\"")) {
  fail("Homepage: expected the weekly How It Works explainer from the latest edition");
}

const archiveHtml = readFileSync(join(DIST, "archive/index.html"), "utf8");
const jan2Index = archiveHtml.indexOf("Saturday, January 2, 2027");
const dec31Index = archiveHtml.indexOf("Thursday, December 31, 2026");
const dec28Index = archiveHtml.indexOf("Monday, December 28, 2026");
const dec26Index = archiveHtml.indexOf("Saturday, December 26, 2026");
if (jan2Index === -1 || dec31Index === -1 || dec28Index === -1 || dec26Index === -1) {
  fail("Archive is missing January 2, 2027 or December 31, December 28, or December 26, 2026");
}
if (!(jan2Index < dec31Index && dec31Index < dec28Index && dec28Index < dec26Index)) {
  fail("Archive should list Jan 2, 2027 first, then Dec 31, Dec 28, and Dec 26, 2026");
}
if (!archiveHtml.includes("Saturday Edition · 16 stories · How It Works")) {
  fail("Archive should mark the Saturday edition as including How It Works");
}
if (!archiveHtml.includes("Thursday Edition · 15 stories")) {
  fail("Archive should list the Thursday edition without a How It Works label");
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
