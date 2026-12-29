/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Fragment } from 'react';

interface HighlightTextProps {
  text: string;
  ranges?: Array<[number, number]>;
  className?: string;
}

/**
 * Safely renders inline search match highlights using React elements
 * (never injects raw HTML).
 */
export function HighlightText({ text, ranges, className }: HighlightTextProps) {
  if (!ranges || ranges.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const parts: Array<{ content: string; highlighted: boolean }> = [];
  let cursor = 0;

  for (const [start, end] of ranges) {
    const safeStart = Math.max(cursor, Math.min(start, text.length));
    const safeEnd = Math.max(safeStart, Math.min(end + 1, text.length));

    if (safeStart > cursor) {
      parts.push({ content: text.slice(cursor, safeStart), highlighted: false });
    }
    if (safeEnd > safeStart) {
      parts.push({ content: text.slice(safeStart, safeEnd), highlighted: true });
    }
    cursor = safeEnd;
  }

  if (cursor < text.length) {
    parts.push({ content: text.slice(cursor), highlighted: false });
  }

  return (
    <span className={className}>
      {parts.map((part, idx) =>
        part.highlighted ? (
          <mark key={idx} className="fs-highlight">
            {part.content}
          </mark>
        ) : (
          <Fragment key={idx}>{part.content}</Fragment>
        ),
      )}
    </span>
  );
}
