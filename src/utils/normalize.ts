/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { QueryValidation } from '../types/company';

export const MAX_QUERY_LENGTH = 120;

/**
 * Normalizes a company name or search query for case-insensitive,
 * whitespace-tolerant, punctuation-insensitive matching.
 */
export function normalizeText(value: string): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Expands common Indian corporate abbreviations so searches like
 * "Everline Foods Private Limited" match "Everline Foods Pvt Ltd".
 */
export function canonicalizeCorporateName(value: string): string {
  const normalized = normalizeText(value);
  if (!normalized) return '';
  return normalized
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
    .replace(/\bco\b/g, 'company')
    .replace(/\bcorp\b/g, 'corporation')
    .replace(/\bind\b/g, 'india')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes a CIN / company number by removing separators and uppercasing.
 */
export function normalizeCin(value: string): string {
  if (!value) return '';
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Detects whether a query is primarily intended as a CIN or registration number lookup.
 */
export function looksLikeCinQuery(rawQuery: string): boolean {
  const compact = normalizeCin(rawQuery);
  if (compact.length < 3) return false;
  // Standard Indian CIN prefix like U63241UP2023PTC100000 or L12345MH...
  if (/^[UL]\d{2,}/.test(compact)) return true;
  // Purely numeric registration suffix e.g. 100000, 104110
  if (/^\d{3,}$/.test(compact)) return true;
  // Mixed letter+digit token without spaces (e.g. MH2019, PTC100, RJ1988)
  if (!rawQuery.trim().includes(' ') && /[A-Z]/.test(compact) && /\d/.test(compact)) {
    return true;
  }
  return false;
}

/**
 * Validates raw search input and surfaces graceful states for empty,
 * punctuation-only, or overly long queries.
 */
export function validateSearchQuery(raw: string): QueryValidation {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return { status: 'empty', trimmed: '' };
  }

  if (trimmed.length > MAX_QUERY_LENGTH) {
    return {
      status: 'too_long',
      trimmed: trimmed.slice(0, MAX_QUERY_LENGTH),
      message: `Search queries are limited to ${MAX_QUERY_LENGTH} characters. You entered ${trimmed.length} characters.`,
    };
  }

  const normalized = normalizeText(trimmed);
  if (normalized.length === 0) {
    return {
      status: 'invalid_chars',
      trimmed,
      message:
        'Please enter letters or numbers such as a company name, previous name, or CIN.',
    };
  }

  return { status: 'valid', trimmed };
}

/**
 * Formats INR paid-up capital using the Indian numbering system.
 */
export function formatInrExact(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'Not reported';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats INR paid-up capital in concise Indian financial units (Crore / Lakh).
 */
export function formatInrCompact(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return '—';
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatInrExact(amount);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into corporate display format (e.g. 22 Jul 2023).
 */
export function formatIncorporationDate(dateStr: string): string {
  if (!dateStr) return 'Not available';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Deterministically decodes the standard 21-character Indian CIN structure.
 */
export interface DecodedCin {
  listingStatus: string;
  industryCode: string;
  stateCode: string;
  incorporationYear: string;
  ownershipType: string;
  registrationNumber: string;
}

export function decodeCin(cin: string): DecodedCin | null {
  const clean = normalizeCin(cin);
  const match = /^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/.exec(clean);
  if (!match) return null;

  const listingStatus =
    match[1] === 'U' ? 'Unlisted' : match[1] === 'L' ? 'Listed' : match[1];
  const ownershipMap: Record<string, string> = {
    PTC: 'Private Limited Company',
    PLC: 'Public Limited Company',
    GOI: 'Government Company',
    SGC: 'State Government Company',
    FLC: 'Foreign Company',
    NPL: 'Not-for-Profit (Sec 8)',
    ULT: 'Unlimited Company',
  };

  return {
    listingStatus,
    industryCode: match[2],
    stateCode: match[3],
    incorporationYear: match[4],
    ownershipType: ownershipMap[match[5]] ?? match[5],
    registrationNumber: match[6],
  };
}

/**
 * Finds non-overlapping highlight intervals inside original display text
 * for tokens or direct substring matches (case-insensitive).
 */
export function computeHighlightRanges(
  text: string,
  rawQuery: string,
): Array<[number, number]> {
  if (!text || !rawQuery) return [];
  const lowerText = text.toLowerCase();
  const trimmedQuery = rawQuery.trim().toLowerCase();
  if (!trimmedQuery) return [];

  const ranges: Array<[number, number]> = [];

  // First try direct substring match
  const directIdx = lowerText.indexOf(trimmedQuery);
  if (directIdx !== -1) {
    return [[directIdx, directIdx + trimmedQuery.length - 1]];
  }

  // Fallback to matching individual alphanumeric tokens
  const tokens = trimmedQuery
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);

  const uniqueTokens = Array.from(new Set(tokens)).sort(
    (a, b) => b.length - a.length,
  );

  for (const token of uniqueTokens) {
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(token, searchFrom);
      if (idx === -1) break;
      ranges.push([idx, idx + token.length - 1]);
      searchFrom = idx + token.length;
    }
  }

  // Merge overlapping or adjacent ranges
  if (ranges.length === 0) return [];
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push([...curr]);
    }
  }
  return merged;
}
