/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Papa from 'papaparse';
import type { CompanyRecord, DatasetStats, LoadedDataset } from '../types/company';
import {
  canonicalizeCorporateName,
  normalizeCin,
  normalizeText,
} from '../utils/normalize';

export const COMPANIES_CSV_URL = '/assets/aistudio/companies_fad7d590.csv';

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

type RawCsvRow = Partial<Record<(typeof REQUIRED_COLUMNS)[number], string>>;

export class CsvLoadError extends Error {
  public readonly details?: string;

  constructor(message: string, details?: string) {
    super(message);
    this.name = 'CsvLoadError';
    this.details = details;
  }
}

function parseTimestamp(dateStr: string): {
  timestamp: number | null;
  year: number | null;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return { timestamp: null, year: null };
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const ts = Date.UTC(year, month, day);
  if (Number.isNaN(ts)) return { timestamp: null, year: null };
  return { timestamp: ts, year };
}

function parseCapital(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[,\s₹]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/**
 * Fetches, validates, normalizes, and deduplicates the company registry CSV.
 * Deduplicates strictly by `company_number` (CIN), never by company name.
 */
export async function loadCompaniesDataset(
  url: string = COMPANIES_CSV_URL,
): Promise<LoadedDataset> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-cache' });
  } catch (err) {
    throw new CsvLoadError(
      'Unable to fetch the company registry dataset.',
      err instanceof Error ? err.message : 'Network error while requesting CSV.',
    );
  }

  if (!response.ok) {
    throw new CsvLoadError(
      `Failed to load the company dataset (HTTP ${response.status}).`,
      `Verify that the file exists at ${url}.`,
    );
  }

  let csvText: string;
  try {
    csvText = await response.text();
  } catch (err) {
    throw new CsvLoadError(
      'Unable to read the CSV response stream.',
      err instanceof Error ? err.message : undefined,
    );
  }

  if (!csvText.trim()) {
    throw new CsvLoadError(
      'The company registry CSV file is empty.',
      'Please supply a valid CSV containing the required columns.',
    );
  }

  const parsed = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new CsvLoadError(
      'The CSV file could not be parsed.',
      parsed.errors[0].message,
    );
  }

  const fields = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col));
  if (missingColumns.length > 0) {
    throw new CsvLoadError(
      'The CSV file is missing required columns.',
      `Missing: ${missingColumns.join(', ')}`,
    );
  }

  const seenCins = new Set<string>();
  let skippedDuplicateCins = 0;
  const preliminaryRecords: Omit<
    CompanyRecord,
    'hasDuplicateName' | 'duplicateNameCount'
  >[] = [];

  for (const row of parsed.data) {
    const rawCin = (row.company_number ?? '').trim();
    const rawName = (row.name ?? '').trim();

    if (!rawCin || !rawName) {
      continue;
    }

    const normalizedCin = normalizeCin(rawCin);
    if (!normalizedCin) {
      continue;
    }

    // Deduplicate strictly by company_number (CIN)
    if (seenCins.has(normalizedCin)) {
      skippedDuplicateCins += 1;
      continue;
    }
    seenCins.add(normalizedCin);

    const rawOldName = (row.old_name ?? '').trim();
    const oldName = rawOldName.length > 0 ? rawOldName : null;
    const state = (row.state ?? '').trim() || 'Unspecified';
    const incorporated = (row.incorporated ?? '').trim();
    const status = (row.status ?? '').trim() || 'Unknown';
    const paidUpCapitalInr = parseCapital(row.paid_up_capital_inr);
    const { timestamp, year } = parseTimestamp(incorporated);

    preliminaryRecords.push({
      companyNumber: rawCin,
      name: rawName,
      oldName,
      state,
      incorporated,
      incorporatedTimestamp: timestamp,
      incorporatedYear: year,
      status,
      paidUpCapitalInr,
      normalizedName: normalizeText(rawName),
      canonicalName: canonicalizeCorporateName(rawName),
      normalizedOldName: oldName ? normalizeText(oldName) : '',
      canonicalOldName: oldName ? canonicalizeCorporateName(oldName) : '',
      normalizedCin,
    });
  }

  if (preliminaryRecords.length === 0) {
    throw new CsvLoadError(
      'No valid company records were found in the CSV file.',
      'Ensure rows include valid company_number and name fields.',
    );
  }

  // Count distinct CINs sharing the same normalized registered name
  const nameCounts = new Map<string, number>();
  for (const rec of preliminaryRecords) {
    nameCounts.set(
      rec.normalizedName,
      (nameCounts.get(rec.normalizedName) ?? 0) + 1,
    );
  }

  const records: CompanyRecord[] = preliminaryRecords.map((rec) => {
    const count = nameCounts.get(rec.normalizedName) ?? 1;
    return {
      ...rec,
      hasDuplicateName: count > 1,
      duplicateNameCount: count,
    };
  });

  const statesSet = new Set<string>();
  const statusesSet = new Set<string>();
  let activeCount = 0;
  let withOldNameCount = 0;
  let duplicateNameEntitiesCount = 0;

  for (const rec of records) {
    statesSet.add(rec.state);
    statusesSet.add(rec.status);
    if (rec.status.toLowerCase() === 'active') activeCount += 1;
    if (rec.oldName) withOldNameCount += 1;
    if (rec.hasDuplicateName) duplicateNameEntitiesCount += 1;
  }

  const duplicateNameGroupsCount = Array.from(nameCounts.values()).filter(
    (c) => c > 1,
  ).length;

  const stats: DatasetStats = {
    totalCompanies: records.length,
    skippedDuplicateCins,
    activeCount,
    withOldNameCount,
    duplicateNameEntitiesCount,
    duplicateNameGroupsCount,
    states: Array.from(statesSet).sort((a, b) => a.localeCompare(b)),
    statuses: Array.from(statusesSet).sort((a, b) => a.localeCompare(b)),
  };

  return { records, stats };
}
