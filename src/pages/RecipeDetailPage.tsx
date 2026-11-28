import { useCallback, useEffect, useState } from 'react';
import { Alert, App, Button, Spin, Tag, Tooltip } from 'antd';
import { AlertTriangle, Download, Heart, HeartCrack, Pencil, Trash2, Undo2, UtensilsCrossed } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { subscribeDb } from '../services/dbEvents';
import { deleteRecipe, getRecipe, restoreRecipe, toggleFavourite } from '../services/recipes';
import { exportRecipePdf } from '../services/recipeExport';
import { Course, DietaryCategory, type Recipe } from '../types/recipe';
import { useToast } from '../components/common/toast/ToastProvider';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, MEASURE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../config/recipeConfig';
import { cn } from '../utils/cn';
import { getTagColorProps } from '../utils/color';
import { formatDurationMinutes } from '../utils/time';
import MarkdownText from '../components/common/MarkdownText';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';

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

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const data = await getRecipe(id);
      setRecipe(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load recipe.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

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
  if (!recipe) return <Alert type="warning" showIcon title="Recipe not found." />;

  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  const diet = DIETARY_CATEGORY_OPTIONS.find((d) => d.value === recipe.dietaryCategory);
  const CourseIcon = course?.icon;
  const SkillIcon = skill?.icon;
  const DietIcon = diet?.icon;
  const cuisineMeta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === recipe.cuisine.toLowerCase());
  const CuisineIcon = cuisineMeta?.icon ?? CUSTOM_CUISINE_ICON;
  const cuisineColor = cuisineMeta?.color ?? CUSTOM_CUISINE_COLOR;
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  return (
    <div className="space-y-5">
      <div className="space-y-3">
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
              <Button icon={<Download size={16} />} loading={exporting} onClick={() => void handleExportPdf()}>Export PDF</Button>
              <Button icon={<Pencil size={16} />} onClick={() => navigate(`/recipes/${recipe.id}/edit`)}>{t('common.edit')}</Button>
              <Button
                danger
                icon={<Trash2 size={16} />}
                onClick={() => {
                  modal.confirm({
                    title: <span className="text-red-500">Delete recipe</span>,
                    icon: <AlertTriangle size={20} className="mr-2 text-red-500" />,
                    content: (
                      <div className="text-sm text-rasoi-role-text">
                        <span className="font-semibold">{recipe.name}</span> will be permanently deleted. Do you want to continue?
                      </div>
                    ),
                    okText: 'Proceed',
                    cancelText: 'Cancel',
                    okButtonProps: { danger: true },
                    centered: true,
                    onOk: async () => {
                      await deleteRecipe(recipe.id);
                      navigate('/recipes');
                      toast.success(<>{recipe.name} is deleted</>, {
                        action: {
                          label: 'Undo',
                          icon: <Undo2 size={14} />,
                          onClick: () => {
                            void (async () => {
                              try {
                                await restoreRecipe(recipe);
                                toast.success(<>{recipe.name} is now restored</>);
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
        <div className="flex flex-wrap gap-1.5">
          {diet && diet.value !== DietaryCategory.Other && (
            <Tooltip title="Dietary Category">
              <Tag {...getTagColorProps(diet.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                {DietIcon ? <DietIcon size={12} /> : null}
                <span>{diet.label}</span>
              </Tag>
            </Tooltip>
          )}
          {course && course.value !== Course.Other && (
            <Tooltip title="Course">
              <Tag {...getTagColorProps(course.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                {CourseIcon ? <CourseIcon size={12} /> : null}
                <span>{course.label}</span>
              </Tag>
            </Tooltip>
          )}
          {recipe.cuisine && (
            <Tooltip title="Cuisine">
              <Tag className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]" style={{ borderColor: 'transparent' }}>
                <CuisineIcon size={12} style={{ color: cuisineColor }} />
                <span>{recipe.cuisine}</span>
              </Tag>
            </Tooltip>
          )}
          {skill && (
            <Tooltip title="Skill Level">
              <Tag {...getTagColorProps(skill.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                {SkillIcon ? <SkillIcon size={12} /> : null}
                <span>{skill.label}</span>
              </Tag>
            </Tooltip>
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] text-rasoi-ink/60 dark:text-white/55">
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Servings:</span> {recipe.servings}</span>
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Yield:</span> {recipe.yieldCount}</span>
          <span><span className="font-medium text-rasoi-ink/75 dark:text-white/70">Ready In:</span> {formatDurationMinutes(recipe.prepTimeMinutes + recipe.cookTimeMinutes)}</span>
        </div>
      </div>

      <div className="rasoi-card overflow-hidden">
        <div className="relative h-64 w-full bg-rasoi-ink/[0.04] dark:bg-white/[0.04] sm:h-80">
          {recipe.imageDataUrl ? (
            <img src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20">
              <UtensilsCrossed size={56} />
            </div>
          )}
          <div className="absolute right-3 top-3 z-10">
            <Tooltip title={recipe.favourite ? t('recipes.unfavourite') : t('recipes.favourite')}>
              <Button
                type="text"
                aria-label={recipe.favourite ? t('recipes.unfavourite') : t('recipes.favourite')}
                className={cn(
                  '!h-9 !w-9 !min-w-0 !rounded-full !border-0 !p-0 !shadow-none backdrop-blur-sm',
                  recipe.favourite
                    ? '!bg-white/90 !text-red-500 hover:!bg-white dark:!bg-black/45 dark:hover:!bg-black/55'
                    : '!bg-white/80 !text-rasoi-ink/55 hover:!bg-white hover:!text-red-500 dark:!bg-black/35 dark:!text-white/70 dark:hover:!bg-black/50 dark:hover:!text-red-400',
                )}
                icon={(
                  <Heart
                    size={18}
                    className={cn(recipe.favourite ? 'fill-red-500 stroke-red-500' : 'fill-transparent')}
                  />
                )}
                onClick={async () => {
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
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="rasoi-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-rasoi-role-text">Ingredients ({recipe.ingredients.length})</h2>
        {recipe.ingredients.length === 0 ? (
          <p className="mt-3 text-sm text-rasoi-ink/50 dark:text-white/45">No ingredients added yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-[0.8125rem]">
              <thead>
                <tr className="border-b border-rasoi-ink/10 text-left text-xs font-semibold uppercase tracking-[0.03em] text-rasoi-ink/50 dark:border-white/10 dark:text-white/45">
                  <th className="w-12 py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Ingredient</th>
                  <th className="w-24 py-2.5 pr-3">Qty</th>
                  <th className="w-28 py-2.5 pr-3">Measure</th>
                  <th className="py-2.5 pr-3">Comments</th>
                  <th className="w-20 py-2.5">Main</th>
                </tr>
              </thead>
              <tbody>
                {recipe.ingredients.map((row, idx) => {
                  const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure;
                  const qty = row.quantity === null ? '' : Number.isInteger(row.quantity) ? String(row.quantity) : String(row.quantity);
                  return (
                    <tr key={idx} className="border-b border-rasoi-ink/6 last:border-b-0 dark:border-white/6">
                      <td className="py-2.5 pr-3 text-rasoi-ink/45 dark:text-white/45">{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-medium text-rasoi-role-text">{row.ingredient || '—'}</td>
                      <td className="py-2.5 pr-3 text-rasoi-ink/70 dark:text-white/70">{qty || '—'}</td>
                      <td className="py-2.5 pr-3 text-rasoi-ink/70 dark:text-white/70">{measureLabel || '—'}</td>
                      <td className="py-2.5 pr-3 text-rasoi-ink/60 dark:text-white/55">{row.comments || '—'}</td>
                      <td className="py-2.5 text-rasoi-ink/70 dark:text-white/70">{row.isMainIngredient ? 'Yes' : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rasoi-card p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-rasoi-role-text">Method</h2>
        {recipe.steps.length === 0 ? (
          <p className="mt-3 text-sm text-rasoi-ink/50 dark:text-white/45">No steps added yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {(() => {
              let stepNum = 0;
              let subNum = 0;
              return recipe.steps.map((step, idx) => {
                if (step.level === 0) { stepNum += 1; subNum = 0; }
                else { subNum += 1; }
                const displayNum = step.level === 0 ? String(stepNum) : `${stepNum}.${subNum}`;
                const isSub = step.level === 1;
                return (
                  <div key={idx} className={`flex gap-3 ${isSub ? 'pl-8' : ''}`}>
                    <div className={`${isSub ? 'h-6 w-6 text-[0.6875rem]' : 'h-7 w-7 text-xs'} flex shrink-0 items-center justify-center rounded-full bg-rasoi-primary/10 font-semibold text-rasoi-primary dark:bg-rasoi-accent/15 dark:text-rasoi-accent`}>
                      {displayNum}
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5 text-[0.8125rem] text-rasoi-role-text">
                      <MarkdownText text={step.instruction} showSyntax={false} />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}
      </div>

    </div>
  );
}
