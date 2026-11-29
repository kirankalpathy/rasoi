import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { App, AutoComplete, Button, Empty, Input, Pagination, Segmented, Select } from 'antd';
import { AlertTriangle, ArrowDownAZ, ArrowUpAZ, Heart, HeartCrack, LayoutGrid, List, RotateCcw, Search, Undo2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import CollectionCard from '../components/collections/CollectionCard';
import CollectionListItem from '../components/collections/CollectionListItem';
import RecipeCard from '../components/recipes/RecipeCard';
import RecipeListItem from '../components/recipes/RecipeListItem';
import FilterMultiSelect from '../components/common/FilterMultiSelect';
import { useI18n } from '../i18n';
import { useViewMode } from '../hooks/useViewMode';
import { PAGE_SIZE_OPTIONS, usePageSize } from '../hooks/usePageSize';
import { subscribeDb } from '../services/dbEvents';
import { deleteRecipe, loadRecipes, restoreRecipe, toggleFavourite } from '../services/recipes';
import { loadCollections, toggleCollectionFavourite } from '../services/collections';
import { useCookModeSettings } from '../context/CookModeSettingsContext';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';
import { COURSE_OPTIONS, DIETARY_CATEGORY_OPTIONS, SKILL_LEVEL_OPTIONS } from '../config/recipeConfig';
import { applyRecipeOrder, getRecipeOrder, moveInOrder, setRecipeOrder } from '../utils/recipeOrder';
import { applyCollectionOrder, getCollectionOrder, moveInCollectionOrder, setCollectionOrder } from '../utils/collectionOrder';
import type { Recipe } from '../types/recipe';
import type { Collection } from '../types/collection';
import { useToast } from '../components/common/toast/ToastProvider';

type SortBy = 'manual' | 'name-asc' | 'name-desc';

export default function FavouritesPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { modal } = App.useApp();
  const { settings: cookSettings } = useCookModeSettings();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState<string[]>([]);
  const [cuisineFilter, setCuisineFilter] = useState<string[]>([]);
  const [courseFilter, setCourseFilter] = useState<string[]>([]);
  const [skillFilter, setSkillFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>('manual');
  const [viewMode, setViewMode] = useViewMode();
  const [pageSize, setPageSize] = usePageSize();
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize));
  const [recipePage, setRecipePage] = useState(1);

  const refresh = useCallback(async () => {
    try {
      const [all, allCollections] = await Promise.all([loadRecipes(), loadCollections()]);
      setAllRecipes(all);
      setRecipes(all.filter((r) => r.favourite));
      setCollections(allCollections.filter((c) => c.favourite));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

  const matchesRecipeFilters = useCallback((r: Recipe, ignore?: 'diet' | 'cuisine' | 'course' | 'skill') => {
    const q = search.trim().toLowerCase();
    if (cookSettings.vegOnly && dietaryCategoryToFoodLabel(r.dietaryCategory) !== 'veg') return false;
    if (q && !r.name.toLowerCase().includes(q) && !r.cuisine.toLowerCase().includes(q)) return false;
    if (ignore !== 'diet' && dietFilter.length > 0 && !dietFilter.includes(r.dietaryCategory)) return false;
    if (ignore !== 'cuisine' && cuisineFilter.length > 0 && !cuisineFilter.includes(r.cuisine)) return false;
    if (ignore !== 'course' && courseFilter.length > 0 && !courseFilter.includes(r.course)) return false;
    if (ignore !== 'skill' && skillFilter.length > 0 && !skillFilter.includes(r.skillLevel)) return false;
    return true;
  }, [search, cookSettings.vegOnly, dietFilter, cuisineFilter, courseFilter, skillFilter]);

  const filteredRecipes = useMemo(() => {
    let result = recipes.filter((r) => matchesRecipeFilters(r));
    if (sortBy === 'manual') {
      result = applyRecipeOrder(result, getRecipeOrder());
    } else {
      result = [...result].sort((a, b) => {
        const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        return sortBy === 'name-desc' ? -cmp : cmp;
      });
    }
    return result;
  }, [recipes, matchesRecipeFilters, sortBy]);

  const filteredCollections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const hasRecipeFilters = dietFilter.length > 0 || cuisineFilter.length > 0 || courseFilter.length > 0 || skillFilter.length > 0 || cookSettings.vegOnly;
    const result = collections.filter((c) => {
      const nameMatch = !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
      const collectionRecipes = c.recipeIds.map((id) => allRecipes.find((r) => r.id === id)).filter((r): r is Recipe => !!r);
      const hasMatchingRecipe = collectionRecipes.some((r) => matchesRecipeFilters(r));
      if (q || hasRecipeFilters) return nameMatch || hasMatchingRecipe;
      return true;
    });
    if (sortBy === 'manual') {
      return applyCollectionOrder(result, getCollectionOrder());
    }
    result.sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      return sortBy === 'name-desc' ? -cmp : cmp;
    });
    return result;
  }, [collections, allRecipes, search, dietFilter, cuisineFilter, courseFilter, skillFilter, cookSettings.vegOnly, matchesRecipeFilters, sortBy]);

  const dietOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesRecipeFilters(r, 'diet')).map((r) => r.dietaryCategory));
    return DIETARY_CATEGORY_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, matchesRecipeFilters]);
  const cuisineOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesRecipeFilters(r, 'cuisine')).map((r) => r.cuisine).filter(Boolean));
    return Array.from(present).sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c }));
  }, [recipes, matchesRecipeFilters]);
  const courseOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesRecipeFilters(r, 'course')).map((r) => r.course));
    return COURSE_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, matchesRecipeFilters]);
  const skillOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesRecipeFilters(r, 'skill')).map((r) => r.skillLevel));
    return SKILL_LEVEL_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, matchesRecipeFilters]);

  const hasNonDefaultState = search.trim().length > 0 || dietFilter.length > 0 || cuisineFilter.length > 0 || courseFilter.length > 0 || skillFilter.length > 0 || sortBy !== 'manual';
  const canReorder = sortBy === 'manual' && !hasNonDefaultState;
  const canReorderRecipes = canReorder;
  const resetAll = () => { setSearch(''); setDietFilter([]); setCuisineFilter([]); setCourseFilter([]); setSkillFilter([]); setSortBy('manual'); setRecipePage(1); };

  useEffect(() => { setRecipePage(1); }, [search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, pageSize]);
  useEffect(() => { setPageSizeInput(String(pageSize)); }, [pageSize]);
  const commitPageSize = (raw: string) => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) { setPageSizeInput(String(pageSize)); return; }
    const n = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(n) || n < 1) { setPageSizeInput(String(pageSize)); return; }
    const clamped = Math.min(96, n);
    setPageSize(clamped); setPageSizeInput(String(clamped)); setRecipePage(1);
  };
  const recipeTotal = filteredRecipes.length;
  const recipeMaxPage = Math.max(1, Math.ceil(recipeTotal / pageSize));
  const recipeCurrentPage = Math.min(recipePage, recipeMaxPage);
  const pagedRecipes = useMemo(() => {
    const start = (recipeCurrentPage - 1) * pageSize;
    return filteredRecipes.slice(start, start + pageSize);
  }, [filteredRecipes, recipeCurrentPage, pageSize]);

  const handleToggleFavourite = async (recipe: Recipe) => {
    try {
      const updated = await toggleFavourite(recipe.id);
      if (updated) {
        toast.neutral(updated.favourite ? <>{updated.name} is now a favourite!</> : <>{updated.name} is removed from your favourites</>, {
          icon: updated.favourite ? <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> : <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" />,
        });
      }
      void refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not update favourite.'); }
  };

  const handleDelete = (recipe: Recipe) => {
    modal.confirm({
      title: <span className="text-red-500">{t('recipes.deleteConfirm.title', { recipe: recipe.name })}</span>,
      icon: <AlertTriangle size={20} className="mr-2 text-red-500" />,
      content: <div className="text-sm text-rasoi-role-text">{t('recipes.deleteConfirm.body', { recipe: recipe.name })}</div>,
      okText: t('common.proceed'), cancelText: t('common.cancel'), okButtonProps: { danger: true }, centered: true,
      onOk: async () => {
        try {
          await deleteRecipe(recipe.id);
          toast.success(t('recipes.deleted', { recipe: recipe.name }), {
            action: { label: t('common.undo'), icon: <Undo2 size={14} />, onClick: () => { void (async () => { try { await restoreRecipe(recipe); toast.success(t('recipes.restored', { recipe: recipe.name })); void refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not restore recipe.'); } })(); } },
          });
          void refresh();
        } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not delete recipe.'); }
      },
    });
  };

  const handleToggleCollectionFavourite = async (collection: Collection) => {
    try {
      const updated = await toggleCollectionFavourite(collection.id);
      if (updated) {
        toast.neutral(updated.favourite ? <>{updated.name} is now a favourite!</> : <>{updated.name} is removed from your favourites</>, {
          icon: updated.favourite ? <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> : <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" />,
        });
      }
      void refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not update favourite.'); }
  };

  const isEmpty = !loading && collections.length === 0 && recipes.length === 0;
  const noMatches = !loading && !isEmpty && filteredCollections.length === 0 && filteredRecipes.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={t('nav.group.overview')} title={t('favourites.title')} description={t('favourites.description')} />

      <div className="rasoi-card rasoi-slide-up p-3 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/55 dark:text-white/50">Filter</h2>
            <Segmented size="small" value={viewMode} onChange={(v) => setViewMode(v as 'grid' | 'list')} options={[{ value: 'grid', icon: <LayoutGrid size={14} />, 'aria-label': 'Grid', tooltip: 'Grid view' } as any, { value: 'list', icon: <List size={14} />, 'aria-label': 'List', tooltip: 'List view' } as any]} />
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="w-full lg:w-52 xl:w-56 lg:shrink-0">
              <Input allowClear value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" prefix={<Search size={14} className="text-rasoi-ink/40 dark:text-white/35" />} />
            </div>
            <div className="grid flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <FilterMultiSelect disabled={isEmpty} placeholder="Diet Category" value={dietFilter} onChange={setDietFilter} options={dietOptions} />
              <FilterMultiSelect disabled={isEmpty} placeholder="Cuisine" value={cuisineFilter} onChange={setCuisineFilter} options={cuisineOptions} />
              <FilterMultiSelect disabled={isEmpty} placeholder="Course" value={courseFilter} onChange={setCourseFilter} options={courseOptions} />
              <FilterMultiSelect disabled={isEmpty} placeholder="Skill Level" value={skillFilter} onChange={setSkillFilter} options={skillOptions} />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-[220px]">
              <Select
                value={sortBy}
                onChange={(v) => setSortBy(v)}
                aria-label="Sort"
                className="w-full"
                options={[
                  { value: 'manual', label: <span className="inline-flex items-center gap-2"><List size={14} className="text-rasoi-ink/45 dark:text-white/45" /><span>Custom Sort</span></span> },
                  { value: 'name-asc', label: <span className="inline-flex items-center gap-2"><ArrowDownAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" /><span>Name <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Ascending</span></span></span> },
                  { value: 'name-desc', label: <span className="inline-flex items-center gap-2"><ArrowUpAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" /><span>Name <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Descending</span></span></span> },
                ]}
              />
            </div>
            {hasNonDefaultState && (
              <Button icon={<RotateCcw size={14} />} onClick={resetAll} className="!border-amber-500 !text-amber-600 hover:!bg-amber-500/10 hover:!border-amber-600 hover:!text-amber-700 dark:!border-amber-400 dark:!text-amber-400 dark:hover:!bg-amber-400/10">Reset</Button>
            )}
          </div>
        </div>
      </div>

      {cookSettings.vegOnly && (
        <div className="rasoi-fade-in flex items-center gap-2 rounded-xl border border-rasoi-success-accent/20 bg-rasoi-success-accent/10 px-3 py-2 text-sm text-rasoi-role-text">
          <FoodLabelIndicator state="veg" size={14} />
          <span>{t('vegOnly.filterNotice')}</span>
        </div>
      )}

      {isEmpty ? (
        <div className="rasoi-card p-10">
          <Empty description={<div><p className="text-sm font-medium text-rasoi-role-text">{t('favourites.empty.title')}</p><p className="mt-1 text-sm text-rasoi-ink/55 dark:text-white/50">{t('favourites.empty.description')}</p></div>} />
        </div>
      ) : noMatches ? (
        <div className="rasoi-card p-10">
          <Empty description={<div><p className="text-sm font-medium text-rasoi-role-text">No matching favourites</p><p className="mt-1 text-sm text-rasoi-ink/55 dark:text-white/50">Try adjusting your search or filters.</p></div>} />
        </div>
      ) : (
        <div className="space-y-8">
          {filteredCollections.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-rasoi-role-text">Collections <span className="ml-1 text-xs font-normal text-rasoi-ink/45 dark:text-white/40">({filteredCollections.length})</span></h2>
              {viewMode === 'list' ? (
                <div className="space-y-2">
                  {filteredCollections.map((collection, idx) => (
                    <CollectionListItem
                      key={collection.id}
                      collection={collection}
                      recipes={allRecipes}
                      position={idx + 1}
                      onOpen={(c) => navigate(`/collections/${c.id}`)}
                      onToggleFavourite={(c) => void handleToggleCollectionFavourite(c)}
                      onMoveUp={canReorder ? () => { const prev = filteredCollections[idx - 1]; if (prev) { const next = moveInCollectionOrder(getCollectionOrder(), collections.map((c) => c.id), collection.id, prev.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                      onMoveDown={canReorder ? () => { const nextI = filteredCollections[idx + 1]; if (nextI) { const next = moveInCollectionOrder(getCollectionOrder(), collections.map((c) => c.id), collection.id, nextI.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                      disableMoveUp={idx === 0}
                      disableMoveDown={idx === filteredCollections.length - 1}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCollections.map((collection, idx) => (
                    <CollectionCard
                      key={collection.id}
                      collection={collection}
                      recipes={allRecipes}
                      position={idx + 1}
                      onOpen={(c) => navigate(`/collections/${c.id}`)}
                      onToggleFavourite={(c) => void handleToggleCollectionFavourite(c)}
                      onMoveLeft={canReorder ? () => { const prev = filteredCollections[idx - 1]; if (prev) { const next = moveInCollectionOrder(getCollectionOrder(), collections.map((c) => c.id), collection.id, prev.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                      onMoveRight={canReorder ? () => { const nextI = filteredCollections[idx + 1]; if (nextI) { const next = moveInCollectionOrder(getCollectionOrder(), collections.map((c) => c.id), collection.id, nextI.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                      disableMoveLeft={idx === 0}
                      disableMoveRight={idx === filteredCollections.length - 1}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {filteredRecipes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-rasoi-role-text">Recipes <span className="ml-1 text-xs font-normal text-rasoi-ink/45 dark:text-white/40">({filteredRecipes.length})</span></h2>
              {viewMode === 'list' ? (
                <div className="space-y-2">
                  {pagedRecipes.map((recipe, idx) => (
                    <RecipeListItem
                      key={recipe.id}
                      recipe={recipe}
                      position={(recipeCurrentPage - 1) * pageSize + idx + 1}
                      onOpen={(r) => navigate(`/recipes/${r.id}`)}
                      onEdit={(r) => navigate(`/recipes/${r.id}/edit`)}
                      onDelete={handleDelete}
                      onToggleFavourite={(r) => void handleToggleFavourite(r)}
                      onMoveUp={canReorderRecipes ? () => { const prev = pagedRecipes[idx - 1]; if (prev) { const next = moveInOrder(getRecipeOrder(), recipes.map((r) => r.id), recipe.id, prev.id); setRecipeOrder(next); setRecipes((p) => applyRecipeOrder(p, next)); } } : undefined}
                      onMoveDown={canReorderRecipes ? () => { const nextR = pagedRecipes[idx + 1]; if (nextR) { const next = moveInOrder(getRecipeOrder(), recipes.map((r) => r.id), recipe.id, nextR.id); setRecipeOrder(next); setRecipes((p) => applyRecipeOrder(p, next)); } } : undefined}
                      disableMoveUp={idx === 0}
                      disableMoveDown={idx === pagedRecipes.length - 1}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-4">
                  {pagedRecipes.map((recipe, idx) => (
                    <div key={recipe.id} className="rasoi-card-enter flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-2rem)/3)] [html.rasoi-sidebar-collapsed_&]:xl:w-[calc((100%-3rem)/4)]">
                      <RecipeCard
                        recipe={recipe}
                        position={(recipeCurrentPage - 1) * pageSize + idx + 1}
                        onOpen={(r) => navigate(`/recipes/${r.id}`)}
                        onEdit={(r) => navigate(`/recipes/${r.id}/edit`)}
                        onDelete={handleDelete}
                        onToggleFavourite={(r) => void handleToggleFavourite(r)}
                        onMoveLeft={canReorderRecipes ? () => { const prev = pagedRecipes[idx - 1]; if (prev) { const next = moveInOrder(getRecipeOrder(), recipes.map((r) => r.id), recipe.id, prev.id); setRecipeOrder(next); setRecipes((p) => applyRecipeOrder(p, next)); } } : undefined}
                        onMoveRight={canReorderRecipes ? () => { const nextR = pagedRecipes[idx + 1]; if (nextR) { const next = moveInOrder(getRecipeOrder(), recipes.map((r) => r.id), recipe.id, nextR.id); setRecipeOrder(next); setRecipes((p) => applyRecipeOrder(p, next)); } } : undefined}
                        disableMoveLeft={idx === 0}
                        disableMoveRight={idx === pagedRecipes.length - 1}
                      />
                    </div>
                  ))}
                </div>
              )}
              {recipeTotal > 0 ? (
                <div className="flex justify-center pt-2">
                  <Pagination
                    current={recipeCurrentPage}
                    pageSize={pageSize}
                    total={recipeTotal}
                    showSizeChanger={false}
                    align="center"
                    onChange={(p) => setRecipePage(p)}
                    showTotal={(tCount, range) => (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">
                          <AutoComplete
                            size="small"
                            value={pageSizeInput}
                            options={PAGE_SIZE_OPTIONS}
                            onSelect={(value: string) => commitPageSize(value)}
                            onChange={(value: string) => setPageSizeInput(value.replace(/[^\d]/g, ''))}
                            onBlur={() => commitPageSize(pageSizeInput)}
                            onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); commitPageSize(pageSizeInput); (e.currentTarget as HTMLElement).blur(); } }}
                            style={{ width: 64 }}
                            popupMatchSelectWidth={64}
                            filterOption={(input: string, option?: { value?: string }) => (option?.value ?? '').includes(input)}
                          />
                          <span>{t('common.pagination.items')}</span>
                        </span>
                        <span className="text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">{tCount > 0 ? `${range[0]}-${range[1]} ${t('common.pagination.of')} ${tCount}` : `0 ${t('common.pagination.of')} ${tCount}`}</span>
                      </>
                    )}
                  />
                </div>
              ) : null}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
