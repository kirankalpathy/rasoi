import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, App, AutoComplete, Button, Empty, Input, Pagination, Segmented, Select, Tag } from 'antd';
import { AlertTriangle, ArrowDownAZ, ArrowUpAZ, Globe, GraduationCap, LayoutGrid, List, Sprout, RotateCcw, Search, UtensilsCrossed } from 'lucide-react';
import FilterMultiSelect from '../common/FilterMultiSelect';
import RecipeCard from './RecipeCard';
import RecipeListItem from './RecipeListItem';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, SKILL_LEVEL_OPTIONS } from '../../config/recipeConfig';
import { useI18n } from '../../i18n';
import { useViewMode } from '../../hooks/useViewMode';
import { PAGE_SIZE_OPTIONS, usePageSize } from '../../hooks/usePageSize';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import { getTagColorProps } from '../../utils/color';
import type { Recipe } from '../../types/recipe';

type RecipesViewState = {
  search: string;
  dietFilter: string[];
  cuisineFilter: string[];
  courseFilter: string[];
  skillFilter: string[];
  sortBy: 'manual' | 'name-asc' | 'name-desc';
  groupBy: 'none' | 'dietaryCategory' | 'course' | 'skillLevel' | 'cuisine';
  page: number;
  pageSize: number;
};

function loadViewState(storageKey: string): Partial<RecipesViewState> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<RecipesViewState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface RecipeCollectionProps {
  recipes: Recipe[];
  loading?: boolean;
  error?: string | null;
  storageKey: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  onOpen: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onRemove?: (recipe: Recipe) => void;
  onToggleFavourite?: (recipe: Recipe) => void;
  onReorder?: (sourceId: string, targetId: string) => void;
  defaultSortBy?: 'manual' | 'name-asc' | 'name-desc';
}

export default function RecipeCollection({
  recipes,
  loading = false,
  error,
  storageKey,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onOpen,
  onEdit,
  onDelete,
  onRemove,
  onToggleFavourite,
  onReorder,
  defaultSortBy = 'name-asc',
}: RecipeCollectionProps) {
  const { t } = useI18n();
  const { modal } = App.useApp();
  const { settings: cookSettings } = useCookModeSettings();
  const [initialView] = useState(() => loadViewState(storageKey));
  const didMountRef = useRef(false);
  const [search, setSearch] = useState(initialView.search ?? '');
  const [dietFilter, setDietFilter] = useState<string[]>(Array.isArray((initialView as any).dietFilter) ? (initialView as any).dietFilter : []);
  const [cuisineFilter, setCuisineFilter] = useState<string[]>(Array.isArray(initialView.cuisineFilter) ? initialView.cuisineFilter : []);
  const [courseFilter, setCourseFilter] = useState<string[]>(Array.isArray(initialView.courseFilter) ? initialView.courseFilter : []);
  const [skillFilter, setSkillFilter] = useState<string[]>(Array.isArray(initialView.skillFilter) ? initialView.skillFilter : []);
  const [sortBy, setSortBy] = useState<'manual' | 'name-asc' | 'name-desc'>(() => {
    const saved = initialView.sortBy;
    if (saved === 'manual' || saved === 'name-desc') return saved;
    if (saved === 'name-asc') return defaultSortBy === 'manual' ? 'manual' : 'name-asc';
    return defaultSortBy;
  });
  const [groupBy, setGroupBy] = useState<'none' | 'dietaryCategory' | 'course' | 'skillLevel' | 'cuisine'>(
    initialView.groupBy === 'dietaryCategory' || initialView.groupBy === 'course' || initialView.groupBy === 'skillLevel' || initialView.groupBy === 'cuisine' ? initialView.groupBy : 'none'
  );
  const [activeGroupKey, setActiveGroupKey] = useState<string | null>(null);
  const [page, setPage] = useState(typeof initialView.page === 'number' && initialView.page > 0 ? initialView.page : 1);
  const [pageSize, setPageSize] = usePageSize();
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize));
  const [viewMode, setViewMode] = useViewMode();

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setPage(1);
  }, [search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, groupBy, pageSize]);

  useEffect(() => {
    if (groupBy !== 'none' && sortBy === 'manual') setSortBy('name-asc');
  }, [groupBy, sortBy]);

  useEffect(() => {
    setActiveGroupKey(null);
  }, [groupBy, search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [activeGroupKey]);

  useEffect(() => {
    const state = { search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, groupBy, page, pageSize };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, [storageKey, search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, groupBy, page, pageSize]);

  useEffect(() => {
    setPageSizeInput(String(pageSize));
  }, [pageSize]);

  const commitPageSize = (raw: string) => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) {
      setPageSizeInput(String(pageSize));
      return;
    }
    const n = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(n) || n < 1) {
      setPageSizeInput(String(pageSize));
      return;
    }
    const clamped = Math.min(96, n);
    setPageSize(clamped);
    setPageSizeInput(String(clamped));
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = recipes.filter((r) => {
      if (cookSettings.vegOnly && dietaryCategoryToFoodLabel(r.dietaryCategory) !== 'veg') return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.cuisine.toLowerCase().includes(q) && !(r.tags ?? []).some((t) => t.toLowerCase().includes(q)) && !(r.alsoKnownAs ?? []).some((t) => t.toLowerCase().includes(q))) return false;
      if (dietFilter.length > 0 && !dietFilter.includes(r.dietaryCategory)) return false;
      if (cuisineFilter.length > 0 && !cuisineFilter.includes(r.cuisine)) return false;
      if (courseFilter.length > 0 && !courseFilter.includes(r.course)) return false;
      if (skillFilter.length > 0 && !skillFilter.includes(r.skillLevel)) return false;
      return true;
    });
    if (sortBy !== 'manual') {
      result.sort((a, b) => {
        const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        return sortBy === 'name-desc' ? -cmp : cmp;
      });
    }
    return result;
  }, [recipes, search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, cookSettings.vegOnly]);

  const groupMetaFor = (key: string, gb: typeof groupBy) => {
    if (gb === 'dietaryCategory') {
      const o = DIETARY_CATEGORY_OPTIONS.find((x) => x.value === key);
      return { label: o?.label ?? key, icon: o?.icon ?? null, color: o?.color ?? null, order: o ? DIETARY_CATEGORY_OPTIONS.indexOf(o) : 999 };
    }
    if (gb === 'course') {
      const o = COURSE_OPTIONS.find((x) => x.value === key);
      return { label: o?.label ?? key, icon: o?.icon ?? null, color: o?.color ?? null, order: o ? COURSE_OPTIONS.indexOf(o) : 999 };
    }
    if (gb === 'skillLevel') {
      const o = SKILL_LEVEL_OPTIONS.find((x) => x.value === key);
      return { label: o?.label ?? key, icon: o?.icon ?? null, color: o?.color ?? null, order: o ? SKILL_LEVEL_OPTIONS.indexOf(o) : 999 };
    }
    const o = DEFAULT_CUISINE_OPTIONS.find((x) => x.name === key);
    return { label: key || 'Unknown', icon: o?.icon ?? (key ? CUSTOM_CUISINE_ICON : null), color: o?.color ?? (key ? CUSTOM_CUISINE_COLOR : null), order: o ? DEFAULT_CUISINE_OPTIONS.indexOf(o) : 999 };
  };

  const groupSummaries = useMemo(() => {
    if (groupBy === 'none') return [];
    const counts = new Map<string, number>();
    for (const r of filtered) {
      const key = groupBy === 'dietaryCategory' ? r.dietaryCategory : groupBy === 'course' ? r.course : groupBy === 'skillLevel' ? r.skillLevel : r.cuisine || 'Unknown';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([key, count]) => {
      const meta = groupMetaFor(key, groupBy);
      return { key, count, ...meta };
    }).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  }, [filtered, groupBy]);

  const selectedGroupKey = useMemo(() => {
    if (groupBy === 'none') return null;
    if (activeGroupKey && groupSummaries.some((g) => g.key === activeGroupKey)) return activeGroupKey;
    return groupSummaries[0]?.key ?? null;
  }, [groupBy, activeGroupKey, groupSummaries]);

  const displayed = useMemo(() => {
    if (groupBy === 'none' || !selectedGroupKey) return filtered;
    return filtered.filter((r) => {
      const key = groupBy === 'dietaryCategory' ? r.dietaryCategory : groupBy === 'course' ? r.course : groupBy === 'skillLevel' ? r.skillLevel : r.cuisine || 'Unknown';
      return key === selectedGroupKey;
    });
  }, [filtered, groupBy, selectedGroupKey]);

  const total = displayed.length;
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, maxPage);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return displayed.slice(start, start + pageSize);
  }, [displayed, currentPage, pageSize]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ key: 'all', label: '', items: paged, icon: null as any, color: null as string | null }];
    const meta = selectedGroupKey ? groupMetaFor(selectedGroupKey, groupBy) : null;
    return [{ key: selectedGroupKey ?? 'all', label: meta?.label ?? '', items: paged, icon: meta?.icon ?? null, color: meta?.color ?? null }];
  }, [paged, groupBy, selectedGroupKey]);

  const hasNonDefaultState =
    search.trim().length > 0 ||
    dietFilter.length > 0 ||
    cuisineFilter.length > 0 ||
    courseFilter.length > 0 ||
    skillFilter.length > 0 ||
    sortBy !== defaultSortBy ||
    groupBy !== 'none';
  const noData = recipes.length === 0;
  const canReorder = !!onReorder && sortBy === 'manual' && groupBy === 'none' && search.trim().length === 0 && dietFilter.length === 0 && cuisineFilter.length === 0 && courseFilter.length === 0 && skillFilter.length === 0;

  const matchesFilters = (r: Recipe, ignore?: 'diet' | 'cuisine' | 'course' | 'skill') => {
    if (cookSettings.vegOnly && dietaryCategoryToFoodLabel(r.dietaryCategory) !== 'veg') return false;
    if (ignore !== 'diet' && dietFilter.length > 0 && !dietFilter.includes(r.dietaryCategory)) return false;
    if (ignore !== 'cuisine' && cuisineFilter.length > 0 && !cuisineFilter.includes(r.cuisine)) return false;
    if (ignore !== 'course' && courseFilter.length > 0 && !courseFilter.includes(r.course)) return false;
    if (ignore !== 'skill' && skillFilter.length > 0 && !skillFilter.includes(r.skillLevel)) return false;
    return true;
  };

  const cuisineOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesFilters(r, 'cuisine')).map((r) => r.cuisine).filter(Boolean));
    return Array.from(present).sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c }));
  }, [recipes, dietFilter, courseFilter, skillFilter, cookSettings.vegOnly]);

  const courseOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesFilters(r, 'course')).map((r) => r.course));
    return COURSE_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, dietFilter, cuisineFilter, skillFilter, cookSettings.vegOnly]);

  const skillOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesFilters(r, 'skill')).map((r) => r.skillLevel));
    return SKILL_LEVEL_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, dietFilter, cuisineFilter, courseFilter, cookSettings.vegOnly]);

  const dietOptions = useMemo(() => {
    const present = new Set(recipes.filter((r) => matchesFilters(r, 'diet')).map((r) => r.dietaryCategory));
    return DIETARY_CATEGORY_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes, cuisineFilter, courseFilter, skillFilter, cookSettings.vegOnly]);

  const resetAll = () => {
    setSearch('');
    setDietFilter([]);
    setCuisineFilter([]);
    setCourseFilter([]);
    setSkillFilter([]);
    setSortBy(defaultSortBy);
    setGroupBy('none');
  };

  return (
    <div className="space-y-5">
      {error && <Alert type="error" showIcon title={error} />}

      <div className="rasoi-card rasoi-slide-up p-3 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/55 dark:text-white/50">Filter</h2>
              <Segmented
                size="small"
                value={viewMode}
                onChange={(v) => setViewMode(v as 'grid' | 'list')}
                options={[
                  { value: 'grid', icon: <LayoutGrid size={14} />, 'aria-label': 'Grid', tooltip: 'Grid view' } as any,
                  { value: 'list', icon: <List size={14} />, 'aria-label': 'List', tooltip: 'List view' } as any,
                ]}
              />
            </div>
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              <div className="w-full lg:w-52 xl:w-56 lg:shrink-0">
                <Input
                  allowClear
                  disabled={noData}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  prefix={<Search size={14} className="text-rasoi-ink/40 dark:text-white/35" />}
                />
              </div>
              <div className="grid flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <FilterMultiSelect
                  disabled={noData}
                  placeholder="Diet Category"
                  value={dietFilter}
                  onChange={(v) => setDietFilter(v)}
                  options={dietOptions}
                />
                <FilterMultiSelect
                  disabled={noData}
                  placeholder="Cuisine"
                  value={cuisineFilter}
                  onChange={(v) => setCuisineFilter(v)}
                  options={cuisineOptions}
                />
                <FilterMultiSelect
                  disabled={noData}
                  placeholder="Course"
                  value={courseFilter}
                  onChange={(v) => setCourseFilter(v)}
                  options={courseOptions}
                />
                <FilterMultiSelect
                  disabled={noData}
                  placeholder="Skill Level"
                  value={skillFilter}
                  onChange={(v) => setSkillFilter(v)}
                  options={skillOptions}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/55 dark:text-white/50">Sort &amp; Group</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:max-w-xl">
              <Select
                disabled={noData}
                value={sortBy}
                onChange={(v) => setSortBy(v)}
                placeholder="Sort"
                aria-label="Sort recipes"
                options={[
                  ...(onReorder ? [{
                    value: 'manual' as const,
                    disabled: groupBy !== 'none',
                    label: (
                      <span className="inline-flex items-center gap-2">
                        <List size={14} className="text-rasoi-ink/45 dark:text-white/45" />
                        <span>Custom Sort</span>
                      </span>
                    ),
                  }] : []),
                  {
                    value: 'name-asc' as const,
                    label: (
                      <span className="inline-flex items-center gap-2">
                        <ArrowDownAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" />
                        <span className="flex flex-col leading-tight">
                          <span>Name</span>
                          <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Ascending</span>
                        </span>
                      </span>
                    ),
                  },
                  {
                    value: 'name-desc' as const,
                    label: (
                      <span className="inline-flex items-center gap-2">
                        <ArrowUpAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" />
                        <span className="flex flex-col leading-tight">
                          <span>Name</span>
                          <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Descending</span>
                        </span>
                      </span>
                    ),
                  },
                ]}
              />
              <Select
                disabled={noData}
                value={groupBy === 'none' ? undefined : groupBy}
                onChange={(v) => setGroupBy((v as 'dietaryCategory' | 'course' | 'skillLevel' | 'cuisine') ?? 'none')}
                allowClear
                placeholder="Group"
                aria-label="Group recipes"
                options={[
                  { value: 'dietaryCategory', label: <span className="inline-flex items-center gap-2"><Sprout size={14} className="text-rasoi-success-accent" />Diet Category</span> },
                  { value: 'course', label: <span className="inline-flex items-center gap-2"><UtensilsCrossed size={14} className="text-orange-500" />Course</span> },
                  { value: 'skillLevel', label: <span className="inline-flex items-center gap-2"><GraduationCap size={14} className="text-violet-500" />Skill Level</span> },
                  { value: 'cuisine', label: <span className="inline-flex items-center gap-2"><Globe size={14} className="text-sky-500" />Cuisine</span> },
                ]}
              />
            </div>
            {hasNonDefaultState && (
              <div className="flex justify-end">
                <Button
                  icon={<RotateCcw size={14} />}
                  onClick={resetAll}
                  className="!border-amber-500 !text-amber-600 hover:!bg-amber-500/10 hover:!border-amber-600 hover:!text-amber-700 dark:!border-amber-400 dark:!text-amber-400 dark:hover:!bg-amber-400/10"
                >
                  Reset
                </Button>
              </div>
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

      {!loading && !error && filtered.length === 0 ? (
        <div className="rasoi-card rasoi-slide-up p-10">
          <Empty
            description={(
              <div>
                <p className="text-sm font-medium text-rasoi-role-text">{hasNonDefaultState ? 'No matching recipes' : emptyTitle}</p>
                <p className="mt-1 text-sm text-rasoi-ink/55 dark:text-white/50">{hasNonDefaultState ? 'Try adjusting your search, filters, sort, or group settings.' : emptyDescription}</p>
              </div>
            )}
          >
            {!hasNonDefaultState ? emptyAction : null}
          </Empty>
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {groupBy !== 'none' && groupSummaries.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {groupSummaries.map((g) => {
                  const Icon = g.icon as any;
                  const selected = g.key === selectedGroupKey;
                  const isCuisine = groupBy === 'cuisine';
                  const commonCls = `!m-0 !inline-flex !cursor-pointer !items-center !gap-1.5 !rounded-full !px-3 !py-1 !text-sm !font-medium transition-all duration-200 ${selected ? 'ring-2 ring-rasoi-primary/35 dark:ring-rasoi-accent/35 shadow-sm' : 'opacity-85 hover:opacity-100'}`;
                  const countCls = `ml-0.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] leading-5 ${selected ? 'bg-black/10 dark:bg-white/15' : 'bg-black/5 dark:bg-white/10'}`;
                  if (isCuisine) {
                    const colorProps = g.color ? getTagColorProps(g.color) : {};
                    return (
                      <Tag
                        key={g.key}
                        {...colorProps}
                        className={commonCls}
                        onClick={() => setActiveGroupKey(g.key)}
                      >
                        {Icon ? <Icon size={14} /> : null}
                        <span>{g.label}</span>
                        <span className={countCls}>{g.count}</span>
                      </Tag>
                    );
                  }
                  const colorProps = g.color ? getTagColorProps(g.color) : {};
                  return (
                    <Tag
                      key={g.key}
                      {...colorProps}
                      className={commonCls}
                      onClick={() => setActiveGroupKey(g.key)}
                    >
                      {Icon ? <Icon size={14} /> : null}
                      <span>{g.label}</span>
                      <span className={countCls}>{g.count}</span>
                    </Tag>
                  );
                })}
              </div>
            ) : null}
            {(() => { let pos = (currentPage - 1) * pageSize; return grouped.map((group) => (
              <section key={group.key} className="space-y-3">
                {viewMode === 'list' ? (
                  <div className="space-y-2">
                    {group.items.map((recipe, idx) => (
                      <RecipeListItem
                        key={recipe.id}
                        recipe={recipe}
                        position={++pos}
                        onOpen={onOpen}
                        onEdit={onEdit}
                        onRemove={onRemove}
                        onToggleFavourite={onToggleFavourite}
                        onMoveUp={canReorder ? () => { const prev = group.items[idx - 1]; if (prev) onReorder(recipe.id, prev.id); } : undefined}
                        onMoveDown={canReorder ? () => { const next = group.items[idx + 1]; if (next) onReorder(recipe.id, next.id); } : undefined}
                        disableMoveUp={idx === 0}
                        disableMoveDown={idx === group.items.length - 1}
                        onDelete={onDelete ? (r) => {
                          modal.confirm({
                            title: <span className="text-red-500">{t('recipes.deleteConfirm.title', { recipe: r.name })}</span>,
                            icon: <AlertTriangle size={20} className="mr-2 text-red-500" />,
                            content: <div className="text-sm text-rasoi-role-text">{t('recipes.deleteConfirm.body', { recipe: r.name })}</div>,
                            okText: t('common.proceed'), cancelText: t('common.cancel'), okButtonProps: { danger: true }, centered: true,
                            onOk: () => onDelete(r),
                          });
                        } : undefined}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {group.items.map((recipe, idx) => (
                      <div key={recipe.id} className="rasoi-card-enter flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-2rem)/3)] [html.rasoi-sidebar-collapsed_&]:xl:w-[calc((100%-3rem)/4)]">
                        <RecipeCard
                          recipe={recipe}
                          position={++pos}
                          onOpen={onOpen}
                          onEdit={onEdit}
                          onRemove={onRemove}
                          onDelete={onDelete}
                          onToggleFavourite={onToggleFavourite}
                          onMoveLeft={canReorder ? () => { const prev = group.items[idx - 1]; if (prev) onReorder(recipe.id, prev.id); } : undefined}
                          onMoveRight={canReorder ? () => { const next = group.items[idx + 1]; if (next) onReorder(recipe.id, next.id); } : undefined}
                          disableMoveLeft={idx === 0}
                          disableMoveRight={idx === group.items.length - 1}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )); })()}
          </div>
          {total > 0 && (
            <div className="flex justify-center pt-2">
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={total}
                showSizeChanger={false}
                align="center"
                onChange={(p) => setPage(p)}
                showTotal={(tCount, range) => (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">
                      <AutoComplete
                        size="small"
                        value={pageSizeInput}
                        options={PAGE_SIZE_OPTIONS}
                        onSelect={(value) => commitPageSize(value)}
                        onChange={(value) => setPageSizeInput(value.replace(/[^\d]/g, ''))}
                        onBlur={() => commitPageSize(pageSizeInput)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitPageSize(pageSizeInput);
                            (e.currentTarget as HTMLElement).blur();
                          }
                        }}
                        style={{ width: 64 }}
                        popupMatchSelectWidth={64}
                        filterOption={(input, option) => (option?.value ?? '').includes(input)}
                      />
                      <span>{t('common.pagination.items')}</span>
                    </span>
                    <span className="text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">
                      {tCount > 0 ? `${range[0]}-${range[1]} ${t('common.pagination.of')} ${tCount}` : `0 ${t('common.pagination.of')} ${tCount}`}
                    </span>
                  </>
                )}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
