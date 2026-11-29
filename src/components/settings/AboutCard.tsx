import { Tag } from 'antd';
import pkg from '../../../package.json';
import { useI18n } from '../../i18n';

export default function AboutCard() {
  const { t } = useI18n();
  const version = typeof pkg.version === 'string' ? pkg.version : '—';
  const build = typeof (pkg as { build?: string }).build === 'string' ? (pkg as { build?: string }).build : '—';
  const channelRaw = typeof (pkg as { versionChannel?: string }).versionChannel === 'string'
    ? (pkg as { versionChannel?: string }).versionChannel
    : '';
  const channelLabel = channelRaw === 'dev' ? 'DEVELOPMENT' : channelRaw;

  return (
    <div role="region" aria-labelledby="settings-about" className="space-y-4">
      <div id="settings-about" className="flex flex-col items-center justify-center pb-1 pt-1 text-center">
        <img src="/rasoi-wordmark-color.svg" alt={t('app.name')} className="h-20 w-auto dark:hidden sm:h-24" />
        <img src="/rasoi-wordmark-inverse.svg" alt={t('app.name')} className="hidden h-20 w-auto dark:block sm:h-24" />
        <h5 className="mt-2 text-sm font-medium text-rasoi-ink/55 dark:text-white/50">{t('app.tagline')}</h5>
      </div>
      <div className="divide-y divide-rasoi-ink/10 dark:divide-white/[0.07]">
        <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
          <span className="text-sm font-medium text-rasoi-ink/85 dark:text-white/85">{t('settings.about.version')}</span>
          <span className="font-mono text-sm text-rasoi-ink/80 dark:text-white/80">{version}</span>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <span className="text-sm font-medium text-rasoi-ink/85 dark:text-white/85">{t('settings.about.build')}</span>
          <span className="font-mono text-sm text-rasoi-ink/80 dark:text-white/80">{build || '—'}</span>
        </div>
        <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
          <span className="text-sm font-medium text-rasoi-ink/85 dark:text-white/85">{t('settings.about.channel')}</span>
          {channelLabel ? (
            <Tag
              color="orange"
              className="!m-0 !rounded-full !border-0 !px-2 !py-0.5 !font-mono !text-[0.5625rem] !font-medium uppercase tracking-[0.06em]"
            >
              {channelLabel}
            </Tag>
          ) : (
            <span className="text-sm text-rasoi-ink/50 dark:text-white/45">—</span>
          )}
        </div>
      </div>
    </div>
  );
}
