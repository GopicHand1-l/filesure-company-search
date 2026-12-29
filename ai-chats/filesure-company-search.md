# FileSure – Indian Company Intelligence Search (AI Build Chat)

> **Note:** This Markdown export captures the prompts and completed work from this AI Studio Build session. Replace or supplement it with a full export from a chat-export browser extension if your reviewer requires verbatim tool logs, and add `.md` exports of any other AI chats used for this project inside `ai-chats/`.

---

## Turn 1

### User
Build a complete, production-quality company search application for FileSure (filesure.in), an Indian corporate intelligence platform, over the uploaded `companies_fad7d590.csv` dataset (600 Indian companies).

Key requirements:
- Stack: React, TypeScript, Vite, Tailwind CSS, Fuse.js, PapaParse, Lucide React
- Fields: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`
- Parse/validate CSV, handle missing values, normalize names for search while preserving original display names, deduplicate by `company_number`, handle errors gracefully
- Multi-tier search priority: exact CIN → exact current name → exact previous name → partial CIN → partial name/previous name → fuzzy matching (Fuse.js)
- Combined State and Company status filters with clear-all button
- Company cards with match highlighting, result count, sorting, duplicate-name disambiguation
- Empty/error states for empty input, no matches, invalid input, very long queries, CSV errors, and filtered-out results
- Responsive design across desktop, laptop, tablet, and mobile

### Assistant
Built **FileSure – Indian Company Intelligence Search** against the actual `public/assets/aistudio/companies_fad7d590.csv` dataset (600 unique CIN records, 10 states, 4 statuses, 90 companies with previous names).

Implemented:
- `src/services/csvLoader.ts`: PapaParse loader with column validation, missing-value handling, normalization, and strict `company_number` deduplication.
- `src/utils/normalize.ts`: Text/CIN normalization, corporate abbreviation expansion (`Pvt`/`Private`, `Ltd`/`Limited`, `Co`/`Company`), query validation, INR/date formatting, and deterministic 21-character CIN decoding.
- `src/services/searchEngine.ts`: Multi-tier deterministic exact/partial ranking combined with weighted Fuse.js fuzzy search, cross-filtered facet counts, sorting, and CSV export.
- Modular UI components: `Header`, `HeroSearch`, `SearchBar`, `FilterPanel`, `CompanyCard`, `CompanyResults`, `CompanyDetailDrawer`, `HighlightText`, `EmptyState`, and `LoadingState`.
- Verified all search scenarios (exact name, typo, partial name, previous name, abbreviation expansion, exact/partial/invalid CIN, duplicate names, State/Status/combined filters, empty input, very long query, invalid punctuation) against the real CSV.

---

## Turn 2

### User
State: Telangana
Company status: All statuses
Give filters like these as search bars, make the app open to everyone without login, and improve the design to make it more attractive.

### Assistant
Redesigned the interface with a dark navy corporate hero and a unified floating white search & filter command bar containing:
- **Company name or CIN** input
- Searchable **State** filter bar (`FilterSelect.tsx`, type-to-filter states such as `Telangana` with live record counts)
- Searchable **Company status** filter bar (`All statuses` by default, with live cross-filtered counts)
- Primary **Search** button

Confirmed open public access with no login, account, or API key required. Expanded results to a full-width responsive 3-column card grid (with an optional Table view), refined card hover states and typography, and verified Telangana filter counts (`45` total: `24` Active, `9` Strike Off, `5` Amalgamated, `7` Under Liquidation).

---

## Turn 3

### User
Push code into GitHub and make into publish.

### Assistant
Provided inline AI Studio **GitHub** and **Publish** action buttons to connect/push the repository and deploy the application live.

---

## Turn 4

### User
There is no README in GitHub.

### Assistant
Added a comprehensive `README.md` documenting features, search priority ranking, dataset schema, tech stack, project structure, local setup commands, and verified search scenarios, and provided the **GitHub** sync button to push it.
