import { useEffect, useState } from 'react';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { useI18n } from '../../i18n';
import FoodLabelIndicator from './FoodLabelIndicator';

export function VegOnlyModeMessage() {
  const { t } = useI18n();
  return (
    <>
      {t('common.vegOnlyNoticePrefix')} <b>{t('common.vegOnlyMode')}</b> {t('common.vegOnlyNoticeSuffix')}
    </>
  );
}

export default function VegOnlyNotice() {
  const { t } = useI18n();
  const { settings: cookSettings, update } = useCookModeSettings();
  const [mounted, setMounted] = useState(cookSettings.vegOnly);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (cookSettings.vegOnly) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(timer);
  }, [cookSettings.vegOnly]);

  if (!mounted) return null;

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-xl border border-rasoi-success/25 bg-rasoi-success/[0.08] px-3 py-2 text-sm text-rasoi-role-text transition-all duration-200 ease-out motion-reduce:transition-none dark:border-rasoi-success/30 dark:bg-rasoi-success/[0.10]"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(-4px)',
      }}
    >
      <div className="flex items-center gap-2">
        <FoodLabelIndicator state="veg" size={14} />
        <span>
          <VegOnlyModeMessage />
        </span>
      </div>
      <button
        type="button"
        onClick={() => void update({ vegOnly: false })}
        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-rasoi-success transition-colors hover:bg-rasoi-success/[0.08] hover:text-rasoi-success"
      >
        {t('common.turnOff')}
      </button>
    </div>
  );
}
