# FileSure – Review Q&A, Performance Benchmark & Pre-Submission Audit

This Markdown file captures the troubleshooting, accessibility, interview-prep, and repo-audit prompts and answers for this session.

---

## 1. The live link shows a 404. My files are in `[folder names]`. What's wrong with my setup?

In a Vite app (`vite build`), the production build outputs static files into `dist/` — not `src/`. Common causes of a 404 on static hosts:
- **Wrong publish/output directory**: Pointing the host at `src/` or the repo root instead of `dist/`.
- **Missing build step**: Uploading source files directly without running `npm run build`.
- **Missing SPA rewrite**: On sub-paths, static hosts return 404 unless configured to serve `index.html`.
- **Wrong `base` path**: Deploying to a sub-path (like GitHub Pages `username.github.io/repo-name/`) without setting `base: '/repo-name/'` in `vite.config.ts`. Note that in this repo `COMPANIES_CSV_URL` is `/assets/aistudio/companies_fad7d590.csv` (root-relative), so deploying under a sub-path requires prefixing with `import.meta.env.BASE_URL`.

## 2. Page opens but no companies show up. Here's the console error: `[paste]`. What does it mean?

Because no specific console error was pasted, check the exact failure point in `src/services/csvLoader.ts`:
- **`HTTP 404` / failed to fetch `/assets/aistudio/companies_fad7d590.csv`**: `public/assets/aistudio/companies_fad7d590.csv` was not copied into `dist/` or the host serves from a sub-path.
- **CORS / MIME error**: Opening `dist/index.html` via `file://` instead of a web server (`fetch()` is blocked on `file://`).
- **`Missing required columns`**: CSV header doesn't include all 7 expected fields (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`).
- **JS module error**: Host didn't serve built `.js` assets from `dist/assets/` with `application/javascript`.

## 3. It works on my laptop but not on the live site. What's different between the two?

- **Dev server vs static bundle**: `npm run dev` serves directly from `src/` + `public/`; the live host serves the compiled `dist/` folder.
- **URL root path**: Local runs at `http://localhost:3000/`, whereas live hosts may mount at a sub-path (breaking root-relative `/assets/...` fetches).
- **Case-sensitive file paths**: Linux hosts are case-sensitive; macOS/Windows filesystems often aren't.
- **Caching & environment**: Stale browser/CDN cache, or un-pushed local edits that were never rebuilt/deployed.

## 4. I pushed the fix but the live site still shows the old one. Why?

- The deploy pipeline didn't run or failed (check build logs).
- The host is connected to a different branch than the one you pushed to.
- In AI Studio, pushing to GitHub and publishing the live app are **separate actions** — you must click **Publish** again to redeploy the live site.
- Browser/CDN cache is serving an older `index.html` or asset bundle (hard refresh or test in an incognito window).

## 5. Search feels slow when I type fast. Measure it first, then tell me if it's worth fixing.

Measured directly via `npx tsx` against the real 600-company CSV (`public/assets/aistudio/companies_fad7d590.csv`):

| Query | Time (ms) | Results |
| :--- | ---: | ---: |
| `k` | 33.78 | 142 |
| `ka` | 4.24 | 98 |
| `kav` | 52.61 | 28 |
| `kave` | 19.52 | 28 |
| `kaver` | 13.87 | 28 |
| `kaveri` | 17.55 | 28 |
| `kaveriy` | 10.37 | 28 |
| `kaveriya` | 10.63 | 28 |
| `kaveriya t` | 21.61 | 28 |
| `kaveriya tr` | 15.49 | 10 |
| `kaveriya trd` | 13.19 | 6 |
| `kaveriya trdi` | 14.40 | 6 |
| `kaveriya trdin` | 13.15 | 6 |
| `kaveriya trding` | 17.11 | 6 |
| `U63241UP2023PTC100000` | 0.63 | 1 |
| `MH2019` | 0.17 | 1 |
| `Everline Foods Pvt Ltd` | 91.85 | 1 |
| `Manthan Logistics Private Limited` | 110.76 | 8 |

- **Average:** `25.61 ms` | **Worst case:** `110.76 ms` (`Manthan Logistics Private Limited`)
- **Why:** Even when exact matches exist, both Fuse.js indexes (`nameFuse` and `oldNameFuse`) still scan all 600 records on long multi-word queries.
- **Worth fixing?** For 600 rows, CIN/short lookups feel instant; only long multi-word typing crosses 1 frame (`16.6 ms`) up to `~111 ms`. A small `useDeferredValue` or `120–150 ms` debounce is worthwhile if typing long names feels laggy or if the CSV grows past ~2,000 rows.

## 6. Two companies look almost the same in results. How will a user know which one is theirs? (Suggestions, don't change yet)

Already shown: distinct **CIN** (top of card + copy button), **State**, **Incorporation date**, **Status**, **Paid-up capital**, and **Shared by N distinct CINs · Compare all**.

Additional ideas (not yet changed):
1. Show a quiet **Private vs Public** label (`PTC` / `PLC` decoded from the CIN) right beside the incorporation year.
2. Add a subtle **previous-name diff callout** when only one of the matching entities was renamed.
3. Highlight the **differing fields** (State, Year, Status, Capital) inside the `Compare all` drawer view in a side-by-side matrix.

## 7. If someone picks a state and gets nothing, but the company exists in another state, tell them that.

**Implemented** in `src/types/company.ts`, `src/services/searchEngine.ts`, `src/components/CompanyResults.tsx`, `src/components/EmptyState.tsx`, and `src/App.tsx`:
- Added `allMatchingStateCounts` to `SearchOutcome` (counts per state across all query matches, ignoring the active State/Status filters).
- When `results.length === 0` with a `selectedState` active and matches exist in other states, `EmptyState` now renders `"No matching companies in <State>"`, lists the exact other states with counts, and provides one-click buttons to switch straight to that state (clearing Status only if that state has no matches for the current status).

## 8. Go through the page using only the keyboard. What can't I reach?

Real audit of current components:
1. **Fixed during this turn — Table view rows (`src/components/CompanyResults.tsx`)**: Previously `<tr>` only had `onClick`, so keyboard users couldn't open the detail drawer from Table view. Now rows have `tabIndex={0}`, `Enter`/`Space` handling, and a visible focus ring.
2. **Still limited — Inline clear `×` button in `FilterSelect.tsx`**: Uses `<span role="button" tabIndex={-1}>` inside the trigger `<button>`, so Tab skips it. Workaround: press `Enter`/`Space` on the dropdown and select `All states` / `All statuses`.
3. **Still limited — Focus trap in `CompanyDetailDrawer.tsx`**: `Escape` closes the drawer, but Tab isn't trapped inside the drawer and focus isn't moved into it automatically when opened.

## 9. Explain how the fuzzy search works like I have to say it in an interview, then ask me questions to check I got it.

**Interview answer:**
> "Instead of feeding everything straight into fuzzy search, I built a two-layer hybrid pipeline on the 600-row CSV. First, I normalize text (lowercasing, stripping punctuation, collapsing whitespace) and expand Indian corporate abbreviations (`Pvt`→`Private`, `Ltd`→`Limited`), while keeping original strings for display. At query time, deterministic checks run first so an exact CIN hits an O(1) map lookup (highest priority), followed by exact current name, exact previous name, partial CIN, and partial/token matches on current and previous names. Only for non-CIN queries of 3+ characters do I fall back to two separate Fuse.js indexes (one for current names, one for previous names, threshold `0.35`, weighted 65% normalized / 35% expanded). Skipping Fuse on numeric/CIN-shaped queries prevents noisy false positives when someone searches a non-existent CIN. Results are deduplicated strictly by `company_number` so different companies with identical names are never merged."

**Check questions:**
1. Why do we skip Fuse.js when the query looks like a CIN (e.g., `U99999MH2099PTC999999`)?
2. Why keep both `normalizedName` and `canonicalName` instead of just replacing `Pvt` with `Private` in the display name?
3. If a company matches on both a fuzzy name hit and an exact `old_name` hit, which rank tier does it keep and how is that enforced?

## 10. Write a short README: what it does, how search ranks, what I decided not to build, and known limits. Don't claim anything we haven't tested.

Updated `README.md` with those exact four concise sections, reporting only verified behavior and real measurements/limitations (including stating explicitly that there is no browser E2E test suite).

## 11. Check the repo before I submit: any leftover files, secrets, broken links, or missing `ai-chats` folder?

Actual scan results:
- **Secrets:** None found (`.env.example` holds only placeholder values `MY_GEMINI_API_KEY` and `MY_APP_URL`; no API keys in source).
- **Asset / CSV link:** `public/assets/aistudio/companies_fad7d590.csv` exists and matches `/assets/aistudio/companies_fad7d590.csv` in `src/services/csvLoader.ts`.
- **`ai-chats/` folder:** Present (`ai-chats/filesure-company-search.md` and `ai-chats/filesure-qa-and-audit.md`).
- **Leftover unused files:** `src/components/FilterPanel.tsx` and `src/components/SearchBar.tsx` are no longer imported anywhere after the unified `HeroSearch` redesign. Safe to delete before final submission if you want a completely pruned `src/components/` folder.
