import type { ReactNode } from 'react';

type SectionProps = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

export default function Section({ title, subtitle, action, className = '', children }: SectionProps) {
  return (
    <section
      className={`rounded-3xl border border-border bg-surface px-5 py-5 sm:px-6 ${className}`}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-primary">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
