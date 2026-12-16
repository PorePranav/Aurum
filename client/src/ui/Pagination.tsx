import { HiChevronLeft, HiChevronRight } from 'react-icons/hi2';

type PaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
};

const navButton = `
  flex h-10 items-center justify-center gap-1 rounded-full border border-border
  bg-elevated px-3 text-sm font-medium text-primary transition-colors
  hover:border-accent/40 hover:text-accent
  disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:text-primary
  sm:px-4
`;

function pageItems(page: number, totalPages: number): (number | 'gap')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  return sorted.flatMap((p, i) =>
    i > 0 && p - sorted[i - 1] > 1 ? (['gap', p] as const) : [p],
  );
}

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  disabled,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav
      aria-label="Expenses pages"
      className="mt-6 flex flex-col items-center gap-3 sm:mt-8 sm:flex-row sm:justify-between"
    >
      <p className="text-sm text-muted">
        Showing {from}–{to} of {total}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className={navButton}
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
        >
          <HiChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        <ul className="hidden items-center gap-1 sm:flex">
          {pageItems(page, totalPages).map((item, i) =>
            item === 'gap' ? (
              <li key={`gap-${i}`} className="px-1 text-muted">
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onPageChange(item)}
                  disabled={disabled}
                  aria-current={item === page ? 'page' : undefined}
                  className={`h-10 min-w-10 rounded-full px-3 text-sm font-medium transition-colors ${
                    item === page
                      ? 'bg-accent text-base'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  {item}
                </button>
              </li>
            ),
          )}
        </ul>

        <p className="px-2 text-sm font-medium text-primary sm:hidden">
          {page} / {totalPages}
        </p>

        <button
          type="button"
          className={navButton}
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <HiChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
