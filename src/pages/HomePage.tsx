import { useEffect, useMemo, useState } from 'react';
import { Button, Tooltip } from 'antd';
import { BookOpen, Globe, Heart, Minus, Plus, LibraryBig, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { loadRecipes } from '../services/recipes';
import { loadCollections } from '../services/collections';
import { getRecentlyCookedRecipeIds, removeRecipeCooked } from '../services/cookHistory';
import { subscribeDb } from '../services/dbEvents';
import type { Recipe } from '../types/recipe';
import RecipeImagePlaceholder from '../components/common/RecipeImagePlaceholder';

export default function HomePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [collectionsCount, setCollectionsCount] = useState(0);
  const [favouriteCollectionsCount, setFavouriteCollectionsCount] = useState(0);
  const [cookRefresh, setCookRefresh] = useState(0);

  useEffect(() => {
    const refresh = async () => {
      try {
        const [r, c] = await Promise.all([loadRecipes(), loadCollections()]);
        setRecipes(r);
        setCollectionsCount(c.length);
        setFavouriteCollectionsCount(c.filter((x) => x.favourite).length);
      } catch { /* ignore */ }
    };
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, []);

  const stats = useMemo(() => {
    const total = recipes.length;
    const favourites = recipes.filter((r) => r.favourite).length;
    const cuisines = new Set(recipes.map((r) => r.cuisine).filter(Boolean)).size;
    return { total, favourites, cuisines };
  }, [recipes]);

  const recentlyCooked = useMemo(() => {
    const recent = getRecentlyCookedRecipeIds(4);
    return recent
      .map((entry) => {
        const recipe = recipes.find((r) => r.id === entry.recipeId);
        return recipe ? { recipe, cookedAt: entry.cookedAt } : null;
      })
      .filter((r): r is { recipe: Recipe; cookedAt: string } => r !== null);
  }, [recipes, cookRefresh]);

  const statCards = [
    { key: 'total', icon: BookOpen, label: t('home.stats.totalRecipes'), value: stats.total, color: 'text-rasoi-primary', bg: 'bg-rasoi-primary/[0.1] dark:bg-rasoi-primary/[0.12]', onClick: () => navigate('/recipes') },
    { key: 'favourites', icon: Heart, label: t('home.stats.favourites'), value: stats.favourites + favouriteCollectionsCount, color: 'text-red-500', bg: 'bg-red-500/[0.1] dark:bg-red-500/[0.12]', onClick: () => navigate('/favourites') },
    { key: 'cuisines', icon: Globe, label: t('home.stats.cuisines'), value: stats.cuisines, color: 'text-sky-500', bg: 'bg-sky-500/[0.1] dark:bg-sky-500/[0.12]', onClick: () => navigate('/recipes') },
    { key: 'collections', icon: LibraryBig, label: t('home.stats.collections'), value: collectionsCount, color: 'text-amber-500', bg: 'bg-amber-500/[0.1] dark:bg-amber-500/[0.12]', onClick: () => navigate('/collections') },
  ];

  return (
    <div className="relative space-y-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden">
        <img src="/rasoi-wordmark-color.svg" alt="" className="w-[min(70%,42rem)] max-w-full opacity-[0.07] dark:hidden" />
        <img src="/rasoi-wordmark-inverse.svg" alt="" className="hidden w-[min(70%,42rem)] max-w-full opacity-[0.08] dark:block" />
      </div>
      <div className="relative z-10 space-y-5">
        <PageHeader
          eyebrow={t('home.eyebrow')}
          title={t('home.welcomeTitle')}
          description={t('home.description')}
        />

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={card.onClick}
                className="rasoi-card rasoi-slide-up group p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.bg} ${card.color}`}>
                    <Icon size={20} />
                  </div>
                  <span className="text-3xl font-semibold tracking-[-0.03em] text-rasoi-role-text">{card.value}</span>
                </div>
                <p className="mt-4 text-sm font-medium text-rasoi-ink/60 dark:text-white/55">{card.label}</p>
              </button>
            );
          })}

        </section>

        <section className="rasoi-card p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="rasoi-label">{t('home.gettingStarted.title')}</p>
              <p className="mt-3 text-sm leading-7 text-rasoi-ink/70 dark:text-white/65">
                {stats.total > 0 ? t('home.gettingStarted.hasRecipes') : t('home.gettingStarted.description')}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Button type="primary" icon={<Plus size={16} />} onClick={() => navigate('/recipes/new')}>
                {t('home.addRecipe')}
              </Button>
              <Button icon={<BookOpen size={16} />} onClick={() => navigate('/recipes')}>
                {t('home.browseRecipes')}
              </Button>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="rasoi-label">{t('home.recentlyCooked.label')}</p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-rasoi-role-text">{t('home.recentlyCooked.title')}</h2>
            </div>
          </div>

          {recentlyCooked.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {recentlyCooked.map(({ recipe, cookedAt }) => (
                <div
                  key={recipe.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/recipes/${recipe.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/recipes/${recipe.id}`); } }}
                  className="rasoi-card group cursor-pointer overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg"
                >
                  <div className="relative h-36 overflow-hidden bg-rasoi-ink/[0.04] dark:bg-white/[0.04]">
                    <Tooltip title={t('collections.remove')}>
                      <button
                        type="button"
                        aria-label={t('collections.remove')}
                        className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow-sm transition hover:bg-red-600"
                        onClick={(e) => { e.stopPropagation(); removeRecipeCooked(recipe.id); setCookRefresh((n) => n + 1); }}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <Minus size={14} strokeWidth={2.5} />
                      </button>
                    </Tooltip>
                    {recipe.imageDataUrl ? <img src={recipe.imageDataUrl} alt={recipe.name} draggable={false} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" /> : <RecipeImagePlaceholder iconSize={34} name={recipe.name} />}
                  </div>
                  <div className="p-4">
                    <p className="truncate text-sm font-semibold text-rasoi-role-text">{recipe.name}</p>
                    <p className="mt-1 truncate text-xs text-rasoi-ink/55 dark:text-white/50">
                      {t('home.recentlyCooked.on', { date: new Date(cookedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rasoi-card p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rasoi-primary/[0.1] text-rasoi-primary dark:bg-rasoi-accent/[0.12] dark:text-rasoi-accent">
                <UtensilsCrossed size={26} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-rasoi-role-text">{t('home.recentlyCooked.emptyTitle')}</h3>
              <p className="mt-2 text-sm text-rasoi-ink/60 dark:text-white/55">{t('home.recentlyCooked.emptyDescription')}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
