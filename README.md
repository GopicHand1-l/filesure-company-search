# FileSure – Indian Company Intelligence Search

Open-access search tool over `public/assets/aistudio/companies_fad7d590.csv` (600 unique Indian company records, 10 states, 4 statuses, 90 renamed entities). No login, backend database, or API key required.

## What it does

- Loads and validates the CSV client-side with **PapaParse**, deduplicating strictly by `company_number` (CIN) while keeping distinct companies that share identical registered names.
- Searches by registered company name, previous registered name (`old_name`), exact CIN, partial CIN, and spelling variations using deterministic matching plus **Fuse.js**.
- Filters together by **State** (type-to-filter dropdown, e.g., `Telangana`) and **Company status** (`All statuses`, `Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`), plus record scope (`All`, `Renamed`, `Shared names`).
- When a selected state has zero matches but the company exists in other states, names those states with one-click buttons to switch.
- Displays results as Cards (default) or Table view with match highlighting, copyable CINs, sorting, pagination (24/page), CSV export, and a slide-over detail drawer with deterministic 21-character CIN decoding and same-name sibling links.

## How search ranks

1. Exact CIN (`company_number`)
2. Exact current registered name (with `Pvt`/`Private`, `Ltd`/`Limited`, `Co`/`Company`, `Ind`/`India` normalization)
3. Exact previous registered name (`old_name`)
4. Partial CIN (prefix ranked before substring)
5. Partial / token match on current name
6. Partial / token match on previous name
7. Fuzzy match on current name (Fuse.js, `threshold: 0.35`, skipped for CIN/numeric-shaped queries)
8. Fuzzy match on previous name (Fuse.js, `threshold: 0.35`)

## What I decided not to build

- **Authentication / user accounts** — the registry tool is intentionally open to everyone with no sign-in wall.
- **Backend API or database** — a 600-row static CSV runs fast directly in the browser without hosting extra infrastructure.
- **Live MCA/government registry sync** — only the uploaded CSV dataset is searched; no mock or fabricated external records are added.
- **Merging duplicate company names** — identical names in different states/CINs are legal separate entities and are never combined.

## Known limits

- Static 600-company dataset loaded on the client; not connected to live Ministry of Corporate Affairs filings.
- Multi-word fuzzy searches currently run on every keystroke (`~26 ms` average, `~111 ms` worst case on `Manthan Logistics Private Limited` across 600 rows in local `tsx` benchmark). Larger datasets (>2,000 rows) would benefit from debouncing or `useDeferredValue`.
- Inline `×` clear button inside `FilterSelect` has `tabIndex={-1}` (keyboard users can still open the dropdown and select `All states` / `All statuses`).
- Focus is not yet trapped inside the `CompanyDetailDrawer` when open; `Escape` closes it.
- Unused legacy components `src/components/FilterPanel.tsx` and `src/components/SearchBar.tsx` remain in the repo from the earlier sidebar layout.
- Automated checks run in this repo are `tsc --noEmit`, `vite build`, and scripted `tsx` search/filter tests over the real CSV; no browser E2E test suite (e.g., Playwright/Cypress) is included.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # outputs to dist/
```
