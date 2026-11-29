import { Spin } from 'antd';
import { cn } from '../../utils/cn';

interface AppLoadingScreenProps {
  message?: string;
  className?: string;
  fullScreen?: boolean;
  logoClassName?: string;
  spinnerSize?: 'small' | 'default' | 'large';
}

export default function AppLoadingScreen({
  message,
  className,
  fullScreen = true,
  logoClassName = 'h-16 w-auto sm:h-20',
  spinnerSize = 'large',
}: AppLoadingScreenProps) {
  return (
    <div
      className={cn(
        'grid place-items-center bg-rasoi-paper dark:bg-rasoi-night',
        fullScreen ? 'min-h-screen pt-[var(--rasoi-titlebar-height,0px)]' : 'p-10',
        className,
      )}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <img
          src="/rasoi-wordmark-color.svg"
          alt="Rasoi"
          className={cn('select-none dark:hidden', logoClassName)}
          decoding="async"
        />
        <img
          src="/rasoi-wordmark-inverse.svg"
          alt="Rasoi"
          className={cn('hidden select-none dark:block', logoClassName)}
          decoding="async"
        />
        <Spin size={spinnerSize} />
        {message ? (
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-rasoi-ink/35 dark:text-white/30">
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
