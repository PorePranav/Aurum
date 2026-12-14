import { HiArrowRightOnRectangle } from 'react-icons/hi2';
import { Link, NavLink } from 'react-router-dom';

import { useLogout } from '../features/authentication/useLogout';
import { useUser } from '../features/authentication/useUser';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-xl px-1.5 py-2 text-sm sm:px-3 transition-colors sm:text-[1rem] ${
    isActive ? 'bg-elevated text-accent' : 'text-primary hover:text-accent'
  }`;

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
                <li>
                  <NavLink to="/expenses" className={navClass}>
                    Expenses
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/reports/weekly" className={navClass}>
                    Weekly
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/friends" className={navClass}>
                    Friends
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
