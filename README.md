# The Shortlist

Curated family news for Rosalee, Violet, and Hunter. The live site is [shortlist.ksjohnsons.com](https://shortlist.ksjohnsons.com).

This repository builds a self-contained static site and publishes it with GitHub Pages.

## Add a new edition

1. Copy the latest file in `editions/` to a new Markdown file named for the publication date, for example `editions/2026-12-29.md`.
2. Keep the same structure: title, date line, section headings (`##`), story headlines (`###`), **Why it matters**, optional **Watch the framing**, and a plain-text `*Source: ...*` or `*Sources: ...*` line. An optional italic 1–2 sentence preview may sit directly under each headline; the build uses that as the collapsed preview and otherwise writes a one- or two-sentence preview from the article’s opening paragraph. Saturday editions may include a weekly How It Works explainer; other days can omit it. Do not add links to outside news sites.
3. Commit and push to `main`. GitHub Actions builds the site and deploys it.

Local preview:

```bash
node scripts/build.mjs
python3 -m http.server --directory dist 8080
```

## GitHub Pages

In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.

The custom domain is `shortlist.ksjohnsons.com`. The build copies the root `CNAME` file into the published site.

On the homepage and edition pages, every story starts collapsed so the briefing is easier to scan on a phone. Tap a headline or **Read more** to open the full article.
