import { Button } from 'antd';
import { BookOpen, FolderOpen, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';

export default function HomePage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const cards = [
    {
      icon: BookOpen,
      title: t('home.card.recipes.title'),
      description: t('home.card.recipes.description'),
    },
    {
      icon: FolderOpen,
      title: t('home.card.collections.title'),
      description: t('home.card.collections.description'),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('home.eyebrow')}
        title={t('home.title')}
        description={t('home.description')}
      />

      <section className="rasoi-card p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="rasoi-label">{t('home.gettingStarted.title')}</p>
            <p className="mt-3 text-sm leading-7 text-rasoi-ink/70 dark:text-white/65">
              {t('home.gettingStarted.description')}
            </p>
          </div>
          <div className="shrink-0">
            <Button
              type="primary"
              icon={<Plus size={16} />}
              onClick={() => navigate('/recipes/new')}
            >
              {t('home.addRecipe')}
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.title} className="rasoi-card p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rasoi-primary/[0.1] text-rasoi-primary dark:bg-rasoi-accent/[0.12] dark:text-rasoi-accent">
                <Icon size={18} />
              </div>
              <h2 className="mt-4 text-base font-semibold tracking-[-0.02em] text-rasoi-role-text">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-rasoi-ink/60 dark:text-white/55">
                {card.description}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
