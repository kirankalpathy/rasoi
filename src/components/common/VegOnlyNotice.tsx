import { useEffect, useState } from 'react';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import FoodLabelIndicator from './FoodLabelIndicator';

export function VegOnlyModeMessage() {
  return (
    <>
      You are currently in <b>Veg Only</b> mode and may not be able to interact with a few recipes.
    </>
  );
}

export default function VegOnlyNotice() {
  const { settings: cookSettings, update: updateCookSettings } = useCookModeSettings();
  const [mounted, setMounted] = useState(cookSettings.vegOnly);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (cookSettings.vegOnly) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(t);
  }, [cookSettings.vegOnly]);

  if (!mounted) return null;

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-xl border border-rasoi-success-accent/20 bg-emerald-50/90 px-3 py-2 text-sm text-rasoi-role-text transition-all duration-200 ease-out motion-reduce:transition-none dark:bg-emerald-500/[0.08]"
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
        onClick={() => updateCookSettings({ vegOnly: false })}
        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-rasoi-ink/60 transition-colors hover:bg-rasoi-ink/[0.05] hover:text-rasoi-ink dark:text-white/60 dark:hover:bg-white/[0.06] dark:hover:text-white"
      >
        Turn off
      </button>
    </div>
  );
}
