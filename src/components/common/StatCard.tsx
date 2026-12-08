import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type StatCardTint = 'primary' | 'sky' | 'amber' | 'emerald' | 'violet' | 'orange' | 'red';

const TINTS: Record<StatCardTint, { card: string; icon: string; value: string; label: string }> = {
  primary: {
    card: 'border-rasoi-primary/12 bg-rasoi-primary/[0.06] dark:border-rasoi-primary-hover/15 dark:bg-rasoi-primary-hover/[0.08]',
    icon: 'bg-rasoi-primary/12 text-rasoi-primary dark:text-rasoi-primary-hover',
    value: 'text-rasoi-ink dark:text-[#F5F1EA]',
    label: 'text-rasoi-ink/85 dark:text-white/85',
  },
  sky: {
    card: 'border-sky-500/15 bg-sky-500/[0.07] dark:border-sky-400/15 dark:bg-sky-400/[0.08]',
    icon: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    value: 'text-sky-950 dark:text-sky-50',
    label: 'text-sky-900/85 dark:text-sky-100/85',
  },
  amber: {
    card: 'border-amber-500/15 bg-amber-500/[0.07] dark:border-amber-400/15 dark:bg-amber-400/[0.08]',
    icon: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    value: 'text-amber-950 dark:text-amber-50',
    label: 'text-amber-900/85 dark:text-amber-100/85',
  },
  emerald: {
    card: 'border-emerald-500/15 bg-emerald-500/[0.07] dark:border-emerald-400/15 dark:bg-emerald-400/[0.08]',
    icon: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    value: 'text-emerald-950 dark:text-emerald-50',
    label: 'text-emerald-900/85 dark:text-emerald-100/85',
  },
  violet: {
    card: 'border-violet-500/15 bg-violet-500/[0.07] dark:border-violet-400/15 dark:bg-violet-400/[0.08]',
    icon: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    value: 'text-violet-950 dark:text-violet-50',
    label: 'text-violet-900/85 dark:text-violet-100/85',
  },
  orange: {
    card: 'border-orange-500/15 bg-orange-500/[0.07] dark:border-orange-400/15 dark:bg-orange-400/[0.08]',
    icon: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    value: 'text-orange-950 dark:text-orange-50',
    label: 'text-orange-900/85 dark:text-orange-100/85',
  },
  red: {
    card: 'border-red-500/15 bg-red-500/[0.07] dark:border-red-400/15 dark:bg-red-400/[0.08]',
    icon: 'bg-red-500/15 text-red-600 dark:text-red-300',
    value: 'text-red-950 dark:text-red-50',
    label: 'text-red-900/85 dark:text-red-100/85',
  },
};

interface StatCardProps {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
  subtext?: ReactNode;
  tint?: StatCardTint;
  align?: 'left' | 'right';
  layout?: 'default' | 'stacked';
  onClick?: () => void;
  action?: ReactNode;
  className?: string;
  valueClassName?: string;
}

export default function StatCard({ icon, label, value, subtext, tint = 'primary', align = 'left', layout = 'default', onClick, action, className, valueClassName }: StatCardProps) {
  const c = TINTS[tint];
  const right = align === 'right';
  const Comp = onClick ? 'button' : 'div';

  if (layout === 'stacked') {
    return (
      <Comp
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        className={cn('rounded-xl border px-4 py-4 text-left', c.card, onClick && 'w-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg', className)}
      >
        <span className={cn('grid h-9 w-9 place-items-center rounded-lg', c.icon)}>{icon}</span>
        <div className={cn('mt-3 text-3xl font-semibold leading-none tabular-nums', c.value, valueClassName)}>{value}</div>
        <div className={cn('mt-2 text-sm font-medium', c.label)}>{label}</div>
        {subtext || action ? (
          <div className="mt-1 flex items-center justify-between gap-2">
            {subtext ? <div className={cn('text-xs opacity-75', c.label)}>{subtext}</div> : <span />}
            {action ? <div className="shrink-0">{action}</div> : null}
          </div>
        ) : null}
      </Comp>
    );
  }

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn('rounded-xl border px-4 py-4 text-left', c.card, right ? 'pl-14 sm:pl-16' : '', onClick && 'w-full cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg', className)}
    >
      <div className={cn('flex items-center gap-2 text-sm font-medium', c.label, right && 'justify-end')}>
        {!right && <span className={cn('grid h-8 w-8 place-items-center rounded-lg', c.icon)}>{icon}</span>}
        <span className="min-w-0 truncate">{label}</span>
        {right && <span className={cn('grid h-8 w-8 place-items-center rounded-lg', c.icon)}>{icon}</span>}
      </div>
      <div className={cn('mt-3 text-3xl font-semibold leading-none tabular-nums', c.value, right && 'text-right', valueClassName)}>{value}</div>
      {subtext ? <div className={cn('mt-1 text-xs opacity-75', c.label, right && 'text-right')}>{subtext}</div> : null}
    </Comp>
  );
}
