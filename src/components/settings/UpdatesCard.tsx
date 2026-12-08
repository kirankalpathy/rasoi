import { Alert, Button, Collapse, Progress } from 'antd';
import { CheckCircle2, CloudDownload, Download, RefreshCcw, RotateCw } from 'lucide-react';
import { useI18n } from '../../i18n';
import { formatDateTime } from '../../utils/date';
import { useUpdates } from '../../context/UpdateContext';
import { palette } from '../../theme/palette';
import ReleaseNotesMarkdown from '../common/ReleaseNotesMarkdown';

export default function UpdatesCard() {
  const { t } = useI18n();
  const { updateState, lastCheckedAt, syncUpdates, forceUpdateSameVersion, downloadAndInstall, restartApp } = useUpdates();

  const actionButton = (() => {
    if (updateState.status === 'idle' || updateState.status === 'error') {
      return (
        <Button icon={<RefreshCcw size={14} />} onClick={() => void syncUpdates()}>
          {t('settings.about.updates.sync')}
        </Button>
      );
    }
    if (updateState.status === 'upToDate') {
      return (
        <div className="flex items-center gap-2">
          <Button icon={<RefreshCcw size={14} />} onClick={() => void syncUpdates()}>
            {t('settings.about.updates.sync')}
          </Button>
          <Button
            icon={<CloudDownload size={14} />}
            onClick={() => void forceUpdateSameVersion()}
            style={{ color: palette.semanticLight.warning, borderColor: palette.semanticLight.warning }}
            className="hover:!bg-[rgba(217,130,11,0.08)]"
          >
            {t('settings.about.updates.updateSameVersion')}
          </Button>
        </div>
      );
    }
    if (updateState.status === 'checking') {
      return (
        <Button icon={<RefreshCcw size={14} />} loading>
          {t('settings.about.updates.sync')}
        </Button>
      );
    }
    if (updateState.status === 'available') {
      return (
        <Button type="primary" icon={<Download size={14} />} onClick={() => void downloadAndInstall()}>
          {t('settings.about.updates.downloadInstall')}
        </Button>
      );
    }
    if (updateState.status === 'downloading' || updateState.status === 'installing') {
      return (
        <Button type="primary" icon={<Download size={14} />} loading disabled>
          {t('settings.about.updates.downloadInstall')}
        </Button>
      );
    }
    if (updateState.status === 'ready') {
      return (
        <Button type="primary" icon={<RotateCw size={14} />} onClick={() => void restartApp()}>
          {t('settings.about.updates.restart')}
        </Button>
      );
    }
    return null;
  })();

  const lastChecked = lastCheckedAt
    ? t('settings.about.updates.lastChecked', { dateTime: formatDateTime(lastCheckedAt) })
    : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4 py-1">
        <div className="min-w-0">
          <span className="block text-sm font-medium text-rasoi-ink/85 dark:text-white/85">{t('settings.about.updates.title')}</span>
          {lastChecked && (
            <p className="mt-0.5 text-xs leading-5 text-rasoi-ink/55 dark:text-white/50">{lastChecked}</p>
          )}
        </div>
        <div className="shrink-0">{actionButton}</div>
      </div>

      {updateState.status === 'available' && (
        <Alert
          type="warning"
          showIcon
          title={<span className="font-semibold">{t('settings.about.updates.available')}</span>}
          description={(
            <span>
              {t('settings.about.updates.availableDetailWithDate')}{' '}
              <strong>v{updateState.version}</strong>
              {updateState.date ? (
                <>
                  {' '}released on <strong>{formatDateTime(updateState.date)}</strong>
                </>
              ) : null}
              {!updateState.date ? '.' : null}
            </span>
          )}
        />
      )}
      {updateState.status === 'downloading' && (
        <div className="min-w-[180px]">
          <div className="mb-1 text-xs text-rasoi-ink/60 dark:text-white/55">
            {t('settings.about.updates.downloading', { progress: String(updateState.progress) })}
          </div>
          <Progress percent={updateState.progress} size="small" className="!m-0" />
        </div>
      )}
      {updateState.status === 'installing' && (
        <div className="text-xs text-rasoi-ink/60 dark:text-white/55">{t('settings.about.updates.installing')}</div>
      )}
      {updateState.status === 'ready' && (
        <Alert type="success" showIcon title={t('settings.about.updates.downloadedReady', { version: updateState.version })} />
      )}
      {updateState.status === 'upToDate' && (
        <div
          className="flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-white shadow-rasoi-toast"
          style={{ backgroundColor: palette.semanticLight.success, fontFamily: '"Inter Variable", Inter, system-ui, sans-serif' }}
          role="status"
        >
          <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[0.8125rem] font-semibold leading-[1.35]">{t('settings.about.updates.upToDate')}</span>
        </div>
      )}
      {((updateState.status === 'available' || updateState.status === 'ready') && updateState.body) && (
        <Collapse
          size="small"
          items={[
            {
              key: 'release-notes',
              label: t('settings.about.updates.changelog'),
              children: <ReleaseNotesMarkdown body={updateState.body} />,
            },
          ]}
        />
      )}
      {updateState.status === 'error' && (
        <Alert type="warning" showIcon title={t('settings.about.updates.error', { detail: updateState.detail })} />
      )}
    </div>
  );
}
