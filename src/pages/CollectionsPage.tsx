import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';

export default function CollectionsPage() {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.group.library')}
        title={t('nav.collections')}
        description={t('nav.collections.description')}
      />
      <div className="rasoi-card p-6">
        <p className="text-sm text-rasoi-ink/60 dark:text-white/55">Coming soon.</p>
      </div>
    </div>
  );
}
