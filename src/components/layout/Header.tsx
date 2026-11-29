import { Button, Tooltip } from 'antd';
import { AArrowDown, AArrowUp, ArrowLeft, Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import { useSettings } from '../../context/SettingsContext';
import { useI18n } from '../../i18n';
import { cn } from '../../utils/cn';
import UniversalSearch from '../common/UniversalSearch';

interface HeaderProps {
  onOpenSidebar: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
}

export default function Header({ onOpenSidebar, onBack, canGoBack }: HeaderProps) {
  const { theme } = useTheme();
  const { settings, updateSettings } = useSettings();
  const { t } = useI18n();

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ colorMode: next });
  };

  return (
    <header className="z-[200] shrink-0 border-b border-rasoi-ink/[0.07] bg-white/85 backdrop-blur-md dark:border-white/[0.07] dark:bg-rasoi-night/85">
      <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Button
          type="text"
          className="lg:hidden"
          aria-label={t('nav.open')}
          icon={<Menu size={18} />}
          onClick={onOpenSidebar}
        />
        {onBack ? (
          <Tooltip title={t('common.back')}>
            <Button
              type="text"
              aria-label={t('common.back')}
              icon={<ArrowLeft size={18} />}
              onClick={onBack}
              disabled={!canGoBack}
              className={cn(!canGoBack && 'opacity-40')}
            />
          </Tooltip>
        ) : null}

        <div className="flex min-w-0 flex-1 items-center justify-center px-2">
          <UniversalSearch className="max-w-[24rem]" />
        </div>

        <Tooltip title="Decrease font size">
          <Button
            type="text"
            aria-label="Decrease font size"
            icon={<AArrowDown size={18} />}
            disabled={(settings.fontSize ?? 'medium') === 'small'}
            onClick={() => {
              const order = ['small', 'medium', 'large'] as const;
              const current = settings.fontSize ?? 'medium';
              const idx = order.indexOf(current);
              if (idx > 0) void updateSettings({ fontSize: order[idx - 1]! });
            }}
          />
        </Tooltip>
        <Tooltip title="Increase font size">
          <Button
            type="text"
            aria-label="Increase font size"
            icon={<AArrowUp size={18} />}
            disabled={(settings.fontSize ?? 'medium') === 'large'}
            onClick={() => {
              const order = ['small', 'medium', 'large'] as const;
              const current = settings.fontSize ?? 'medium';
              const idx = order.indexOf(current);
              if (idx < order.length - 1) void updateSettings({ fontSize: order[idx + 1]! });
            }}
          />
        </Tooltip>
        <Button
          type="text"
          aria-label={t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}
          icon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          onClick={handleToggleTheme}
        />
      </div>
    </header>
  );
}
