"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0 || totalPages <= 1) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-ink-secondary tabular-nums">
        Showing <span className="font-semibold text-ink">{startItem}–{endItem}</span> of{" "}
        <span className="font-semibold text-ink">{totalItems}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-line-strong bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="ml-1 hidden sm:inline">Previous</span>
        </button>

        {start > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="min-h-11 min-w-11 rounded border border-line-strong bg-surface px-3 font-mono text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
            >
              1
            </button>
            {start > 2 && <span className="px-1 text-ink-muted">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`min-h-11 min-w-11 rounded border px-3 font-mono text-sm font-semibold transition-colors duration-150 ${
              p === page
                ? "border-brand bg-brand text-brand-ink"
                : "border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
            }`}
          >
            {p}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-ink-muted">…</span>}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="min-h-11 min-w-11 rounded border border-line-strong bg-surface px-3 font-mono text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-line-strong bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink disabled:opacity-45"
        >
          <span className="mr-1 hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
