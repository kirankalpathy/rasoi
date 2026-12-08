import { Tooltip } from 'antd';
import { Minus } from 'lucide-react';
import { cn } from '../../utils/cn';

interface RemoveButtonProps {
  onClick: () => void;
  tooltip: string;
  ariaLabel?: string;
  className?: string;
  iconSize?: number;
}

export default function RemoveButton({ onClick, tooltip, ariaLabel, className, iconSize = 14 }: RemoveButtonProps) {
  return (
    <Tooltip title={tooltip}>
      <button
        type="button"
        aria-label={ariaLabel ?? tooltip}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-white/75 p-0 text-rasoi-error-accent shadow-none backdrop-blur-sm transition hover:bg-white/95 hover:shadow-sm dark:bg-black/40 dark:text-rasoi-error-accent dark:hover:bg-black/60',
          className,
        )}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Minus size={iconSize} strokeWidth={2.5} />
      </button>
    </Tooltip>
  );
}
