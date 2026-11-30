import { Button, Tooltip } from 'antd';
import { Heart } from 'lucide-react';
import { useI18n } from '../../i18n';
import { cn } from '../../utils/cn';

interface FavouriteButtonProps {
  favourite: boolean;
  onToggle: () => void;
  size?: 'small' | 'middle';
  iconSize?: number;
  className?: string;
  overlay?: boolean;
  ariaLabel?: string;
}

export default function FavouriteButton({
  favourite,
  onToggle,
  size = 'small',
  iconSize = 16,
  className,
  overlay = false,
  ariaLabel,
}: FavouriteButtonProps) {
  const { t } = useI18n();
  const label = ariaLabel ?? (favourite ? t('recipes.unfavourite') : t('recipes.favourite'));
  return (
    <Tooltip title={label}>
      <Button
        type="text"
        size={size}
        aria-label={label}
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        className={cn(
          '!min-w-0 !border-0 !p-0 !shadow-none',
          overlay ? '!h-8 !w-8 !rounded-full backdrop-blur-sm' : '!h-8 !w-8 !rounded-full',
          overlay && (favourite
            ? '!bg-white/75 !text-red-500 hover:!bg-white/95 hover:!shadow-sm dark:!bg-black/40 dark:hover:!bg-black/60'
            : '!bg-white/75 !text-rasoi-ink/60 hover:!bg-white/95 hover:!text-red-500 hover:!shadow-sm dark:!bg-black/40 dark:!text-white/75 dark:hover:!bg-black/60 dark:hover:!text-red-400'),
          !overlay && (favourite ? '!text-red-500 hover:!bg-red-500/10' : '!text-rasoi-ink/45 hover:!bg-rasoi-ink/[0.05] hover:!text-red-500 dark:!text-white/45 dark:hover:!bg-white/[0.06]'),
          className,
        )}
        icon={<Heart size={iconSize} className={cn(favourite ? 'fill-red-500 stroke-red-500' : 'fill-transparent')} />}
      />
    </Tooltip>
  );
}
