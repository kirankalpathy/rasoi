import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title?: ReactNode;
  description?: string;
  actions?: ReactNode;
}

export default function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="rasoi-label">{eyebrow}</p>}
        {title ? (
          <h1 className="mt-1.5 break-words text-2xl font-semibold tracking-[-0.035em] text-rasoi-role-text sm:text-[1.75rem]">
            {title}
          </h1>
        ) : null}
        {description && (
          <p className="mt-1.5 max-w-2xl break-words whitespace-normal text-sm leading-6 text-rasoi-ink/55 dark:text-white/50">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </header>
  );
}
