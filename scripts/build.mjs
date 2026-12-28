import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isFullyItalic, makePreview } from "./preview.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EDITIONS_DIR = join(ROOT, "editions");
const DIST = join(ROOT, "dist");
const SITE_NAME = "The Shortlist";
const SITE_SUBTITLE = "Curated Family News";

const JUMP_LINKS = [
  { id: "world-us", label: "World & US", match: /^world\s*&\s*us$/i },
  { id: "ai-science-medicine", label: "AI/Science/Medicine", match: /^ai,\s*science\s*&\s*medicine$/i },
  { id: "economy-business-energy", label: "Economy/Business/Energy", match: /^economy,\s*business\s*&\s*energy$/i },
  { id: "kansas-city", label: "Kansas City", match: /^kansas city$/i },
  { id: "sports-sports-business", label: "Sports & Sports Business", match: /^sports\s*&\s*sports business$/i },
  { id: "culture", label: "Culture", match: /^culture$/i },
  { id: "how-it-works", label: "How It Works", match: /weekly explainer|how it works/i },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function inline(value) {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function sectionMeta(title) {
  const found = JUMP_LINKS.find((item) => item.match.test(title));
  if (found) return found;
  return { id: slugify(title), label: title, match: null };
}

function parseEdition(markdown, slug) {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  let i = 0;

  const nextContent = () => {
    while (i < lines.length && lines[i].trim() === "") i += 1;
    return lines[i];
  };

  const titleLine = nextContent();
  if (!titleLine?.startsWith("# ")) {
    throw new Error(`${slug}: expected a title heading`);
  }
  const title = titleLine.slice(2).trim();
  i += 1;

  const dateLine = nextContent();
  const dateMatch = dateLine?.match(/^\*\*(.+?)\*\*\s*\|\s*(.+)$/);
  if (!dateMatch) {
    throw new Error(`${slug}: expected a date line like **Saturday, December 26, 2026** | ...`);
  }
  const dateLabel = dateMatch[1].trim();
  const audience = dateMatch[2].trim();
  i += 1;

  const sections = [];
  let section = null;
  let story = null;

  const flushStory = () => {
    if (story && section) section.stories.push(story);
    story = null;
  };

  const flushSection = () => {
    flushStory();
    if (section) sections.push(section);
    section = null;
  };

  const newStory = (headline) => ({
    headline,
    preview: null,
    paragraphs: [],
    why: null,
    watch: null,
    source: null,
    sourceLabel: "Source",
  });

  const ensureExplainerStory = () => {
    if (section?.explainer && !story) {
      story = newStory(section.title.replace(/^Weekly Explainer:\s*/i, ""));
    }
  };

  for (; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "" || trimmed === "---") continue;

    if (trimmed.startsWith("## ")) {
      flushSection();
      const sectionTitle = trimmed.slice(3).trim();
      const meta = sectionMeta(sectionTitle);
      section = {
        title: sectionTitle,
        id: meta.id,
        label: meta.label,
        explainer: meta.id === "how-it-works",
        stories: [],
      };
      continue;
    }

    if (trimmed.startsWith("### ")) {
      flushStory();
      if (!section) throw new Error(`${slug}: story found before a section`);
      story = newStory(trimmed.slice(4).trim());
      continue;
    }

    ensureExplainerStory();
    if (!story) {
      throw new Error(`${slug}: unexpected content outside a story: ${trimmed}`);
    }

    const why = trimmed.match(/^\*\*Why it matters:\*\*\s*(.*)$/);
    if (why) {
      story.why = why[1];
      continue;
    }

    const watch = trimmed.match(/^\*\*Watch the framing:\*\*\s*(.*)$/);
    if (watch) {
      story.watch = watch[1];
      continue;
    }

    const source = trimmed.match(/^\*(Sources?):\s*(.*)\*$/);
    if (source) {
      story.sourceLabel = source[1];
      story.source = source[2];
      continue;
    }

    if (
      !story.preview &&
      story.paragraphs.length === 0 &&
      isFullyItalic(trimmed)
    ) {
      story.preview = trimmed.slice(1, -1).trim();
      continue;
    }

    story.paragraphs.push(trimmed);
  }

  flushSection();

  const storyCount = sections
    .filter((item) => !item.explainer)
    .reduce((sum, item) => sum + item.stories.length, 0);

  return {
    slug,
    title,
    dateLabel,
    audience,
    sections,
    storyCount,
    hasExplainer: sections.some((item) => item.explainer),
  };
}

function loadEditions() {
  const files = readdirSync(EDITIONS_DIR)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .reverse();

  if (files.length === 0) {
    throw new Error("No edition Markdown files found in editions/");
  }

  return files.map((name) => {
    const slug = name.replace(/\.md$/, "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(slug)) {
      throw new Error(`Edition filename must be YYYY-MM-DD.md, got ${name}`);
    }
    const markdown = readFileSync(join(EDITIONS_DIR, name), "utf8");
    return parseEdition(markdown, slug);
  });
}

function themeBootScript() {
  return `<script>(function(){try{var t=localStorage.getItem("shortlist-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.setAttribute("data-theme",t);}catch(e){}})();</script>`;
}

function layout({ title, description, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/styles.css">
  ${themeBootScript()}
  <script src="/assets/theme.js" defer></script>
  <script src="/assets/stories.js" defer></script>
  <noscript>
    <style>
      .edition-toolbar,
      .story-collapse { display: none !important; }
    </style>
  </noscript>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  ${body}
</body>
</html>
`;
}

function masthead(edition, { showArchive = true } = {}) {
  return `<header class="site-header">
    <div class="topbar">
      <a href="/">${escapeHtml(SITE_NAME)}</a>
      <div class="topbar-actions">
        ${showArchive ? `<a href="/archive/">Archive</a>` : ""}
        <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="false">Dark mode</button>
      </div>
    </div>
    <div class="masthead">
      <h1 class="site-title"><a href="/">${escapeHtml(SITE_NAME)}</a></h1>
      <p class="subtitle">${escapeHtml(SITE_SUBTITLE)}</p>
      <p class="edition-meta">
        <strong>${escapeHtml(edition.dateLabel)}</strong>
        <span>${escapeHtml(edition.title.replace(/^The Shortlist\s+[—-]\s+/, ""))}</span>
        <a href="/archive/">Archive</a>
      </p>
      <p class="audience">${escapeHtml(edition.audience)}</p>
    </div>
  </header>`;
}

function jumpNav(edition) {
  const items = edition.sections
    .map((section) => `<li><a href="#${escapeHtml(section.id)}">${escapeHtml(section.label)}</a></li>`)
    .join("");
  return `<nav class="jump-nav" aria-label="Edition sections">
    <ul>${items}</ul>
    <div class="edition-toolbar">
      <button class="stories-toggle" type="button" data-stories-toggle aria-pressed="false">Expand all</button>
    </div>
  </nav>`;
}

function previewHtml(paragraph, dedicatedPreview = null) {
  if (dedicatedPreview) return escapeHtml(dedicatedPreview);
  const preview = makePreview(paragraph);
  const html = escapeHtml(preview);
  return isFullyItalic(paragraph) ? `<em>${html}</em>` : html;
}

function storyCue() {
  return `<span class="story-cue">
        <span class="story-cue-more">Read more</span>
        <span class="story-cue-less">Show less</span>
        <span class="story-chevron" aria-hidden="true"></span>
      </span>`;
}

function renderCollapsible({ id, headline, paragraphs, preview = null, extras = "" }) {
  const previewSource = paragraphs[0] || "";
  const body = paragraphs.map((paragraph) => `<p>${inline(paragraph)}</p>`).join("\n");

  return `<details class="story-details" id="${escapeHtml(id)}">
      <summary class="story-summary">
        <h3>${inline(headline)}</h3>
        <p class="story-preview">${previewHtml(previewSource, preview)}</p>
        ${storyCue()}
      </summary>
      <div class="story-body">
        ${body}
        ${extras}
        <button class="story-collapse" type="button" data-story-collapse>Show less</button>
      </div>
    </details>`;
}

function renderStory(story, id) {
  const why = story.why
    ? `<aside class="callout callout-why"><span class="callout-label">Why it matters</span><p>${inline(story.why)}</p></aside>`
    : "";
  const watch = story.watch
    ? `<aside class="callout callout-watch"><span class="callout-label">Watch the framing</span><p>${inline(story.watch)}</p></aside>`
    : "";
  const source = story.source
    ? `<p class="source">${escapeHtml(story.sourceLabel || "Source")}: ${escapeHtml(story.source)}</p>`
    : "";

  return `<article class="story">
    ${renderCollapsible({
      id,
      headline: story.headline,
      paragraphs: story.paragraphs,
      preview: story.preview,
      extras: `${why}\n    ${watch}\n    ${source}`,
    })}
  </article>`;
}

function renderExplainer(section) {
  const story = section.stories[0];
  if (!story) return "";
  const source = story.source
    ? `<p class="source">${escapeHtml(story.sourceLabel || "Source")}: ${escapeHtml(story.source)}</p>`
    : "";
  return `<section class="section explainer" id="${escapeHtml(section.id)}">
    <p class="explainer-kicker">Weekly explainer · How It Works</p>
    <h2 class="section-title">${escapeHtml(section.label)}</h2>
    ${renderCollapsible({
      id: `${section.id}-story`,
      headline: story.headline,
      paragraphs: story.paragraphs,
      preview: story.preview,
      extras: source,
    })}
  </section>`;
}

function renderEditionBody(edition) {
  return edition.sections
    .map((section) => {
      if (section.explainer) return renderExplainer(section);
      const stories = section.stories
        .map((story, index) => renderStory(story, `${section.id}-story-${index + 1}`))
        .join("\n");
      return `<section class="section" id="${escapeHtml(section.id)}">
        <h2 class="section-title">${escapeHtml(section.title)}</h2>
        ${stories}
      </section>`;
    })
    .join("\n");
}

function footer(edition) {
  return `<footer class="site-footer">
    <p>${escapeHtml(SITE_NAME)} · ${escapeHtml(SITE_SUBTITLE)}</p>
    <p>Prepared for Rosalee, Violet, and Hunter · ${escapeHtml(edition.dateLabel)}</p>
  </footer>`;
}

function renderEditionPage(edition, { isHome }) {
  const pageTitle = isHome
    ? `${SITE_NAME} · ${edition.dateLabel}`
    : `${edition.dateLabel} · ${SITE_NAME}`;
  const description = `${SITE_NAME}: ${SITE_SUBTITLE}. ${edition.dateLabel}.`;
  const body = `${masthead(edition)}
  ${jumpNav(edition)}
  <main id="content" class="edition">
    <div class="edition-body">
      ${renderEditionBody(edition)}
    </div>
  </main>
  ${footer(edition)}`;

  return layout({ title: pageTitle, description, body });
}

function renderArchivePage(editions) {
  const latest = editions[0];
  const items = editions
    .map((edition) => {
      const extra = edition.hasExplainer ? " · How It Works" : "";
      return `<li class="archive-item">
        <a href="/editions/${escapeHtml(edition.slug)}/">
          <span class="archive-date">${escapeHtml(edition.dateLabel)}</span>
          <span class="archive-label">${escapeHtml(edition.title.replace(/^The Shortlist\s+[—-]\s+/, ""))} · ${edition.storyCount} stories${extra}</span>
        </a>
      </li>`;
    })
    .join("\n");

  const body = `<header class="site-header">
    <div class="topbar">
      <a href="/">${escapeHtml(SITE_NAME)}</a>
      <div class="topbar-actions">
        <a href="/">Latest edition</a>
        <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="false">Dark mode</button>
      </div>
    </div>
    <div class="masthead">
      <h1 class="site-title"><a href="/">${escapeHtml(SITE_NAME)}</a></h1>
      <p class="subtitle">${escapeHtml(SITE_SUBTITLE)}</p>
    </div>
  </header>
  <main id="content" class="archive">
    <div class="archive-body">
      <h2 class="page-heading">Archive</h2>
      <p class="page-lead">Every published edition, newest first.</p>
      <ol class="archive-list">
        ${items}
      </ol>
    </div>
  </main>
  ${footer(latest)}`;

  return layout({
    title: `Archive · ${SITE_NAME}`,
    description: `Archive of ${SITE_NAME} editions.`,
    body,
  });
}

function renderNotFound() {
  const body = `<header class="site-header">
    <div class="topbar">
      <a href="/">${escapeHtml(SITE_NAME)}</a>
      <div class="topbar-actions">
        <a href="/archive/">Archive</a>
        <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="false">Dark mode</button>
      </div>
    </div>
    <div class="masthead">
      <h1 class="site-title"><a href="/">${escapeHtml(SITE_NAME)}</a></h1>
      <p class="subtitle">${escapeHtml(SITE_SUBTITLE)}</p>
    </div>
  </header>
  <main id="content" class="not-found">
    <div class="not-found-body">
      <h2 class="page-heading">Page not found</h2>
      <p class="page-lead">That page is not in this edition. Return to the <a href="/">latest briefing</a> or browse the <a href="/archive/">archive</a>.</p>
    </div>
  </main>
  <footer class="site-footer">
    <p>${escapeHtml(SITE_NAME)} · ${escapeHtml(SITE_SUBTITLE)}</p>
  </footer>`;

  return layout({
    title: `Page not found · ${SITE_NAME}`,
    description: `Page not found on ${SITE_NAME}.`,
    body,
  });
}

function writeFile(path, contents) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function build() {
  const editions = loadEditions();
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, "assets"), { recursive: true });

  copyFileSync(join(ROOT, "src", "styles.css"), join(DIST, "assets", "styles.css"));
  copyFileSync(join(ROOT, "src", "theme.js"), join(DIST, "assets", "theme.js"));
  copyFileSync(join(ROOT, "src", "stories.js"), join(DIST, "assets", "stories.js"));
  copyFileSync(join(ROOT, "public", "favicon.svg"), join(DIST, "favicon.svg"));
  copyFileSync(join(ROOT, "CNAME"), join(DIST, "CNAME"));
  writeFileSync(join(DIST, ".nojekyll"), "");

  const latest = editions[0];
  writeFile(join(DIST, "index.html"), renderEditionPage(latest, { isHome: true }));
  writeFile(join(DIST, "archive", "index.html"), renderArchivePage(editions));
  writeFile(join(DIST, "404.html"), renderNotFound());

  for (const edition of editions) {
    writeFile(
      join(DIST, "editions", edition.slug, "index.html"),
      renderEditionPage(edition, { isHome: false }),
    );
  }

  const storyTotal = latest.storyCount;
  console.log(
    `Built ${editions.length} edition(s). Latest: ${latest.slug} (${storyTotal} stories${latest.hasExplainer ? " + How It Works" : ""}).`,
  );
}

build();
