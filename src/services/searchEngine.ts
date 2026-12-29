/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Fuse, { type FuseResultMatch } from 'fuse.js';
import type {
  CompanyRecord,
  MatchType,
  SearchFilters,
  SearchOutcome,
  SearchResultItem,
  SortOption,
} from '../types/company';
import {
  canonicalizeCorporateName,
  computeHighlightRanges,
  looksLikeCinQuery,
  normalizeCin,
  normalizeText,
  validateSearchQuery,
} from '../utils/normalize';

const MATCH_LABELS: Record<MatchType, string> = {
  exact_cin: 'Exact CIN',
  exact_name: 'Exact name',
  exact_old_name: 'Previous name',
  partial_cin: 'Partial CIN',
  partial_name: 'Name match',
  partial_old_name: 'Previous name',
  fuzzy_name: 'Close match',
  fuzzy_old_name: 'Previous name',
  browse: 'Registry record',
};

function mergeIntervals(
  intervals: ReadonlyArray<readonly [number, number]>,
): Array<[number, number]> {
  if (intervals.length === 0) return [];
  const sorted = intervals
    .map(([s, e]): [number, number] => [s, e])
    .sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr[0] <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }
  return merged;
}

function extractFuseIndices(
  matches: ReadonlyArray<FuseResultMatch> | undefined,
  key: string,
): Array<[number, number]> {
  if (!matches) return [];
  const hit = matches.find((m) => m.key === key);
  if (!hit || !hit.indices) return [];
  return mergeIntervals(hit.indices.filter(([s, e]) => e - s >= 1));
}

function passesQuickView(
  company: CompanyRecord,
  quickView: SearchFilters['quickView'],
): boolean {
  if (quickView === 'renamed') return Boolean(company.oldName);
  if (quickView === 'duplicates') return company.hasDuplicateName;
  return true;
}

function sortResults(
  items: SearchResultItem[],
  sortBy: SortOption,
): SearchResultItem[] {
  const copy = [...items];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'name_asc':
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber)
        );
      case 'name_desc':
        return (
          b.company.name.localeCompare(a.company.name) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber)
        );
      case 'capital_desc': {
        const capA = a.company.paidUpCapitalInr ?? -1;
        const capB = b.company.paidUpCapitalInr ?? -1;
        return capB - capA || a.company.name.localeCompare(b.company.name);
      }
      case 'capital_asc': {
        const capA = a.company.paidUpCapitalInr ?? Number.POSITIVE_INFINITY;
        const capB = b.company.paidUpCapitalInr ?? Number.POSITIVE_INFINITY;
        return capA - capB || a.company.name.localeCompare(b.company.name);
      }
      case 'incorporated_desc': {
        const tsA = a.company.incorporatedTimestamp ?? Number.NEGATIVE_INFINITY;
        const tsB = b.company.incorporatedTimestamp ?? Number.NEGATIVE_INFINITY;
        return tsB - tsA || a.company.name.localeCompare(b.company.name);
      }
      case 'incorporated_asc': {
        const tsA = a.company.incorporatedTimestamp ?? Number.POSITIVE_INFINITY;
        const tsB = b.company.incorporatedTimestamp ?? Number.POSITIVE_INFINITY;
        return tsA - tsB || a.company.name.localeCompare(b.company.name);
      }
      case 'relevance':
      default:
        if (a.rankTier !== b.rankTier) return a.rankTier - b.rankTier;
        if (a.score !== b.score) return a.score - b.score;
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber)
        );
    }
  });
  return copy;
}

/**
 * Multi-tier corporate intelligence search engine combining deterministic
 * exact/partial CIN & name ranking with carefully weighted Fuse.js fuzzy matching.
 */
export class CompanySearchEngine {
  private readonly records: CompanyRecord[];
  private readonly nameFuse: Fuse<CompanyRecord>;
  private readonly oldNameFuse: Fuse<CompanyRecord>;
  private readonly recordsByCin: Map<string, CompanyRecord>;
  private readonly siblingsByName: Map<string, CompanyRecord[]>;

  constructor(records: CompanyRecord[]) {
    this.records = records;
    this.recordsByCin = new Map();
    this.siblingsByName = new Map();

    for (const rec of records) {
      this.recordsByCin.set(rec.normalizedCin, rec);
      const list = this.siblingsByName.get(rec.normalizedName) ?? [];
      list.push(rec);
      this.siblingsByName.set(rec.normalizedName, list);
    }

    // Separate Fuse index for current registered names
    this.nameFuse = new Fuse(records, {
      keys: [
        { name: 'normalizedName', weight: 0.65 },
        { name: 'canonicalName', weight: 0.35 },
      ],
      threshold: 0.35,
      distance: 100,
      ignoreLocation: true,
      includeScore: true,
      includeMatches: true,
      minMatchCharLength: 2,
      shouldSort: true,
    });

    // Separate Fuse index strictly over records with a previous name
    const renamedRecords = records.filter((r) => Boolean(r.oldName));
    this.oldNameFuse = new Fuse(renamedRecords, {
      keys: [
        { name: 'normalizedOldName', weight: 0.65 },
        { name: 'canonicalOldName', weight: 0.35 },
      ],
      threshold: 0.35,
      distance: 100,
      ignoreLocation: true,
      includeScore: true,
      includeMatches: true,
      minMatchCharLength: 2,
      shouldSort: true,
    });
  }

  /**
   * Returns all distinct companies sharing the exact same registered name.
   */
  public getSameNameCompanies(company: CompanyRecord): CompanyRecord[] {
    return (this.siblingsByName.get(company.normalizedName) ?? []).filter(
      (c) => c.companyNumber !== company.companyNumber,
    );
  }

  /**
   * Computes ranked matches for a validated non-empty query string.
   * Priority order:
   *   1. Exact company number (CIN)
   *   2. Exact current company name
   *   3. Exact previous company name
   *   4. Partial company number (CIN)
   *   5. Partial / token-all current company name
   *   6. Partial / token-all previous company name
   *   7. Fuzzy current company name (Fuse.js)
   *   8. Fuzzy previous company name (Fuse.js)
   */
  private matchRecords(trimmedQuery: string): SearchResultItem[] {
    const queryNorm = normalizeText(trimmedQuery);
    const queryCanonical = canonicalizeCorporateName(trimmedQuery);
    const queryCin = normalizeCin(trimmedQuery);
    const queryTokens = queryNorm.split(' ').filter(Boolean);
    const canonicalTokens = queryCanonical.split(' ').filter(Boolean);
    const isCinLike = looksLikeCinQuery(trimmedQuery);

    // Map ensures each company_number appears at most once with its best rank tier
    const bestByCin = new Map<string, SearchResultItem>();

    const recordCandidate = (item: SearchResultItem) => {
      const key = item.company.normalizedCin;
      const existing = bestByCin.get(key);
      if (
        !existing ||
        item.rankTier < existing.rankTier ||
        (item.rankTier === existing.rankTier && item.score < existing.score)
      ) {
        bestByCin.set(key, item);
      }
    };

    // Tier 1: Exact CIN match (O(1) lookup)
    if (queryCin.length >= 10) {
      const exactCinMatch = this.recordsByCin.get(queryCin);
      if (exactCinMatch) {
        recordCandidate({
          company: exactCinMatch,
          matchType: 'exact_cin',
          matchLabel: MATCH_LABELS.exact_cin,
          rankTier: 1,
          score: 0,
          matchedField: 'cin',
          highlightRanges: [[0, exactCinMatch.companyNumber.length - 1]],
        });
      }
    }

    // Deterministic scan for exact names, exact previous names, partial CINs, and substring/token matches
    for (const rec of this.records) {
      // Tier 2: Exact current company name
      if (
        rec.normalizedName === queryNorm ||
        rec.canonicalName === queryCanonical
      ) {
        recordCandidate({
          company: rec,
          matchType: 'exact_name',
          matchLabel: MATCH_LABELS.exact_name,
          rankTier: 2,
          score: rec.normalizedName === queryNorm ? 0 : 0.01,
          matchedField: 'name',
          highlightRanges: [[0, rec.name.length - 1]],
        });
        continue;
      }

      // Tier 3: Exact previous company name
      if (
        rec.oldName &&
        (rec.normalizedOldName === queryNorm ||
          rec.canonicalOldName === queryCanonical)
      ) {
        recordCandidate({
          company: rec,
          matchType: 'exact_old_name',
          matchLabel: MATCH_LABELS.exact_old_name,
          rankTier: 3,
          score: rec.normalizedOldName === queryNorm ? 0 : 0.01,
          matchedField: 'old_name',
          highlightRanges: [[0, rec.oldName.length - 1]],
        });
        continue;
      }

      // Tier 4: Partial CIN match
      if (queryCin.length >= 3) {
        const cinIdx = rec.normalizedCin.indexOf(queryCin);
        if (cinIdx !== -1 && rec.normalizedCin !== queryCin) {
          const isPrefix = cinIdx === 0;
          recordCandidate({
            company: rec,
            matchType: 'partial_cin',
            matchLabel: MATCH_LABELS.partial_cin,
            rankTier: 4,
            score: isPrefix ? 0.02 : 0.1 + cinIdx / rec.normalizedCin.length,
            matchedField: 'cin',
            highlightRanges: [[cinIdx, cinIdx + queryCin.length - 1]],
          });
          continue;
        }
      }

      // Skip name substring checks for strongly numeric/CIN-shaped queries
      if (isCinLike) continue;

      // Tier 5: Partial / token-all current company name match
      const nameSubstringIdx = rec.normalizedName.indexOf(queryNorm);
      const canonicalSubstringIdx = rec.canonicalName.indexOf(queryCanonical);
      const allNameTokensPresent =
        canonicalTokens.length > 0 &&
        canonicalTokens.every((t) => rec.canonicalName.includes(t));

      if (
        nameSubstringIdx !== -1 ||
        canonicalSubstringIdx !== -1 ||
        allNameTokensPresent
      ) {
        const idx =
          nameSubstringIdx !== -1 ? nameSubstringIdx : canonicalSubstringIdx;
        const score =
          idx === 0
            ? 0.02
            : idx > 0
              ? 0.08 + idx / Math.max(rec.normalizedName.length, 1)
              : 0.18 +
                (rec.canonicalName.length - queryCanonical.length) /
                  Math.max(rec.canonicalName.length, 1) *
                  0.1;

        recordCandidate({
          company: rec,
          matchType: 'partial_name',
          matchLabel: MATCH_LABELS.partial_name,
          rankTier: 5,
          score,
          matchedField: 'name',
          highlightRanges: computeHighlightRanges(rec.name, trimmedQuery),
        });
        continue;
      }

      // Tier 6: Partial / token-all previous company name match
      if (rec.oldName) {
        const oldSubstringIdx = rec.normalizedOldName.indexOf(queryNorm);
        const oldCanonicalIdx = rec.canonicalOldName.indexOf(queryCanonical);
        const allOldTokensPresent =
          canonicalTokens.length > 0 &&
          canonicalTokens.every((t) => rec.canonicalOldName.includes(t));

        if (
          oldSubstringIdx !== -1 ||
          oldCanonicalIdx !== -1 ||
          allOldTokensPresent
        ) {
          const idx =
            oldSubstringIdx !== -1 ? oldSubstringIdx : oldCanonicalIdx;
          const score =
            idx === 0
              ? 0.03
              : idx > 0
                ? 0.09 + idx / Math.max(rec.normalizedOldName.length, 1)
                : 0.2;

          recordCandidate({
            company: rec,
            matchType: 'partial_old_name',
            matchLabel: MATCH_LABELS.partial_old_name,
            rankTier: 6,
            score,
            matchedField: 'old_name',
            highlightRanges: computeHighlightRanges(rec.oldName, trimmedQuery),
          });
        }
      }
    }

    // Tiers 7 & 8: Fuzzy matching via Fuse.js (for spelling mistakes / variations)
    // Skip fuzzy name matching for pure CIN/numeric queries so invalid CINs return empty state cleanly.
    if (!isCinLike && queryTokens.length > 0 && queryNorm.length >= 3) {
      const fuzzyNameHits = this.nameFuse.search(queryCanonical);
      for (const hit of fuzzyNameHits) {
        const score = hit.score ?? 1;
        if (score > 0.36) continue;
        if (bestByCin.has(hit.item.normalizedCin)) continue;

        const fallbackRanges = computeHighlightRanges(
          hit.item.name,
          trimmedQuery,
        );
        const fuseRanges = extractFuseIndices(hit.matches, 'normalizedName');

        recordCandidate({
          company: hit.item,
          matchType: 'fuzzy_name',
          matchLabel: MATCH_LABELS.fuzzy_name,
          rankTier: 7,
          score,
          matchedField: 'name',
          highlightRanges:
            fallbackRanges.length > 0 ? fallbackRanges : fuseRanges,
        });
      }

      const fuzzyOldHits = this.oldNameFuse.search(queryCanonical);
      for (const hit of fuzzyOldHits) {
        const score = hit.score ?? 1;
        if (score > 0.36) continue;
        if (bestByCin.has(hit.item.normalizedCin)) continue;
        if (!hit.item.oldName) continue;

        const fallbackRanges = computeHighlightRanges(
          hit.item.oldName,
          trimmedQuery,
        );
        const fuseRanges = extractFuseIndices(hit.matches, 'normalizedOldName');

        recordCandidate({
          company: hit.item,
          matchType: 'fuzzy_old_name',
          matchLabel: MATCH_LABELS.fuzzy_old_name,
          rankTier: 8,
          score,
          matchedField: 'old_name',
          highlightRanges:
            fallbackRanges.length > 0 ? fallbackRanges : fuseRanges,
        });
      }
    }

    return Array.from(bestByCin.values());
  }

  /**
   * Executes search + combined State/Status/QuickView filters + sorting + dynamic facet counts.
   */
  public search(
    rawQuery: string,
    filters: SearchFilters,
    sortBy: SortOption,
  ): SearchOutcome {
    const startTime = performance.now();
    const validation = validateSearchQuery(rawQuery);

    if (
      validation.status === 'invalid_chars' ||
      validation.status === 'too_long'
    ) {
      return {
        validation,
        results: [],
        unfilteredMatchCount: 0,
        stateCounts: {},
        statusCounts: {},
        allMatchingStateCounts: {},
        queryTimeMs: performance.now() - startTime,
      };
    }

    // Build candidate pool: either browse all records (empty query) or ranked search matches
    const basePool: SearchResultItem[] =
      validation.status === 'empty'
        ? this.records.map((company) => ({
            company,
            matchType: 'browse',
            matchLabel: MATCH_LABELS.browse,
            rankTier: 10,
            score: 0,
            matchedField: 'none',
            highlightRanges: [],
          }))
        : this.matchRecords(validation.trimmed);

    // Apply quickView scope first (All / Renamed / Duplicate names)
    const scopedPool = basePool.filter((item) =>
      passesQuickView(item.company, filters.quickView),
    );

    const unfilteredMatchCount = scopedPool.length;

    // Cross-filtered facet counts so each dropdown shows realistic counts
    const stateCounts: Record<string, number> = {};
    const statusCounts: Record<string, number> = {};
    const allMatchingStateCounts: Record<string, number> = {};

    for (const item of scopedPool) {
      allMatchingStateCounts[item.company.state] =
        (allMatchingStateCounts[item.company.state] ?? 0) + 1;

      const matchesState =
        !filters.state || item.company.state === filters.state;
      const matchesStatus =
        !filters.status || item.company.status === filters.status;

      if (matchesStatus) {
        stateCounts[item.company.state] =
          (stateCounts[item.company.state] ?? 0) + 1;
      }
      if (matchesState) {
        statusCounts[item.company.status] =
          (statusCounts[item.company.status] ?? 0) + 1;
      }
    }

    // Apply combined State + Status filters
    const filtered = scopedPool.filter((item) => {
      if (filters.state && item.company.state !== filters.state) return false;
      if (filters.status && item.company.status !== filters.status) return false;
      return true;
    });

    const effectiveSort: SortOption =
      validation.status === 'empty' && sortBy === 'relevance'
        ? 'name_asc'
        : sortBy;

    const sorted = sortResults(filtered, effectiveSort);

    return {
      validation,
      results: sorted,
      unfilteredMatchCount,
      stateCounts,
      statusCounts,
      allMatchingStateCounts,
      queryTimeMs: performance.now() - startTime,
    };
  }
}

/**
 * Generates and downloads a real CSV file of the currently displayed results.
 */
export function exportResultsToCsv(items: SearchResultItem[], queryLabel: string) {
  const headers = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr',
  ];

  const escapeCsvCell = (value: string | number | null): string => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = items.map(({ company }) =>
    [
      company.companyNumber,
      company.name,
      company.oldName ?? '',
      company.state,
      company.incorporated,
      company.status,
      company.paidUpCapitalInr ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = queryLabel
    ? queryLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32)
    : 'registry';
  link.href = url;
  link.download = `filesure-${slug || 'results'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
