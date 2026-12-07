# Bucks County Business & Jobs Directory

A static GitHub Pages site: a local business directory and jobs map for Tinicum Township and the surrounding 25-mile radius in Bucks County, PA.

**Live site:** https://techmore.github.io/bucks-county-business-jobs/

## What is included

- Static HTML, CSS, and vanilla JavaScript
- Leaflet.js map with OpenStreetMap tiles
- Marker clustering for large local datasets
- 25-mile radius centered on `40.4825, -75.1069`
- Company markers, popups, and individual detail pages
- Filterable and sortable directory
- Single `companies.json` data source
- Offline source/audit notes in `sources.md`
- Data builder in `tools/build-companies.js`
- OpenStreetMap candidate importer in `tools/import-osm-businesses.js`
- Anchor employer seed script in `tools/add-anchor-employers.js`
- Hiring signal audit script in `tools/audit-hiring.js`
- Hiring review page at `hiring-audit.html`
- Data quality dashboard at `data-quality.html`
- GitHub Pages-ready root folder structure
- One-command website discovery workflow for reviewable local business website updates
- One-command hiring audit workflow for website-backed employer signal checks
- Dataset coverage exports for town-by-town enrichment planning

## Run locally

Because the site fetches `companies.json`, run it with a local web server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

### Breakfast planner

Open `home-business.html` to compare one morning, estimate griddle time, and load the 24 × 6 or 48 × 3 weekly schedule. `breakfast-menu.html` is the standalone customer menu preview. The quick comparison uses the fixed $7.99 sandwich price, the weekly plan’s coffee price, kitchen rate, and Saturday hours. Applying a griddle booking updates the kitchen hours for both mornings. The browser saves planning inputs locally.

`assets/business-model.js` holds the calculations. The quick comparison, weekly plan, and repeat-order test use the same breakfast recipe costs and fee calculation. The weekly result deducts ingredients, extra prep, card fees, any hourly kitchen rent, and weekly costs from sales. The remainder is the owner's cash before personal taxes. Owner hours are used to report hourly earnings. Afternoon service, repeat households, startup cash, and menu tests have their own results so they do not inflate the morning forecast.

Run `node tools/test-business-model.js` for the calculation checks.

## Deploy to GitHub Pages

1. Push this repository to `https://github.com/techmore/bucks-county-business-jobs`.
2. In GitHub, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and `/ (root)` folder.
5. Save. GitHub Pages will publish the static site.

## Add or update companies

Edit `companies.json`. Each company object should include:

```json
{
  "name": "Company Name",
  "slug": "company-name",
  "latitude": 40.4825,
  "longitude": -75.1069,
  "address": "Street, Town, PA ZIP",
  "total_employees": 100,
  "hiring": true,
  "years_in_business": 12,
  "best_places_score": 8.5,
  "onboarding_note": "Excellent onboarding program",
  "category": "Manufacturing",
  "website": "https://example.com",
  "description": "Short paragraph about the company.",
  "logo_url": null
}
```

Use a URL-safe `slug`. Detail pages are available through `company/index.html?slug=your-company-slug`, so new companies do not require a new HTML file.

Companies outside the 25-mile radius are automatically hidden by the map and directory scripts.

The directory supports shareable review links through query parameters such as:

```text
directory.html?town=Doylestown&website=without
directory.html?town=Quakertown&signal=positive
directory.html?town=Easton&signal=audited
```

## Rebuild the seeded directory

The current expanded directory is generated from `tools/build-companies.js`, including a seeded Peddler's Village directory from the official March 2025 map PDF.

```bash
node tools/build-companies.js && node tools/clean-data.js --write
```

After rebuilding, review `companies.json` before publishing. Entries with `data_status: "needs-website-audit"` need human or scripted verification for website, hiring status, employee count, and onboarding details.

To significantly expand candidate listings from OpenStreetMap:

```bash
node tools/import-osm-businesses.js
```

Run the OSM import after the base build. It adds broad local candidates and preserves source URLs for audit. The importer intentionally requires usable names and addresses so the public directory remains navigable.

Then add larger regional anchor employers:

```bash
node tools/add-anchor-employers.js
```

## How hiring status works (transparency)

Every business stays on the map, whether or not it has a website. Many good local employers hire by word of mouth, a sign in the window, or a Facebook page. Each dot shows one of these statuses, decided by `tools/hiring-rules.js`:

| Status | What it means |
|---|---|
| **Hiring** | Openings seen on the business's own website, Facebook page, or job system. Shows the date checked and links to the evidence. |
| **Has a careers page** | A careers page exists; current openings weren't confirmed. Large anchor employers are listed here too. |
| **Ask directly** | The careers page found belongs to a larger site the business shares (for example, shops inside Peddler's Village). |
| **No hiring info online** | We checked and found nothing online, or the business has no website. Call or stop in. This is not a negative mark. |
| **Not checked yet** | Has a website we haven't checked. |

Rules that keep it honest:

- A platform's own careers page (Facebook's link to Meta jobs, Instagram, Linktree) never counts as a local business hiring.
- Redirects from a business's own site to its own jobs site or applicant system (Workday, iCIMS, CareerPlug and similar) do count.
- Businesses that are no longer operating are left out: OpenStreetMap places tagged disused, vacant or abandoned are skipped at import, and chains that have closed every store are listed in `data/closed-chains.txt` (see `tools/closed-rules.js`). The invented sample businesses from the first build were removed; nothing is seeded without a source.
- Typical roles, skills, and hiring speed come from the industry, not from the specific business, and the site says so.

After any rebuild, import, or audit, run:

```bash
node tools/clean-data.js --write
```

## Database and business pages

- `companies.json` (current state of every business) and `data/hiring-history.jsonl` (every hiring check, append-only) are the source files kept in git.
- `node --no-warnings tools/build-db.js` builds `data/directory.sqlite` (not committed) with `businesses` and `hiring_checks` tables for querying.
- `node --no-warnings tools/build-pages.js` generates a static page per business at `company/<slug>.html`, plus `sitemap.xml` and `robots.txt`.
- A listing whose only source is the PA sales-tax licence file, with no website found for it, stays on the site and the map but its page is marked `noindex` and left out of `sitemap.xml`, because a licence alone doesn't prove a public storefront.
- The daily GitHub Action re-checks the 400 oldest listings, applies the transparency rules, rebuilds the database and pages, and publishes.
- Listing data comes from sources anyone can edit, so every value is escaped before it reaches a page and only `http(s)` links are allowed. `node --no-warnings tools/test-escaping.js` checks this with hostile records; run it after changing `assets/app.js`, `assets/pathway.js` or `tools/build-pages.js`.

Images: only freely licensed images (for example Wikimedia Commons links on OpenStreetMap) should be added. Don't copy photos from business websites.

## Audit hiring signals

Run a website audit batch to look for careers pages, job links, and hiring language:

```bash
node tools/audit-hiring.js --town Doylestown --limit 50 --update
```

To avoid re-checking records that already have a signal:

```bash
node tools/audit-hiring.js --town Doylestown --only-unaudited --limit 50 --update
```

The script writes `reports/hiring-audit.json`. With `--update`, it also adds fields such as `hiring_signal`, `hiring_confidence`, `hiring_evidence_url`, and `hiring_last_checked` to matching company records. Treat these as evidence signals, not final truth; records still need manual review before being advertised as verified.

To export CSV review queues:

```bash
node tools/export-review-queues.js
```

To export town coverage and dataset totals for planning:

```bash
node tools/export-dataset-summary.js
```

This writes `reports/dataset-summary.json` and `reports/town-coverage.csv` with website coverage, hiring audit coverage, and recommended next action by town.

To apply manually discovered websites, create `reports/website-updates.csv` with `slug,website`, then run:

```bash
node tools/apply-website-updates.js
```

After applying new websites, rerun `tools/audit-hiring.js --only-unaudited --update` to audit the new website-backed records.

For the normal hiring validation pass, run the workflow wrapper:

```bash
node tools/run-hiring-audit-workflow.js --towns Doylestown,Quakertown --limit 80
```

By default this audits only records without a prior hiring signal, updates `companies.json`, and refreshes the CSV review queues plus dataset coverage exports in `reports/`. To test the crawl without changing site data:

```bash
node tools/run-hiring-audit-workflow.js --town Doylestown --include-reviewed --limit 10 --no-update --output-prefix reports/doylestown-hiring-check
```

For a direct one-off audit with a custom report path:

```bash
node tools/audit-hiring.js --towns Doylestown,Quakertown --include-no-website --limit 50 --output reports/hiring-audit-priority.json
```

To generate candidate website matches for review:

```bash
node tools/discover-websites.js --town Doylestown --limit 50
```

This writes `reports/website-candidates.csv`. Review the candidates before applying them.

Discovery can also target several towns and write to a dedicated file:

```bash
node tools/discover-websites.js --towns Doylestown,Quakertown --limit 100 --output reports/priority-website-candidates.csv
```

Use `--append` to add another run to an existing candidate file.

To fetch candidate sites and add a verification score:

```bash
node tools/verify-website-candidates.js --input reports/priority-website-candidates.csv --output reports/priority-verified-websites.csv --min-score 12
```

This still does not update `companies.json`; it produces a stronger review queue.

To prepare update rows from verified candidates:

```bash
node tools/prepare-website-updates.js --input reports/priority-verified-websites.csv --output reports/priority-website-updates.csv --min-score 12 --min-verification-score 24
```

To prepare a reviewable update file from discovered candidates:

```bash
node tools/prepare-website-updates.js
```

The generated `reports/website-updates.csv` includes an `approved` column. Set `approved=yes` for rows you trust before running `tools/apply-website-updates.js`.

You can tighten candidate selection with:

```bash
node tools/prepare-website-updates.js --min-score 16
```

For the normal town-by-town workflow, run discovery, verification, and update-file preparation together:

```bash
node tools/run-website-discovery-workflow.js --towns Doylestown,Quakertown --limit 100 --output-prefix reports/priority-websites
```

This creates:

- `reports/priority-websites-candidates.csv`
- `reports/priority-websites-verified.csv`
- `reports/priority-websites-updates.csv`

Review the updates file, set `approved=yes` only for official websites you trust, then run:

```bash
node tools/apply-website-updates.js --input reports/priority-websites-updates.csv
```

After applying approved websites, rerun the hiring audit for the newly website-backed records:

```bash
node tools/audit-hiring.js --only-unaudited --update
```

Part of [Techmore](https://techmore.github.io/pages/repos/).
