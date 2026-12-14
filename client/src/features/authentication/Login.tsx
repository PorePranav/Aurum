import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useLogin } from "./useLogin";
import { useUser } from "./useUser";
import PageLayout from '../../styles/PageLayout';
import Logo from '../../ui/Logo';
import PasswordInput from '../../ui/PasswordInput';


export default function Login() {
  const { user, isPending: isCheckingUser } = useUser();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const { login, isPending } = useLogin();
  
  if (isCheckingUser) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    login(formData);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { id, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  }

  return (
    <PageLayout>
      <div className="flex items-center justify-center px-6">
        <div
          className="
        w-full
        max-w-md
        rounded-4xl
        border
        border-white/5
        bg-surface
        p-10
        shadow-[0_10px_40px_rgba(0,0,0,0.45)]
      "
        >
          <div className="flex flex-col items-center">
            <div
              className="
            flex
            h-16
            w-16
            items-center
            justify-center
            rounded-2xl
            border
            border-accent/20
            bg-accent/10
          "
            >
              <Logo />
            </div>

            <h1
              className="
            mt-6
            text-4xl
            font-semibold
            text-primary
          "
            >
              Aurum
            </h1>

            <p className="mt-3 text-sm text-muted">
              Intelligent Expense Management
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-5">
            <input
              type="email"
              id="email"
              autoComplete="email"
              required
              placeholder="Email address"
              value={formData.email}
              onChange={handleChange}
              className="
            h-14
            rounded-2xl
            border
            border-border
            bg-elevated
            px-5
            text-primary
            outline-none
            transition-all
            placeholder:text-muted
            focus:border-accent
          "
            />

            <PasswordInput
              id="password"
              required
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
            />

            <button
              type="submit"
              disabled={isPending}
              className="
              mt-2
              h-14
              rounded-2xl
              bg-accent
              font-semibold
              tracking-wide
              text-base
              transition-all
              hover:translate-y-px
              hover:opacity-90
              disabled:opacity-70
            "
            >
              {isPending ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </PageLayout>
  );
}
