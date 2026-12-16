import { useCallback, useEffect, useState } from 'react';
import { HiArrowRightOnRectangle, HiChevronDown } from 'react-icons/hi2';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { useLogout } from '../features/authentication/useLogout';
import { useUser } from '../features/authentication/useUser';
import useOutsideClick from '../hooks/useOutsideClick';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-xl px-1.5 py-2 text-sm sm:px-3 transition-colors sm:text-[1rem] ${
    isActive ? 'bg-elevated text-accent' : 'text-primary hover:text-accent'
  }`;

const expenseLinks = [
  { to: '/expenses', label: 'All expenses' },
  { to: '/reports/weekly', label: 'Weekly' },
  { to: '/cards', label: 'Cards' },
  { to: '/friends', label: 'Friends' },
];

const menuItemClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-xl px-3 py-2 text-sm transition-colors sm:text-[1rem] ${
    isActive ? 'bg-elevated text-accent' : 'text-primary hover:bg-elevated hover:text-accent'
  }`;

function ExpensesMenu() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useOutsideClick<HTMLLIElement>(close);
  const isActive = expenseLinks.some(({ to }) => pathname.startsWith(to));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <li ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`${navClass({ isActive })} inline-flex items-center gap-1`}
      >
        Expenses
        <HiChevronDown
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 space-y-1 rounded-2xl border border-border bg-surface p-2 shadow-2xl shadow-black/40"
        >
          {expenseLinks.map(({ to, label }) => (
            <li key={to} role="none">
              <NavLink to={to} end role="menuitem" onClick={close} className={menuItemClass}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const Header: React.FC = () => {
  const { user } = useUser();
  const { logout, isPending } = useLogout();

  return (
    <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <img src="/logo.png" className="h-12 w-9 sm:h-16 sm:w-12" alt="" />
          <span className="hidden text-lg font-bold text-accent sm:inline sm:text-xl">Aurum</span>
        </Link>

        <nav>
          <ul className="flex items-center gap-1 sm:gap-2">
            {user ? (
              <>
                <li>
                  <NavLink to="/dashboard" className={navClass}>
                    <span className="sm:hidden">Home</span>
                    <span className="hidden sm:inline">Dashboard</span>
                  </NavLink>
                </li>
                <ExpensesMenu />
                <li>
                  <NavLink to="/portfolio" className={navClass}>
                    Portfolio
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => logout()}
                    aria-label="Log out"
                    disabled={isPending}
                    className="rounded-xl px-2 py-2 text-sm text-muted sm:px-3 transition-colors hover:text-primary disabled:opacity-60 sm:text-[1rem]"
                  >
                    <HiArrowRightOnRectangle className="h-5 w-5 sm:hidden" aria-hidden="true" />
                    <span className="hidden sm:inline">{isPending ? '...' : 'Logout'}</span>
                  </button>
                </li>
              </>
            ) : (
              <li>
                <NavLink to="/login" className={navClass}>
                  Login
                </NavLink>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Header;
