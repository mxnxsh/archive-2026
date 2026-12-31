# 2026 Archive

A personal archive of my 2026: every public contribution GitHub recorded, the nine repositories I started, the months that stayed empty, and the days of the week the work actually happened on.

Live: https://mxnxsh.github.io/archive-2026/

Built for the DEV New Year Challenge, prompt **Build Your 2026 Archive**.

## What it is

A single static page. No framework, no build step, no tracking, no third-party requests at runtime. The page loads one JSON file and draws everything from it: a 365-cell contribution grid, a monthly bar chart with notes, a project timeline, a weekday breakdown, a language split and the posts I have published.

Everything on the page is generated from data, not typed in by hand:

| Figure | Where it comes from |
| --- | --- |
| Contributions per day (the grid) | My public GitHub contribution graph for 2026 |
| Total contributions, active days, busiest day | Summed from the same grid |
| Repositories started in 2026 | GitHub REST API, filtered by `created_at` |
| Commits per repository | GitHub REST API, default branch, 2026 only |
| Primary languages | GitHub REST API `languages` endpoint |
| Posts | DEV Community API |

The only hand-written text is the month notes, which describe things the data cannot show (a repository starting on a particular day, leaving a job).

## Regenerating the data

```bash
node fetch-data.mjs
```

No dependencies. It reads the public GitHub API and the DEV API, unauthenticated, and rewrites `data.json`. Unauthenticated GitHub API calls are rate limited to 60 per hour, which is enough for one run (about 20 calls).

## Files

- `index.html` — structure and the closing note
- `styles.css` — all styling, no framework
- `app.js` — reads `data.json` and renders every section
- `data.json` — the generated archive data
- `fetch-data.mjs` — the generator

## Notes on honesty

Nothing here is padded. January to April hold five contributions between them, my longest streak is three days, and both facts are on the page in the same size type as the good numbers. That is the point of an archive.

## Deploying

The site is served from the repository root by GitHub Pages. Push to `main` and it redeploys.
