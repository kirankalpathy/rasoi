import { UtensilsCrossed } from 'lucide-react';
import { cn } from '../../utils/cn';

interface RecipeImagePlaceholderProps {
  iconSize?: number;
  className?: string;
  name?: string;
}

const AVATAR_COLORS = [
  { bg: 'bg-rose-500/15 dark:bg-rose-400/15', text: 'text-rose-600 dark:text-rose-300' },
  { bg: 'bg-amber-500/15 dark:bg-amber-400/15', text: 'text-amber-600 dark:text-amber-300' },
  { bg: 'bg-emerald-500/15 dark:bg-emerald-400/15', text: 'text-emerald-600 dark:text-emerald-300' },
  { bg: 'bg-sky-500/15 dark:bg-sky-400/15', text: 'text-sky-600 dark:text-sky-300' },
  { bg: 'bg-violet-500/15 dark:bg-violet-400/15', text: 'text-violet-600 dark:text-violet-300' },
  { bg: 'bg-orange-500/15 dark:bg-orange-400/15', text: 'text-orange-600 dark:text-orange-300' },
  { bg: 'bg-teal-500/15 dark:bg-teal-400/15', text: 'text-teal-600 dark:text-teal-300' },
  { bg: 'bg-pink-500/15 dark:bg-pink-400/15', text: 'text-pink-600 dark:text-pink-300' },
];

function colorForName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function RecipeImagePlaceholder({ iconSize = 56, className, name }: RecipeImagePlaceholderProps) {
  const initial = name?.trim().charAt(0).toUpperCase();
  if (initial) {
    const c = colorForName(name!.trim())!;
    return (
      <div className={cn('flex h-full w-full items-center justify-center font-semibold transition-transform duration-200 group-hover:scale-[1.08]', c.bg, c.text, className)} aria-hidden="true">
        <span style={{ fontSize: Math.max(14, Math.round(iconSize * 0.9)) }}>{initial}</span>
      </div>
    );
  }
  return (
    <div className={cn('flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20 transition-transform duration-200 group-hover:scale-[1.08]', className)}>
      <UtensilsCrossed size={iconSize} aria-hidden="true" />
    </div>
  );
}
