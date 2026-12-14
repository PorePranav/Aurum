import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

export default function PageLayout({ children }: Props) {
  return (
    <div
      className="
        min-h-screen
        bg-base
        text-primary
        flex
        flex-col
      "
    >
      <main
        className="
          flex-1
          w-full
          max-w-7xl
          mx-auto
          px-4
          py-6
          sm:px-6
          sm:py-8
        "
      >
        {children}
      </main>

      <footer
        className="
          border-t
          border-border
          py-6
          text-center
          text-sm
          text-muted
        "
      >
        © 2026 Aurum. All rights reserved.
      </footer>
    </div>
  );
}
