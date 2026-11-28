import { useMemo, useState } from 'react';
import { Info, Palette, RefreshCw } from 'lucide-react';
import { useI18n } from '../i18n';
import PageHeader from '../components/common/PageHeader';
import SplitViewLayout, { type SplitViewSection } from '../components/common/SplitViewLayout';
import AppearanceCard from '../components/settings/AppearanceCard';
import UpdatesCard from '../components/settings/UpdatesCard';
import AboutCard from '../components/settings/AboutCard';

export default function SettingsPage() {
  const { t } = useI18n();
  const [active, setActive] = useState('appearance');

  const sections = useMemo<SplitViewSection[]>(
    () => [
      { id: 'appearance', label: t('settings.appearance.title'), icon: Palette, content: <AppearanceCard /> },
      { id: 'updates', label: t('settings.about.updates.title'), icon: RefreshCw, content: <UpdatesCard /> },
      { id: 'about', label: t('settings.about.title'), icon: Info, content: <AboutCard /> },
    ],
    [t],
  );

  return (
    <div className="flex min-h-full flex-col gap-5">
      <PageHeader
        eyebrow={t('nav.group.system')}
        title={t('settings.title')}
        description={t('settings.description')}
      />
      <SplitViewLayout
        sections={sections}
        activeId={active}
        onActiveChange={setActive}
        ariaLabel={t('settings.title')}
      />
    </div>
  );
}
