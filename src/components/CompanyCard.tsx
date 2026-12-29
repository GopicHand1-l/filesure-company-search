/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ArrowUpRight, Check, Copy, History } from 'lucide-react';
import type { SearchResultItem } from '../types/company';
import {
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
} from '../utils/normalize';
import { HighlightText } from './HighlightText';

interface CompanyCardProps {
  item: SearchResultItem;
  onSelect: (item: SearchResultItem) => void;
  onFilterSameName: (companyName: string) => void;
}

const STATUS_STYLE: Record<string, string> = {
  Active: 'text-emerald-700',
  Amalgamated: 'text-blue-700',
  'Under Liquidation': 'text-amber-700',
  'Strike Off': 'text-red-700',
};

export function CompanyCard({
  item,
  onSelect,
  onFilterSameName,
}: CompanyCardProps) {
  const { company, matchedField, highlightRanges, matchType, matchLabel } = item;
  const [copied, setCopied] = useState(false);

  const handleCopyCin = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(company.companyNumber);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleSameNameClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onFilterSameName(company.name);
  };

  const statusColor = STATUS_STYLE[company.status] ?? 'text-slate-700';
  const showMatchLabel = matchType !== 'browse';

  return (
    <article
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      role="button"
      tabIndex={0}
      className="group flex h-full cursor-pointer flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-slate-900/6 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      <div>
        {/* Top unboxed metadata row: CIN + Status */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-mono text-xs font-semibold tracking-wide text-slate-900 fs-tabular">
              {matchedField === 'cin' ? (
                <HighlightText
                  text={company.companyNumber}
                  ranges={highlightRanges}
                />
              ) : (
                company.companyNumber
              )}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={
                copied
                  ? `Copied ${company.companyNumber}`
                  : `Copy CIN ${company.companyNumber}`
              }
              title={copied ? 'Copied' : 'Copy CIN'}
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <span className={`shrink-0 whitespace-nowrap text-xs font-semibold ${statusColor}`}>
            {company.status}
          </span>
        </div>

        {/* Company registered name */}
        <div className="mt-4 flex items-start justify-between gap-3">
          <h3 className="font-display text-[17px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-800">
            {matchedField === 'name' ? (
              <HighlightText text={company.name} ranges={highlightRanges} />
            ) : (
              company.name
            )}
          </h3>
          <ArrowUpRight
            className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-700"
            aria-hidden="true"
          />
        </div>

        {/* Previous registered name, when present */}
        {company.oldName && (
          <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-600">
            <History
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span>
              <span className="text-slate-500">Formerly </span>
              {matchedField === 'old_name' ? (
                <HighlightText
                  text={company.oldName}
                  ranges={highlightRanges}
                  className="font-medium text-slate-900"
                />
              ) : (
                <span className="font-medium text-slate-700">
                  {company.oldName}
                </span>
              )}
            </span>
          </p>
        )}

        {/* Duplicate registered-name disambiguation prompt */}
        {company.hasDuplicateName && (
          <div className="mt-2.5 text-xs text-slate-500">
            <span>
              Shared by {company.duplicateNameCount} distinct CINs
            </span>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              onClick={handleSameNameClick}
              className="cursor-pointer font-semibold text-blue-700 hover:underline focus:outline-none focus-visible:underline"
            >
              Compare all
            </button>
          </div>
        )}
      </div>

      {/* Bottom structured corporate facts */}
      <div>
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3.5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">State</p>
            <p className="mt-0.5 truncate text-xs font-semibold text-slate-800 sm:text-[13px]">
              {company.state}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Incorporated</p>
            <p className="mt-0.5 truncate font-mono text-xs font-medium text-slate-800 fs-tabular">
              {formatIncorporationDate(company.incorporated)}
            </p>
          </div>

          <div className="min-w-0 text-right">
            <p className="text-[11px] font-medium text-slate-500">
              Paid-up capital
            </p>
            <p
              className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-900 fs-tabular sm:text-[13px]"
              title={formatInrExact(company.paidUpCapitalInr)}
            >
              {formatInrCompact(company.paidUpCapitalInr)}
            </p>
          </div>
        </div>

        {/* Quiet match-priority explanation only when actively searching */}
        {showMatchLabel && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span className="font-medium text-blue-700">{matchLabel}</span>
            <span className="font-mono text-slate-400 fs-tabular">
              {formatInrExact(company.paidUpCapitalInr)}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
