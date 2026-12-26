# The Shortlist

Curated family news for Rosalee, Violet, and Hunter. The live site is [shortlist.ksjohnsons.com](https://shortlist.ksjohnsons.com).

This repository builds a self-contained static site and publishes it with GitHub Pages.

## Add a new edition

1. Copy the latest file in `editions/` to a new Markdown file named for the publication date, for example `editions/2026-12-29.md`.
2. Keep the same structure: title, date line, section headings (`##`), story headlines (`###`), **Why it matters**, optional **Watch the framing**, and a plain-text `*Source: ...*` line. Do not add links to outside news sites. The build automatically writes a one- or two-sentence preview from each article’s opening paragraph, including the weekly How It Works explainer.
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
