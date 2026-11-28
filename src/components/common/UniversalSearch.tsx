import { useEffect, useMemo, useRef, useState } from 'react';
import { AutoComplete, Input } from 'antd';
import { Search, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { subscribeDb } from '../../services/dbEvents';
import { loadRecipes } from '../../services/recipes';
import type { Recipe } from '../../types/recipe';
import { cn } from '../../utils/cn';
import { matchScore } from '../../utils/search';

interface SearchOption {
  value: string;
  path: string;
  label: string;
  subtitle?: string;
  searchText: string;
}

interface UniversalSearchProps {
  className?: string;
}

export default function UniversalSearch({ className }: UniversalSearchProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const refresh = async () => {
      try { setRecipes(await loadRecipes()); } catch { /* ignore */ }
    };
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, []);

  const allOptions = useMemo<SearchOption[]>(() => {
    return recipes.map((r) => {
      const parts = [r.cuisine, r.course, r.dietaryCategory, r.skillLevel].filter(Boolean);
      return {
        value: `recipe:${r.id}`,
        path: `/recipes/${r.id}`,
        label: r.name,
        subtitle: parts.join(' · '),
        searchText: [r.name, r.cuisine, r.course, r.dietaryCategory, r.skillLevel, ...(r.ingredients ?? []).map((i) => i.ingredient)].filter(Boolean).join(' '),
      };
    });
  }, [recipes]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return allOptions
      .map((o) => ({ option: o, score: matchScore(q, o.searchText) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.option);
  }, [allOptions, query]);

  const options = useMemo(() => {
    if (!query.trim() || filtered.length === 0) return [];
    return [{
      label: t('universalSearch.type.recipe'),
      options: filtered.map((o) => ({
        value: o.value,
        label: (
          <div className="flex min-w-0 items-center gap-2 py-0.5">
            <span className="shrink-0 text-rasoi-ink/45 dark:text-white/45">
              <UtensilsCrossed size={14} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[0.8125rem] text-rasoi-role-text">{o.label}</div>
              {o.subtitle ? <div className="truncate text-[0.6875rem] text-rasoi-ink/45 dark:text-white/40">{o.subtitle}</div> : null}
            </div>
          </div>
        ),
      })),
    }];
  }, [filtered, query, t]);

  const handleSelect = (value: string) => {
    const selected = allOptions.find((o) => o.value === value);
    if (!selected) return;
    setQuery('');
    navigate(selected.path);
  };

  const handleChange = (value: string) => {
    if (allOptions.some((o) => o.value === value)) return;
    setQuery(value);
  };

  return (
    <div ref={containerRef} data-no-drag data-tauri-drag-region="false" className={cn('relative w-full min-w-0', !className?.includes('max-w-') && 'max-w-[24rem]', className)}>
      <AutoComplete
        value={query}
        options={options}
        onSearch={setQuery}
        onSelect={handleSelect}
        onChange={handleChange}
        style={{ width: '100%' }}
        popupMatchSelectWidth
        getPopupContainer={() => containerRef.current ?? document.body}
        classNames={{ popup: { root: 'border border-rasoi-ink/10 dark:border-white/10 rounded-lg shadow-rasoi' } }}
        notFoundContent={query.trim() && filtered.length === 0 ? <span className="text-xs text-rasoi-ink/45 dark:text-white/40">{t('universalSearch.empty')}</span> : null}
      >
        <Input
          size="small"
          allowClear
          prefix={<Search size={12} className="text-rasoi-ink/35 dark:text-white/35" />}
          placeholder={t('universalSearch.placeholder')}
          aria-label={t('universalSearch.placeholder')}
          className="!h-7 !rounded-lg !bg-rasoi-ink/[0.03] dark:!bg-white/[0.04] !text-center !text-[0.6875rem] !transition-none placeholder:!text-center placeholder:!text-rasoi-ink/35 dark:placeholder:!text-white/35"
        />
      </AutoComplete>
    </div>
  );
}
