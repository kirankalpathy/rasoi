import { useCallback, useEffect, useState } from 'react';
import { Alert, App, Button, Spin, Tooltip } from 'antd';
import { AlertTriangle, ChefHat, Download, Heart, HeartCrack, Link2, Pencil, Play, ShoppingBasket, Star, Trash2, Undo2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { setCookModeActive } from '../utils/cookMode';
import { subscribeDb } from '../services/dbEvents';
import { deleteRecipe, getRecipe, loadRecipes, restoreRecipe, toggleFavourite } from '../services/recipes';
import { exportRecipePdf } from '../services/recipeExport';
import type { Recipe } from '../types/recipe';
import { useToast } from '../components/common/toast/ToastProvider';
import { MEASURE_OPTIONS } from '../config/recipeConfig';
import { formatDurationMinutes } from '../utils/time';
import MarkdownText from '../components/common/MarkdownText';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';
import FavouriteButton from '../components/common/FavouriteButton';
import RecipeImagePlaceholder from '../components/common/RecipeImagePlaceholder';
import RecipeTags from '../components/recipes/RecipeTags';

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { modal } = App.useApp();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const data = await getRecipe(id);
      setRecipe(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('recipes.loadError', { recipe: id ?? '' }));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

  useEffect(() => {
    void loadRecipes().then(setAllRecipes).catch(() => {});
  }, []);

  const handleExportPdf = async () => {
    if (!recipe || exporting) return;
    setExporting(true);
    try {
      const saved = await exportRecipePdf(recipe);
      if (saved) toast.success(`${recipe.name} exported as PDF`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not export recipe as PDF.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <div className="grid place-items-center p-10"><Spin /></div>;
  if (error) return <Alert type="error" showIcon title={error} />;
  if (!recipe) return <Alert type="warning" showIcon title={t('recipes.notFound', { recipe: id ?? '' })} />;

  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <PageHeader
          eyebrow={t('nav.group.library')}
          title={(
            <span className="inline-flex items-center gap-2">
              {foodLabel ? <FoodLabelIndicator state={foodLabel} size={22} /> : null}
              <span>{recipe.name}</span>
            </span>
          )}
          actions={(
            <>
              <Button type="primary" icon={<Play size={16} />} onClick={() => { setCookModeActive(true); navigate(`/recipes/${recipe.id}/cook`); }}>{t('cookMode.title')}</Button>
              <Button icon={<Download size={16} />} loading={exporting} onClick={() => void handleExportPdf()}>{t('recipes.exportPdf')}</Button>
              <Button icon={<Pencil size={16} />} onClick={() => navigate(`/recipes/${recipe.id}/edit`)}>{t('common.edit')}</Button>
              <Button
                danger
                icon={<Trash2 size={16} />}
                onClick={() => {
                  modal.confirm({
                    title: <span className="text-red-500">{t('recipes.deleteConfirm.title', { recipe: recipe.name })}</span>,
                    icon: <AlertTriangle size={20} className="mr-2 text-red-500" />,
                    content: (
                      <div className="text-sm text-rasoi-role-text">
                        {t('recipes.deleteConfirm.body', { recipe: recipe.name })}
                      </div>
                    ),
                    okText: t('common.proceed'),
                    cancelText: t('common.cancel'),
                    okButtonProps: { danger: true },
                    centered: true,
                    onOk: async () => {
                      await deleteRecipe(recipe.id);
                      navigate('/recipes');
                      toast.success(t('recipes.deleted', { recipe: recipe.name }), {
                        action: {
                          label: t('common.undo'),
                          icon: <Undo2 size={14} />,
                          onClick: () => {
                            void (async () => {
                              try {
                                await restoreRecipe(recipe);
                                toast.success(t('recipes.restored', { recipe: recipe.name }));
                              } catch (e) {
                                toast.error(e instanceof Error ? e.message : 'Could not restore recipe.');
                              }
                            })();
                          },
                        },
                      });
                    },
                  });
                }}
              >
                {t('common.delete')}
              </Button>
            </>
          )}
        />
        <RecipeTags recipe={recipe} className="flex flex-wrap gap-1.5" />
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-rasoi-ink/60 dark:text-white/55">
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Servings:</span> {recipe.servings}</span>
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Yield:</span> {recipe.yieldCount}</span>
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Ready In:</span> {formatDurationMinutes(recipe.prepTimeMinutes + recipe.cookTimeMinutes)}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="rasoi-card p-4 sm:p-5">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ShoppingBasket size={16} className="text-rasoi-primary dark:text-rasoi-primary-hover" />Ingredients ({recipe.ingredients.length})</h2>
          {recipe.ingredients.length === 0 ? (
            <p className="mt-3 text-sm text-rasoi-ink/50 dark:text-white/45">No ingredients added yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[280px] text-sm">
                <thead>
                  <tr className="border-b border-rasoi-ink/10 text-left text-xs font-semibold uppercase tracking-[0.03em] text-rasoi-ink/50 dark:border-white/10 dark:text-white/45">
                    <th className="w-8 py-1.5 pr-2">#</th>
                    <th className="py-1.5 pr-2">Ingredient</th>
                    <th className="w-28 whitespace-nowrap py-1.5">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {recipe.ingredients.map((row, idx) => {
                    const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure;
                    const qty = row.quantity === null ? '' : Number.isInteger(row.quantity) ? String(row.quantity) : String(row.quantity);
                    const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
                    return (
                      <tr key={idx} className={`border-b border-rasoi-ink/6 last:border-b-0 dark:border-white/6 ${idx % 2 === 1 ? 'bg-rasoi-ink/[0.02] dark:bg-white/[0.02]' : ''}`}>
                        <td className="py-1.5 pr-2 align-top text-rasoi-ink/45 dark:text-white/45">{idx + 1}</td>
                        <td className="py-1.5 pr-2 align-top font-medium text-rasoi-role-text">
                          <div className="flex items-start gap-1.5 leading-5">
                            {row.isMainIngredient ? (
                              <Tooltip title="Star Ingredient">
                                <Star size={14} className="mt-0.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Star Ingredient" />
                              </Tooltip>
                            ) : null}
                            <span>{row.ingredient || '—'}</span>
                          </div>
                          {row.comments ? <div className="text-xs font-normal leading-4 text-rasoi-ink/50 dark:text-white/45">{row.comments}</div> : null}
                        </td>
                        <td className="whitespace-nowrap py-1.5 align-top text-rasoi-ink/70 dark:text-white/70">{qtyText || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rasoi-card overflow-hidden">
          <div className="relative h-64 w-full bg-rasoi-ink/[0.04] dark:bg-white/[0.04] sm:h-72 lg:h-full lg:min-h-[320px]">
            {recipe.imageDataUrl ? <img draggable={false} src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover" /> : <RecipeImagePlaceholder iconSize={56} name={recipe.name} />}
            <div className="absolute right-3 top-3 z-10">
              <FavouriteButton
                favourite={!!recipe.favourite}
                overlay
                iconSize={18}
                className="!h-9 !w-9"
                onToggle={async () => {
                  const updated = await toggleFavourite(recipe.id);
                  if (updated) {
                    if (updated.favourite) {
                      toast.neutral(<>{updated.name} is now a favourite!</>, { icon: <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> });
                    } else {
                      toast.neutral(<>{updated.name} is removed from your favourites</>, { icon: <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" /> });
                    }
                  }
                  void refresh();
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rasoi-card p-4 sm:p-5">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ChefHat size={16} className="text-amber-600 dark:text-amber-400" />Method</h2>
        {recipe.steps.length === 0 ? (
          <p className="mt-3 text-sm text-rasoi-ink/50 dark:text-white/45">No steps added yet.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {(() => {
              let stepNum = 0;
              let subNum = 0;
              return recipe.steps.map((step, idx) => {
                if (step.level === 0) { stepNum += 1; subNum = 0; }
                else { subNum += 1; }
                const displayNum = step.level === 0 ? String(stepNum) : `${stepNum}.${subNum}`;
                const isSub = step.level === 1;
                return (
                  <div key={idx} className={`flex gap-2 ${isSub ? 'pl-6' : ''}`}>
                    <span className="shrink-0 pt-0.5 text-sm font-bold text-rasoi-primary dark:text-rasoi-accent">
                      {isSub ? <span className="mr-1 text-rasoi-ink/35 dark:text-white/30">↳</span> : null}
                      {displayNum}.
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5 text-sm text-rasoi-role-text">
                      <MarkdownText text={step.instruction} showSyntax={false} />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </div>

      {recipe.servedWith?.length ? (
        <div className="rasoi-card p-4 sm:p-5">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><Link2 size={16} className="text-sky-600 dark:text-sky-400" />Served With</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {recipe.servedWith.map((item, idx) => {
              const linked = item.recipeId ? allRecipes.find((r) => r.id === item.recipeId) : undefined;
              const nameMatch = !item.recipeId ? allRecipes.find((r) => r.id !== recipe.id && r.name.trim().toLowerCase() === item.name.trim().toLowerCase()) : undefined;
              const target = linked ?? nameMatch;
              if (target) {
                return (
                  <Link
                    key={`${item.recipeId ?? item.name}-${idx}`}
                    to={`/recipes/${target.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rasoi-primary/35 bg-rasoi-primary/10 px-3 py-1.5 text-sm font-medium text-rasoi-primary transition-colors hover:bg-rasoi-primary/15 dark:border-rasoi-accent/30 dark:bg-rasoi-accent/10 dark:text-rasoi-accent dark:hover:bg-rasoi-accent/15"
                    title="Open linked recipe"
                  >
                    <Link2 size={13} className="shrink-0" aria-hidden="true" />
                    {target.name}
                  </Link>
                );
              }
              return (
                <span
                  key={`${item.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-rasoi-ink/35 bg-rasoi-ink/[0.03] px-3 py-1.5 text-sm text-rasoi-ink/75 dark:border-white/25 dark:bg-white/[0.03] dark:text-white/70"
                  title="Not in your recipes"
                >
                  {item.name}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

    </div>
  );
}
