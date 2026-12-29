/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CompanyRecord {
  /** Unique Corporate Identification Number (CIN) used as the primary key */
  companyNumber: string;
  /** Original registered company name preserved verbatim for display */
  name: string;
  /** Previous registered name, if available */
  oldName: string | null;
  /** Registered state or union territory */
  state: string;
  /** Original incorporation date string (YYYY-MM-DD) */
  incorporated: string;
  /** Parsed UTC timestamp for sorting, or null if invalid/missing */
  incorporatedTimestamp: number | null;
  /** Incorporation year derived from date string or CIN */
  incorporatedYear: number | null;
  /** Company status from the registry CSV */
  status: string;
  /** Paid-up capital in INR, or null if missing/invalid */
  paidUpCapitalInr: number | null;
  /** Normalized fields for deterministic & fuzzy searching */
  normalizedName: string;
  canonicalName: string;
  normalizedOldName: string;
  canonicalOldName: string;
  normalizedCin: string;
  /** Duplicate registered-name awareness (records are never merged) */
  hasDuplicateName: boolean;
  duplicateNameCount: number;
}

export interface DatasetStats {
  totalCompanies: number;
  skippedDuplicateCins: number;
  activeCount: number;
  withOldNameCount: number;
  duplicateNameEntitiesCount: number;
  duplicateNameGroupsCount: number;
  states: string[];
  statuses: string[];
}

export interface LoadedDataset {
  records: CompanyRecord[];
  stats: DatasetStats;
}

export type MatchType =
  | 'exact_cin'
  | 'exact_name'
  | 'exact_old_name'
  | 'partial_cin'
  | 'partial_name'
  | 'partial_old_name'
  | 'fuzzy_name'
  | 'fuzzy_old_name'
  | 'browse';

export type MatchedField = 'cin' | 'name' | 'old_name' | 'none';

export interface SearchResultItem {
  company: CompanyRecord;
  matchType: MatchType;
  matchLabel: string;
  /** Lower number = higher search priority */
  rankTier: number;
  /** Lower score = better match within the same rank tier */
  score: number;
  matchedField: MatchedField;
  /** Character ranges in original display text to highlight */
  highlightRanges: Array<[number, number]>;
}

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'name_desc'
  | 'capital_desc'
  | 'capital_asc'
  | 'incorporated_desc'
  | 'incorporated_asc';

export type QuickViewMode = 'all' | 'renamed' | 'duplicates';

export interface SearchFilters {
  state: string;
  status: string;
  quickView: QuickViewMode;
}

export interface QueryValidation {
  status: 'empty' | 'valid' | 'too_long' | 'invalid_chars';
  trimmed: string;
  message?: string;
}

export interface SearchOutcome {
  validation: QueryValidation;
  results: SearchResultItem[];
  /** Matches before applying state/status/quickView filters */
  unfilteredMatchCount: number;
  /** Facet counts reflecting active search + the opposite filter */
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  /** Counts per state across all query matches (ignoring state & status filters) */
  allMatchingStateCounts: Record<string, number>;
  /** Total records matching current quickView only */
  queryTimeMs: number;
}
