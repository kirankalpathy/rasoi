import { Spin } from 'antd';
import { useI18n } from '../../i18n';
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
  logoClassName = 'h-16 w-16 sm:h-20 sm:w-20',
  spinnerSize = 'large',
}: AppLoadingScreenProps) {
  const { t } = useI18n();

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
          src="/rasoi-icon-color.svg"
          alt=""
          aria-hidden="true"
          className={cn('select-none', logoClassName)}
          decoding="async"
        />
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-rasoi-role-text">{t('app.name')}</h2>
          <h5 className="mt-1 text-sm font-medium text-rasoi-ink/55 dark:text-white/50">{t('app.tagline')}</h5>
        </div>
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
