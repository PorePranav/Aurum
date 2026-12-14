import CreateExpense from '../features/expenses/CreateExpense';
import ExpenseCard from '../features/expenses/ExpenseCard';
import { useExpenses } from '../features/expenses/useExpenses';
import PageLayout from '../styles/PageLayout';
import SpinnerMini from '../ui/SpinnerMini';

const Expenses = () => {
  const { expenses, isPending, error } = useExpenses();


  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-wide text-primary sm:text-4xl">
              All expenses
            </h1>
            <p className="mt-2 text-muted">
              {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}, newest first
            </p>
          </div>

          <CreateExpense />
        </div>

        {/* Content */}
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
            <p className="text-lg text-muted">No expenses added yet</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:gap-4">
            {expenses.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default Expenses;
