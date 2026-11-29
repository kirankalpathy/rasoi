import { useEffect, useMemo, useRef, useState } from 'react';
import { AutoComplete, Input } from 'antd';
import { LibraryBig, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { subscribeDb } from '../../services/dbEvents';
import { loadRecipes } from '../../services/recipes';
import { loadCollections } from '../../services/collections';
import type { Recipe } from '../../types/recipe';
import type { Collection } from '../../types/collection';
import { cn } from '../../utils/cn';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import { matchScore } from '../../utils/search';
import RecipeImagePlaceholder from '../../components/common/RecipeImagePlaceholder';
import RecipeTags from '../recipes/RecipeTags';

interface SearchOption {
  value: string;
  path: string;
  label: string;
  cuisine?: string;
  course?: string;
  dietaryCategory?: string;
  skillLevel?: string;
  imageDataUrl?: string | null;
  searchText: string;
}

interface UniversalSearchProps {
  className?: string;
}

export default function UniversalSearch({ className }: UniversalSearchProps) {
  const { t } = useI18n();
  const { settings: cookSettings } = useCookModeSettings();
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const refresh = async () => {
      try {
        const [r, c] = await Promise.all([loadRecipes(), loadCollections()]);
        setRecipes(r);
        setCollections(c);
      } catch { /* ignore */ }
    };
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, []);

  const allRecipeOptions = useMemo<SearchOption[]>(() => {
    return recipes.map((r) => ({
      value: `recipe:${r.id}`,
      path: `/recipes/${r.id}`,
      label: r.name,
      cuisine: r.cuisine || undefined,
      course: r.course || undefined,
      dietaryCategory: r.dietaryCategory || undefined,
      skillLevel: r.skillLevel || undefined,
      imageDataUrl: r.imageDataUrl ?? null,
      searchText: [r.name, r.cuisine, r.course, r.dietaryCategory, r.skillLevel, ...(r.ingredients ?? []).map((i) => i.ingredient)].filter(Boolean).join(' '),
    }));
  }, [recipes]);

  const allCollectionOptions = useMemo(() => {
    return collections.map((c) => {
      const preview = c.recipeIds.map((id) => recipes.find((r) => r.id === id)).find((r): r is Recipe => !!r);
      return {
        value: `collection:${c.id}`,
        path: `/collections/${c.id}`,
        label: c.name,
        description: c.description,
        recipeCount: c.recipeIds.length,
        imageDataUrl: preview?.imageDataUrl ?? null,
        searchText: [c.name, c.description].filter(Boolean).join(' '),
      };
    });
  }, [collections, recipes]);

  const filteredRecipes = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return allRecipeOptions
      .filter((o) => !cookSettings.vegOnly || dietaryCategoryToFoodLabel(o.dietaryCategory ?? '') === 'veg')
      .map((o) => ({ option: o, score: matchScore(q, o.searchText) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.option);
  }, [allRecipeOptions, query, cookSettings.vegOnly]);

  const filteredCollections = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return allCollectionOptions
      .map((o) => ({ option: o, score: matchScore(q, o.searchText) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.option);
  }, [allCollectionOptions, query]);

  const options = useMemo(() => {
    const q = query.trim();
    if (q.length < 3) return [];
    const groups: any[] = [];
    if (filteredRecipes.length > 0) {
      groups.push({
        label: t('universalSearch.type.recipe'),
        options: filteredRecipes.map((o) => {
          const foodLabel = o.dietaryCategory ? dietaryCategoryToFoodLabel(o.dietaryCategory) : null;
          return {
            value: o.value,
            label: (
              <div className="flex min-w-0 items-start gap-2 py-1.5">
                <div className="mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-rasoi-ink/10 bg-rasoi-ink/5 dark:border-white/10 dark:bg-white/5">
                  {o.imageDataUrl ? <img draggable={false} src={o.imageDataUrl} alt="" className="h-full w-full object-cover" /> : <RecipeImagePlaceholder iconSize={14} name={o.label} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-start gap-2">
                    {foodLabel ? <span className="mt-0.5 shrink-0"><FoodLabelIndicator state={foodLabel} size={14} /></span> : null}
                    <div className="min-w-0 whitespace-normal break-words text-sm font-medium leading-5 text-rasoi-role-text">{o.label}</div>
                  </div>
                  <RecipeTags
                    recipe={{ dietaryCategory: o.dietaryCategory, course: o.course, cuisine: o.cuisine ?? '', skillLevel: o.skillLevel } as Recipe}
                    size="sm"
                    className="mt-1 flex flex-wrap items-center gap-1"
                  />
                </div>
              </div>
            ),
          };
        }),
      });
    }
    if (filteredCollections.length > 0) {
      groups.push({
        label: t('nav.collections'),
        options: filteredCollections.map((o) => ({
          value: o.value,
          label: (
            <div className="flex min-w-0 items-center gap-2 py-1.5">
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-rasoi-ink/10 bg-rasoi-ink/5 dark:border-white/10 dark:bg-white/5">
                {o.imageDataUrl ? <img draggable={false} src={o.imageDataUrl} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-rasoi-ink/30 dark:text-white/30"><LibraryBig size={14} /></div>}
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="truncate text-sm font-medium leading-5 text-rasoi-role-text">{o.label}</div>
                <div className="truncate text-xs text-rasoi-ink/55 dark:text-white/50">{o.description || t('collections.recipeCount', { count: o.recipeCount })}</div>
              </div>
            </div>
          ),
        })),
      });
    }
    return groups;
  }, [filteredRecipes, filteredCollections, query, t]);

  const allSelectableValues = useMemo(() => new Set([...allRecipeOptions.map((o) => o.value), ...allCollectionOptions.map((o) => o.value)]), [allRecipeOptions, allCollectionOptions]);

  const handleSelect = (value: string) => {
    const selected = allRecipeOptions.find((o) => o.value === value) ?? allCollectionOptions.find((o) => o.value === value);
    if (!selected) return;
    setQuery('');
    navigate(selected.path);
  };

  const handleChange = (value: string) => {
    if (allSelectableValues.has(value)) return;
    setQuery(value);
  };

  return (
    <div ref={containerRef} data-no-drag data-tauri-drag-region="false" className={cn('relative w-full min-w-0', !className?.includes('max-w-') && 'max-w-[52rem]', className)}>
      <AutoComplete
        value={query}
        options={options}
        onSearch={setQuery}
        onSelect={handleSelect}
        onChange={handleChange}
        style={{ width: '100%' }}
        popupMatchSelectWidth
        getPopupContainer={() => document.body}
        classNames={{ popup: { root: 'rasoi-universal-search-popup border border-rasoi-ink/10 dark:border-white/10 rounded-lg shadow-rasoi' } }}
        notFoundContent={query.trim().length >= 3 && filteredRecipes.length === 0 && filteredCollections.length === 0 ? <span className="text-xs text-rasoi-ink/45 dark:text-white/40">{t('universalSearch.empty')}</span> : null}
      >
        <Input
          allowClear
          prefix={<Search size={12} className="text-rasoi-ink/35 dark:text-white/35" />}
          placeholder={t('universalSearch.placeholder')}
          aria-label={t('universalSearch.placeholder')}
          className="!h-7 !rounded-lg !bg-rasoi-ink/[0.03] dark:!bg-white/[0.04] !text-center !text-[0.75rem] !transition-none placeholder:!text-center placeholder:!text-rasoi-ink/35 dark:placeholder:!text-white/35"
        />
      </AutoComplete>
    </div>
  );
}
