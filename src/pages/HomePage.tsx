import { useEffect, useMemo, useState } from 'react';
import { Button } from 'antd';
import { ArrowRight, BookOpen, Globe, Heart, LibraryBig, Plus, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { loadRecipes, toggleFavourite } from '../services/recipes';
import { loadCollections } from '../services/collections';
import { getRecentlyCookedRecipeIds, removeRecipeCooked } from '../services/cookHistory';
import { subscribeDb } from '../services/dbEvents';
import type { Recipe } from '../types/recipe';
import RecipeCard from '../components/recipes/RecipeCard';
import StatCard from '../components/common/StatCard';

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

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning!' : hour < 17 ? 'Good afternoon!' : 'Good evening!';

  const recentlyAdded = useMemo(() => {
    return [...recipes]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 4);
  }, [recipes]);

  return (
    <div className="relative space-y-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden">
      </div>
      <div className="relative z-10 space-y-5">
        <PageHeader
          eyebrow={t('home.eyebrow')}
          title={greeting}
          description="What's cooking today?"
        />

        <section className="rasoi-card overflow-hidden bg-gradient-to-br from-rasoi-shell via-white to-amber-500/[0.05] p-6 dark:from-[#2B2520] dark:via-rasoi-dark-surface dark:to-[#1F1B17] sm:p-8">
          <p className="rasoi-label">Quick Action</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-rasoi-role-text sm:text-3xl">What do you want to do today?</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="primary" icon={<Plus size={16} />} onClick={() => navigate('/recipes/new')}>New Recipe</Button>
            <Button icon={<LibraryBig size={16} />} onClick={() => navigate('/collections')}>Browse Collections</Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard layout="stacked" tint="primary" icon={<BookOpen size={16} />} value={String(stats.total)} label={t('home.stats.totalRecipes')} subtext="Curated by you" onClick={() => navigate('/recipes')} className="rasoi-slide-up" />
          <StatCard layout="stacked" tint="red" icon={<Heart size={16} />} value={String(stats.favourites + favouriteCollectionsCount)} label={t('home.stats.favourites')} subtext="Your go-to dishes" onClick={() => navigate('/favourites')} className="rasoi-slide-up" />
          <StatCard layout="stacked" tint="sky" icon={<Globe size={16} />} value={String(stats.cuisines)} label={t('home.stats.cuisines')} subtext="Explore different flavours" onClick={() => navigate('/recipes')} className="rasoi-slide-up" />
          <StatCard layout="stacked" tint="amber" icon={<LibraryBig size={16} />} value={String(collectionsCount)} label={t('home.stats.collections')} subtext="Curated recipe sets" onClick={() => navigate('/collections')} className="rasoi-slide-up" />
        </section>


        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="rasoi-label">Library</p>
              <h2 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-rasoi-role-text">Recently Added</h2>
            </div>
            <Button type="link" className="inline-flex items-center gap-1 px-0" onClick={() => navigate('/recipes')}>
              View All
              <ArrowRight size={14} />
            </Button>
          </div>
          {recentlyAdded.length > 0 ? (
            <div className="flex flex-wrap gap-4">
              {recentlyAdded.map((recipe) => (
                <div key={recipe.id} className="flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-2rem)/3)] [html.rasoi-sidebar-collapsed_&]:xl:w-[calc((100%-3rem)/4)]">
                  <RecipeCard
                    recipe={recipe}
                    onOpen={(r) => navigate(`/recipes/${r.id}`)}
                    onToggleFavourite={(r) => { void toggleFavourite(r.id).then(() => { void (async () => { const rcp = await loadRecipes(); setRecipes(rcp); })(); }); }}
                    subtitle={`Added on ${new Date(recipe.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="rasoi-card p-8 text-center text-sm text-rasoi-ink/55 dark:text-white/50">No recipes added yet.</div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-rasoi-role-text">Recently Cooked</h2>
          </div>

          {recentlyCooked.length > 0 ? (
            <div className="flex flex-wrap gap-4">
              {recentlyCooked.map(({ recipe, cookedAt }) => (
                <div key={recipe.id} className="flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-2rem)/3)] [html.rasoi-sidebar-collapsed_&]:xl:w-[calc((100%-3rem)/4)]">
                  <RecipeCard
                    recipe={recipe}
                    onOpen={(r) => navigate(`/recipes/${r.id}`)}
                    onRemove={() => { removeRecipeCooked(recipe.id); setCookRefresh((n) => n + 1); }}
                    subtitle={t('home.recentlyCooked.on', { date: new Date(cookedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) })}
                  />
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
