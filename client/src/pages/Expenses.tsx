import { useCallback, useEffect, useRef, useState } from 'react';
import { HiMagnifyingGlass, HiXMark } from 'react-icons/hi2';
import { useSearchParams } from 'react-router-dom';

import CreateExpense from '../features/expenses/CreateExpense';
import ExpenseCard from '../features/expenses/ExpenseCard';
import { useExpensePage } from '../features/expenses/useExpensePage';
import PageLayout from '../styles/PageLayout';
import Pagination from '../ui/Pagination';
import SpinnerMini from '../ui/SpinnerMini';

const PAGE_SIZE = 20;
const SEARCH_DELAY = 300;

const readPage = (value: string | null) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

const Expenses = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPage(searchParams.get('page'));
  const q = searchParams.get('q') ?? '';

  const [search, setSearch] = useState(q);
  const [syncedQ, setSyncedQ] = useState(q);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (q !== syncedQ) {
    setSyncedQ(q);
    if (search.trim() !== q) setSearch(q);
  }

  const { expenses, pagination, isPending, isFetching, isPlaceholderData, error } =
    useExpensePage({ page, limit: PAGE_SIZE, q: q || undefined });

  const updateParams = useCallback(
    (next: { page?: number; q?: string }, replace = false) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next.page !== undefined) {
            if (next.page > 1) params.set('page', String(next.page));
            else params.delete('page');
          }
          if (next.q !== undefined) {
            if (next.q) params.set('q', next.q);
            else params.delete('q');
          }
          return params;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  useEffect(() => {
    if (pagination && !isPlaceholderData && page > pagination.totalPages)
      updateParams({ page: pagination.totalPages }, true);
  }, [pagination, isPlaceholderData, page, updateParams]);

  const changeSearch = (value: string, delay = SEARCH_DELAY) => {
    setSearch(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () => updateParams({ q: value.trim(), page: 1 }, true),
      delay,
    );
  };

  const goToPage = (next: number) => {
    updateParams({ page: next });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const total = pagination?.total ?? 0;
  const noun = total === 1 ? 'expense' : 'expenses';
  const summary = q
    ? `${total} ${total === 1 ? 'match' : 'matches'} for “${q}”`
    : `${total} ${noun}, newest first`;

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">
              All expenses
            </h1>
            <p className="mt-2 truncate text-muted">
              {pagination ? summary : ' '}
            </p>
          </div>

          <CreateExpense />
        </div>

        <div className="relative mb-6">
          <HiMagnifyingGlass
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder="Search expenses"
            aria-label="Search expenses"
            maxLength={100}
            className="w-full rounded-2xl border border-border bg-elevated py-3 pl-12 pr-12 text-primary outline-none transition-all placeholder:text-muted focus:border-accent [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => changeSearch('', 0)}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:text-primary"
            >
              <HiXMark className="h-5 w-5" />
            </button>
          )}
        </div>

        {isPending ? (
          <SpinnerMini />
        ) : error ? (
          <div className="rounded-3xl border border-danger/40 bg-surface p-10 text-center">
            <p className="text-lg text-danger">
              Could not load expenses: {error.message}
            </p>
          </div>
        ) : expenses.length === 0 ? (
          <div className="rounded-3xl border border-border bg-surface p-10 text-center">
            <p className="text-lg text-muted">
              {q ? `No expenses match “${q}”` : 'No expenses added yet'}
            </p>
          </div>
        ) : (
          <>
            <div
              className={`flex flex-col gap-3 transition-opacity sm:gap-4 ${
                isFetching && isPlaceholderData ? 'opacity-60' : ''
              }`}
            >
              {expenses.map((expense) => (
                <ExpenseCard key={expense.id} expense={expense} />
              ))}
            </div>

            {pagination && (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onPageChange={goToPage}
                disabled={isPlaceholderData}
              />
            )}
          </>
        )}
      </div>
    </PageLayout>
  );
};

export default Expenses;
