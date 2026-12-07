import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Spin, Tooltip } from 'antd';
import { AlertTriangle, Archive, ChefHat, Clock, Download, Heart, HeartCrack, Link2, Minus, Play, Plus, ShoppingBasket, Star, Undo2, Users } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { setCookModeActive } from '../utils/cookMode';
import { subscribeDb } from '../services/dbEvents';
import { deleteRecipe, getRecipe, loadRecipes, restoreRecipe, toggleFavourite } from '../services/recipes';
import { downloadRecipePdfReact } from '../services/recipePdf';
import { exportRecipeAsYaml } from '../services/backup';
import type { Recipe } from '../types/recipe';
import { useToast } from '../components/common/toast/ToastProvider';
import { MEASURE_OPTIONS } from '../config/recipeConfig';
import { formatDurationMinutes } from '../utils/time';
import { scaleQuantity } from '../utils/quantity';
import MarkdownText from '../components/common/MarkdownText';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';
import ImagePreview from '../components/common/ImagePreview';
import RecipeTags from '../components/recipes/RecipeTags';
import EditButton from '../components/common/EditButton';
import DeleteButton from '../components/common/DeleteButton';
import IconButton from '../components/common/IconButton';
import StatCard from '../components/common/StatCard';

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const isPrintView = location.pathname.endsWith('/print');
  const { toast } = useToast();
  const { modal } = App.useApp();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [displayServings, setDisplayServings] = useState<number>(1);

  const handlePrintPdf = async () => {
    if (!recipe) return;
    try {
      setPrinting(true);
      const saved = await downloadRecipePdfReact(recipe);
      if (saved) toast.success('PDF exported.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to export PDF.');
    } finally {
      setPrinting(false);
    }
  };

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const data = await getRecipe(id);
      setRecipe(data);
      if (data) setDisplayServings((prev) => prev > 0 ? prev : Math.max(1, data.servings || 1));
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

  useEffect(() => {
    if (recipe) setDisplayServings(Math.max(1, recipe.servings || 1));
  }, [recipe?.id, recipe?.servings]);


  const baseServings = Math.max(1, recipe?.servings || 1);
  const servingsFactor = displayServings / baseServings;
  const servingsChanged = displayServings !== baseServings;
  const timeNote = 'Time estimates may vary with batch (serving) size.';

  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    return recipe.ingredients.map((row) => {
      const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure;
      const qty = scaleQuantity(row.quantity, servingsFactor);
      const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
      return { ...row, qtyText };
    });
  }, [recipe, servingsFactor]);

  // Print route kept as clean view; PDF export uses html2pdf library via Print PDF button.

  if (loading) return <div className="grid place-items-center p-10"><Spin /></div>;
  if (error) return <Alert type="error" showIcon title={error} />;
  if (!recipe) return <Alert type="warning" showIcon title={t('recipes.notFound', { recipe: id ?? '' })} />;

  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  return (
    <div className={`space-y-4 ${isPrintView ? 'mx-auto max-w-[1100px] p-6 sm:p-8 print:p-0' : ''}`} data-print-recipe>
      {isPrintView ? (
        <div className="mb-2 flex items-center justify-between gap-3 print:hidden">
          <Button onClick={() => navigate(`/recipes/${id}`)}>{t('common.back')}</Button>
          <IconButton type="primary" icon={<Download size={16} />} tooltip="Download" ariaLabel="Download" disabled={printing} onClick={() => void handlePrintPdf()} />
        </div>
      ) : null}
      {!isPrintView ? (
      <PageHeader
        eyebrow={t('nav.group.library')}
        actions={(
          <>
            <Button type="primary" icon={<Play size={16} />} onClick={() => { setCookModeActive(true); navigate(`/recipes/${recipe.id}/cook`); }}>{t('cookMode.title')}</Button>
            <IconButton icon={<Download size={16} />} tooltip="Download" ariaLabel="Download" disabled={printing} onClick={() => void handlePrintPdf()} />
            <IconButton icon={<Archive size={16} />} tooltip="Backup (YAML)" ariaLabel="Backup recipe" onClick={() => { void exportRecipeAsYaml(recipe).then((saved: boolean) => { if (saved) toast.success('Recipe backup exported.'); }).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Failed to export backup.')); }} />
            <EditButton type="default" size="middle" iconSize={16} onClick={() => navigate(`/recipes/${recipe.id}/edit`)} />
            <DeleteButton
              type="default"
              size="middle"
              iconSize={16}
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
            />
          </>
        )}
      />
      ) : null}

      <div className="rasoi-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight text-rasoi-role-text sm:text-3xl">
              <span className="inline-flex items-center gap-2">
                {foodLabel ? <FoodLabelIndicator state={foodLabel} size={22} /> : null}
                <span className="break-words">{recipe.name}</span>
              </span>
            </h1>
            <RecipeTags recipe={recipe} className="mt-2 flex flex-wrap gap-1.5" />
          </div>
          <div className="flex justify-center sm:justify-end" data-print-image>
            <ImagePreview
              src={recipe.imageDataUrl}
              name={recipe.name}
              alt={recipe.name}
              className="h-20 w-20 sm:h-24 sm:w-24"
              imageContainerClassName="rounded-2xl"
              placeholderIconSize={32}
              favourite={!!recipe.favourite}
              onToggleFavourite={async () => {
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

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            tint="sky"
            icon={<Users size={16} />}
            label="Servings"
            value={(
              <div className="flex items-center gap-2">
                <IconButton type="text" size="small" tooltip="Decrease servings" ariaLabel="Decrease servings" icon={<Minus size={14} />} disabled={displayServings <= 1} onClick={() => setDisplayServings((s) => Math.max(1, s - 1))} className="!h-7 !w-7 !min-w-0 !rounded-full !border !border-rasoi-ink/[0.14] !bg-white/70 !p-0 !text-rasoi-ink/80 hover:!bg-white dark:!border-white/[0.14] dark:!bg-white/[0.04] dark:!text-white/85 dark:hover:!bg-white/10" />
                <span className="min-w-8 text-center">{displayServings}</span>
                <IconButton type="text" size="small" tooltip="Increase servings" ariaLabel="Increase servings" icon={<Plus size={14} />} onClick={() => setDisplayServings((s) => s + 1)} className="!h-7 !w-7 !min-w-0 !rounded-full !border !border-rasoi-ink/[0.14] !bg-white/70 !p-0 !text-rasoi-ink/80 hover:!bg-white dark:!border-white/[0.14] dark:!bg-white/[0.04] dark:!text-white/85 dark:hover:!bg-white/10" />
              </div>
            )}
            valueClassName="text-2xl sm:text-3xl"
          />
          <StatCard tint="sky" icon={<ShoppingBasket size={16} />} label="Ingredients" value={String(recipe.ingredients.length)} valueClassName="text-2xl sm:text-3xl" />
          <StatCard tint="emerald" icon={<Clock size={16} />} label={<>{'Prep Time'}{servingsChanged ? <Tooltip title={timeNote}><span className="ml-0.5 text-amber-500">*</span></Tooltip> : null}</>} value={formatDurationMinutes(recipe.prepTimeMinutes)} valueClassName="text-2xl sm:text-3xl" />
          <StatCard tint="orange" icon={<Clock size={16} />} label={<>{'Cooking Time'}{servingsChanged ? <Tooltip title={timeNote}><span className="ml-0.5 text-amber-500">*</span></Tooltip> : null}</>} value={formatDurationMinutes(recipe.cookTimeMinutes)} valueClassName="text-2xl sm:text-3xl" />
          <StatCard tint="violet" icon={<Clock size={16} />} label={<>{'Ready In'}{servingsChanged ? <Tooltip title={timeNote}><span className="ml-0.5 text-amber-500">*</span></Tooltip> : null}</>} value={formatDurationMinutes(recipe.prepTimeMinutes + recipe.cookTimeMinutes)} valueClassName="text-2xl sm:text-3xl" />
        </div>
      </div>

      <div className="rasoi-card p-4 sm:p-5">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-rasoi-role-text"><ShoppingBasket size={16} className="text-rasoi-primary dark:text-rasoi-primary-hover" />Ingredients</h2>
        {scaledIngredients.length === 0 ? (
          <p className="mt-3 text-sm text-rasoi-ink/50 dark:text-white/45">No ingredients added yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-rasoi-ink/15 text-left text-xs font-semibold uppercase tracking-[0.03em] text-rasoi-ink/50 dark:border-white/15 dark:text-white/45">
                  <th className="w-10 px-2 py-2.5">#</th>
                  <th className="px-2 py-2.5">Ingredient</th>
                  <th className="w-[45%] whitespace-nowrap px-2 py-2.5">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {scaledIngredients.map((row, idx) => (
                  <tr key={idx} className={`border-b border-rasoi-ink/10 transition-colors hover:bg-rasoi-ink/[0.04] last:border-b-0 dark:border-white/10 dark:hover:bg-white/[0.05] ${idx % 2 === 1 ? 'bg-rasoi-ink/[0.02] dark:bg-white/[0.02]' : ''}`}>
                    <td className="px-2 py-3 align-middle text-rasoi-ink/45 dark:text-white/45">{idx + 1}</td>
                    <td className="px-2 py-3 align-middle font-medium text-rasoi-role-text">
                      <div className="flex items-start gap-2 leading-6">
                        {row.isMainIngredient ? (
                          <Tooltip title="Star Ingredient">
                            <Star size={15} className="mt-1 shrink-0 fill-amber-400 text-amber-500" aria-label="Star Ingredient" />
                          </Tooltip>
                        ) : null}
                        <span className="min-w-0 text-[15px] leading-6">{row.ingredient || '—'}</span>
                        {row.isOptional ? <span className="inline-flex shrink-0 items-center self-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0 text-[9px] font-medium uppercase leading-4 tracking-wide text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">Optional</span> : null}
                      </div>
                      {row.comments ? <div className="mt-0.5 text-xs font-normal leading-4 text-rasoi-ink/50 dark:text-white/45">{row.comments}</div> : null}
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 align-middle text-[15px] text-rasoi-ink/80 dark:text-white/75">{row.qtyText || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
