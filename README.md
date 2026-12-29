# FileSure – Indian Company Intelligence Search

A fast, open-access corporate intelligence search application built for Chartered Accountants, lawyers, business owners, and corporate researchers. Search and filter 600 Indian company records by registered name, previous name, or Corporate Identification Number (CIN) with zero login required.

## Key Features

- **Multi-Tier Company Search Engine**
  - Deterministic exact and partial matching combined with weighted **Fuse.js** fuzzy search.
  - Handles typographical errors, case differences, extra whitespace, punctuation, and Indian corporate abbreviation variations (`Pvt` / `Private`, `Ltd` / `Limited`, `Co` / `Company`).
- **Search Priority Ranking**
  1. Exact company number (CIN)
  2. Exact current registered company name
  3. Exact previous registered company name
  4. Partial company number (CIN)
  5. Partial / token match on current company name
  6. Partial / token match on previous company name
  7. Fuzzy match on current company name (Fuse.js)
  8. Fuzzy match on previous company name (Fuse.js)
- **Unified Search & Filter Command Bar**
  - Inline searchable **State** filter bar (e.g., `Telangana`, `Maharashtra`, `Karnataka`) and **Company status** filter bar (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) with live cross-filtered counts.
  - Record scope toggles (`All`, `Renamed`, `Shared names`) and multi-column sorting (Relevance, Name A–Z/Z–A, Paid-up Capital High–Low/Low–High, Incorporation Date Newest/Oldest).
- **Duplicate Registered-Name Handling**
  - Companies are keyed strictly by unique `company_number` (CIN) and are never merged when sharing identical names.
  - Displays CIN and State prominently on every card with one-click CIN copy and a **Compare all** link to inspect sibling entities.
- **Company Detail Drawer & CIN Decoder**
  - Clicking any company opens a slide-over panel with the full registry record, Indian currency formatting (`₹` exact and `Cr`/`L`), deterministically decoded 21-character CIN breakdown, and same-name sibling entities.
- **Views, Export & Accessibility**
  - Toggle between a responsive 3-column **Cards** grid and a compact **Table** view.
  - Export currently filtered results to CSV.
  - Keyboard shortcut `/` focuses the search input; `Escape` closes dropdowns and drawers.
- **Complete Edge-Case Handling**
  - Dedicated states for empty search input, no matching results (with recovery suggestions), filtered-out results, punctuation-only invalid input, overly long queries (>120 characters), and CSV load/parse errors with retry.
- **Open Public Access**
  - No authentication, sign-in, backend server, or API keys required.

## Dataset

Powered by `public/assets/aistudio/companies_fad7d590.csv` (600 unique Indian company records across 10 states, including 90 companies with previous registered names).

| Column | Description |
| :--- | :--- |
| `company_number` | Unique 21-character Corporate Identification Number (CIN) |
| `name` | Current registered company name |
| `old_name` | Previous registered company name (optional) |
| `state` | Registered state / jurisdiction |
| `incorporated` | Date of incorporation (`YYYY-MM-DD`) |
| `status` | `Active`, `Amalgamated`, `Strike Off`, or `Under Liquidation` |
| `paid_up_capital_inr` | Paid-up capital in Indian Rupees (INR) |

On load, PapaParse parses the CSV, validates all required columns, handles missing values safely, normalizes fields for search while preserving original display names, and deduplicates strictly by `company_number`.

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Fuse.js** (fuzzy search)
- **PapaParse** (CSV parsing & validation)
- **Lucide React** (icons)

## Project Structure

```text
├── public/assets/aistudio/
│   └── companies_fad7d590.csv   # Source company registry dataset
├── src/
│   ├── components/
│   │   ├── CompanyCard.tsx          # Company result card with CIN copy & match highlight
│   │   ├── CompanyDetailDrawer.tsx  # Slide-over entity detail & CIN breakdown
│   │   ├── CompanyResults.tsx       # Results toolbar, Cards/Table toggle & pagination
│   │   ├── EmptyState.tsx           # Empty, no-match, filtered, validation & CSV error states
│   │   ├── FilterPanel.tsx          # Reusable filter panel component
│   │   ├── FilterSelect.tsx         # Searchable inline State & Status filter bar
│   │   ├── Header.tsx               # Navigation bar & CSV export action
│   │   ├── HeroSearch.tsx           # Navy hero with unified search & filter command bar
│   │   ├── HighlightText.tsx        # Safe React match highlighter
│   │   ├── LoadingState.tsx         # Skeleton loading layout
│   │   └── SearchBar.tsx            # Standalone accessible search input component
│   ├── services/
│   │   ├── csvLoader.ts             # CSV fetch, validation, normalization & deduplication
│   │   └── searchEngine.ts          # Multi-tier deterministic + Fuse.js search & CSV export
│   ├── types/
│   │   └── company.ts               # Domain TypeScript interfaces
│   ├── utils/
│   │   └── normalize.ts             # Text/CIN normalization, formatting, validation & decoding
│   ├── App.tsx                      # Application state & layout shell
│   ├── index.css                    # Tailwind CSS v4 theme & utility styles
│   └── main.tsx                     # React entry point
├── index.html
├── package.json
└── vite.config.ts
```

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server (http://localhost:3000)
npm run dev

# Type-check the codebase
npm run lint

# Build for production
npm run build
```

## Verified Search Scenarios

- Exact company name (e.g., `Bluepeak Infra India Limited`)
- Single spelling typo (e.g., `Kaveriya Trding`, `Chndika Textiles`)
- Partial company name (e.g., `Bluepeak Infra`)
- Previous company name & expanded suffix (e.g., `Everline Foods Pvt Ltd`, `Everline Foods Private Limited`)
- Priority check when name matches both current and previous entities (e.g., `Udayan Healthcare Limited`)
- Exact CIN with/without spaces and case variations (e.g., `U63241UP2023PTC100000`, `u63241 up 2023 ptc 100000`)
- Partial CIN (e.g., `MH2019`) & invalid CIN (`U99999MH2099PTC999999`)
- Duplicate registered names preserved separately (e.g., `Manthan Logistics Private Limited`)
- State filter (`Telangana`), Status filter (`Active`), and combined filters (`Maharashtra` + `Active`)
- Empty input, no matches, punctuation-only input, and overly long queries (>120 characters)
