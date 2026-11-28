import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, AutoComplete, Button, Empty, Input, Pagination, Select } from 'antd';
import { ArrowDownAZ, ArrowUpAZ, Globe, GraduationCap, Sprout, RotateCcw, Search, UtensilsCrossed } from 'lucide-react';
import FilterMultiSelect from '../common/FilterMultiSelect';
import RecipeCard from './RecipeCard';
import { COURSE_OPTIONS, DIETARY_CATEGORY_OPTIONS, SKILL_LEVEL_OPTIONS } from '../../config/recipeConfig';
import { useI18n } from '../../i18n';
import type { Recipe } from '../../types/recipe';

const PAGE_SIZE_OPTIONS = [12, 24, 36, 48, 60, 96].map((n) => ({ value: String(n), label: String(n) }));

type RecipesViewState = {
  search: string;
  dietFilter: string[];
  cuisineFilter: string[];
  courseFilter: string[];
  skillFilter: string[];
  sortBy: 'name-asc' | 'name-desc';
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
  onEdit: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => void;
  onToggleFavourite: (recipe: Recipe) => void;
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
  onToggleFavourite,
}: RecipeCollectionProps) {
  const { t } = useI18n();
  const [initialView] = useState(() => loadViewState(storageKey));
  const didMountRef = useRef(false);
  const [search, setSearch] = useState(initialView.search ?? '');
  const [dietFilter, setDietFilter] = useState<string[]>(Array.isArray((initialView as any).dietFilter) ? (initialView as any).dietFilter : []);
  const [cuisineFilter, setCuisineFilter] = useState<string[]>(Array.isArray(initialView.cuisineFilter) ? initialView.cuisineFilter : []);
  const [courseFilter, setCourseFilter] = useState<string[]>(Array.isArray(initialView.courseFilter) ? initialView.courseFilter : []);
  const [skillFilter, setSkillFilter] = useState<string[]>(Array.isArray(initialView.skillFilter) ? initialView.skillFilter : []);
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc'>(initialView.sortBy === 'name-desc' ? 'name-desc' : 'name-asc');
  const [groupBy, setGroupBy] = useState<'none' | 'dietaryCategory' | 'course' | 'skillLevel' | 'cuisine'>(
    initialView.groupBy === 'dietaryCategory' || initialView.groupBy === 'course' || initialView.groupBy === 'skillLevel' || initialView.groupBy === 'cuisine' ? initialView.groupBy : 'none'
  );
  const [page, setPage] = useState(typeof initialView.page === 'number' && initialView.page > 0 ? initialView.page : 1);
  const [pageSize, setPageSize] = useState(typeof initialView.pageSize === 'number' && initialView.pageSize > 0 ? initialView.pageSize : 12);
  const [pageSizeInput, setPageSizeInput] = useState(String(typeof initialView.pageSize === 'number' && initialView.pageSize > 0 ? initialView.pageSize : 12));

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setPage(1);
  }, [search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy, groupBy]);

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
      if (q && !r.name.toLowerCase().includes(q) && !r.cuisine.toLowerCase().includes(q)) return false;
      if (dietFilter.length > 0 && !dietFilter.includes(r.dietaryCategory)) return false;
      if (cuisineFilter.length > 0 && !cuisineFilter.includes(r.cuisine)) return false;
      if (courseFilter.length > 0 && !courseFilter.includes(r.course)) return false;
      if (skillFilter.length > 0 && !skillFilter.includes(r.skillLevel)) return false;
      return true;
    });
    result.sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      return sortBy === 'name-desc' ? -cmp : cmp;
    });
    return result;
  }, [recipes, search, dietFilter, cuisineFilter, courseFilter, skillFilter, sortBy]);

  const total = filtered.length;
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ key: 'all', label: '', items: paged }];
    const map = new Map<string, Recipe[]>();
    for (const r of paged) {
      const key = groupBy === 'dietaryCategory' ? r.dietaryCategory : groupBy === 'course' ? r.course : groupBy === 'skillLevel' ? r.skillLevel : r.cuisine || 'Unknown';
      const arr = map.get(key) ?? [];
      arr.push(r);
      map.set(key, arr);
    }
    const labelFor = (key: string) => {
      if (groupBy === 'dietaryCategory') return DIETARY_CATEGORY_OPTIONS.find((o) => o.value === key)?.label ?? key;
      if (groupBy === 'course') return COURSE_OPTIONS.find((o) => o.value === key)?.label ?? key;
      if (groupBy === 'skillLevel') return SKILL_LEVEL_OPTIONS.find((o) => o.value === key)?.label ?? key;
      return key || 'Unknown';
    };
    return Array.from(map.entries()).map(([key, items]) => ({ key, label: labelFor(key), items }));
  }, [paged, groupBy]);

  const hasNonDefaultState =
    search.trim().length > 0 ||
    dietFilter.length > 0 ||
    cuisineFilter.length > 0 ||
    courseFilter.length > 0 ||
    skillFilter.length > 0 ||
    sortBy !== 'name-asc' ||
    groupBy !== 'none';
  const noData = recipes.length === 0;

  const cuisineOptions = useMemo(() => {
    const present = new Set(recipes.map((r) => r.cuisine).filter(Boolean));
    return Array.from(present).sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c }));
  }, [recipes]);

  const courseOptions = useMemo(() => {
    const present = new Set(recipes.map((r) => r.course));
    return COURSE_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes]);

  const skillOptions = useMemo(() => {
    const present = new Set(recipes.map((r) => r.skillLevel));
    return SKILL_LEVEL_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes]);

  const dietOptions = useMemo(() => {
    const present = new Set(recipes.map((r) => r.dietaryCategory));
    return DIETARY_CATEGORY_OPTIONS.filter((o) => present.has(o.value)).map((o) => ({ value: o.value, label: o.label }));
  }, [recipes]);

  const resetAll = () => {
    setSearch('');
    setDietFilter([]);
    setCuisineFilter([]);
    setCourseFilter([]);
    setSkillFilter([]);
    setSortBy('name-asc');
    setGroupBy('none');
  };

  return (
    <div className="space-y-5">
      {error && <Alert type="error" showIcon title={error} />}

      <div className="rasoi-card p-4">
        <div className="flex flex-col gap-4">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-rasoi-role-text">Filter</h2>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="w-full lg:max-w-xs">
                <Input
                  allowClear
                  disabled={noData}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  prefix={<Search size={14} className="text-rasoi-ink/40 dark:text-white/35" />}
                />
              </div>
              <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <FilterMultiSelect
                  disabled={noData}
                  placeholder="Dietary Category"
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

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-rasoi-role-text">Sort &amp; Group</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-md">
              <Select
                disabled={noData}
                value={sortBy}
                onChange={(v) => setSortBy(v)}
                placeholder="Sort"
                aria-label="Sort recipes"
                options={[
                  {
                    value: 'name-asc',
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
                    value: 'name-desc',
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
                  { value: 'dietaryCategory', label: <span className="inline-flex items-center gap-2"><Sprout size={14} className="text-green-600" />Dietary Category</span> },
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

      {!loading && !error && filtered.length === 0 ? (
        <div className="rasoi-card p-10">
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
            {grouped.map((group) => (
              <section key={group.key} className="space-y-3">
                {groupBy !== 'none' && (
                  <h2 className="text-sm font-semibold tracking-[-0.01em] text-rasoi-ink/70 dark:text-white/70">
                    {group.label}
                    <span className="ml-2 text-xs font-normal text-rasoi-ink/45 dark:text-white/40">({group.items.length})</span>
                  </h2>
                )}
                <div className="flex flex-wrap justify-center gap-4">
                  {group.items.map((recipe) => (
                    <div key={recipe.id} className="flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
                      <RecipeCard
                        recipe={recipe}
                        onOpen={onOpen}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onToggleFavourite={onToggleFavourite}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {total > 0 && (
            <div className="flex justify-center pt-2">
              <Pagination
                current={page}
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
