import { App, Button, Tag, Tooltip } from 'antd';
import { AlertTriangle, Heart, Pencil, Trash2, UtensilsCrossed } from 'lucide-react';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, SKILL_LEVEL_OPTIONS } from '../../config/recipeConfig';
import { Course, DietaryCategory } from '../../types/recipe';
import { useI18n } from '../../i18n';
import { cn } from '../../utils/cn';
import { getTagColorProps } from '../../utils/color';
import type { Recipe } from '../../types/recipe';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';

interface RecipeCardProps {
  recipe: Recipe;
  onOpen: (recipe: Recipe) => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => void;
  onToggleFavourite: (recipe: Recipe) => void;
}

export default function RecipeCard({ recipe, onOpen, onEdit, onDelete, onToggleFavourite }: RecipeCardProps) {
  const { t } = useI18n();
  const { modal } = App.useApp();
  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  const diet = DIETARY_CATEGORY_OPTIONS.find((d) => d.value === recipe.dietaryCategory);
  const CourseIcon = course?.icon;
  const SkillIcon = skill?.icon;
  const DietIcon = diet?.icon;
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  return (
    <article
      className="rasoi-card group flex h-full w-full cursor-pointer flex-col overflow-hidden transition-shadow hover:shadow-rasoi-lg"
      role="button"
      tabIndex={0}
      aria-label={t('recipes.open')}
      onClick={() => onOpen(recipe)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(recipe);
        }
      }}
    >
      <div className="relative h-44 w-full overflow-hidden bg-rasoi-ink/[0.04] dark:bg-white/[0.04]">
        {recipe.imageDataUrl ? (
          <img src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20">
            <UtensilsCrossed size={40} />
          </div>
        )}
        <div className="absolute right-2 top-2 z-10" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Tooltip title={recipe.favourite ? t('recipes.unfavourite') : t('recipes.favourite')}>
            <Button
              type="text"
              size="small"
              aria-label={recipe.favourite ? t('recipes.unfavourite') : t('recipes.favourite')}
              className={cn(
                '!h-8 !w-8 !min-w-0 !rounded-full !border-0 !p-0 !shadow-none backdrop-blur-sm',
                recipe.favourite
                  ? '!bg-white/90 !text-red-500 hover:!bg-white dark:!bg-black/45 dark:hover:!bg-black/55'
                  : '!bg-white/80 !text-rasoi-ink/55 hover:!bg-white hover:!text-red-500 dark:!bg-black/35 dark:!text-white/70 dark:hover:!bg-black/50 dark:hover:!text-red-400',
              )}
              icon={(
                <Heart
                  size={16}
                  className={cn(recipe.favourite ? 'fill-red-500 stroke-red-500' : 'fill-transparent')}
                />
              )}
              onClick={() => onToggleFavourite(recipe)}
            />
          </Tooltip>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          {foodLabel ? <FoodLabelIndicator state={foodLabel} size={16} className="mt-0.5" /> : null}
          <h3 className="line-clamp-2 text-base font-semibold tracking-[-0.02em] text-rasoi-role-text">
            {recipe.name}
          </h3>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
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
          {recipe.cuisine ? (() => {
            const meta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === recipe.cuisine.toLowerCase());
            const CIcon = meta?.icon ?? CUSTOM_CUISINE_ICON;
            const cColor = meta?.color ?? CUSTOM_CUISINE_COLOR;
            return (
              <Tooltip title="Cuisine">
                <Tag className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]" style={{ borderColor: 'transparent' }}>
                  <CIcon size={12} style={{ color: cColor }} />
                  <span>{recipe.cuisine}</span>
                </Tag>
              </Tooltip>
            );
          })() : null}
          {skill && (
            <Tooltip title="Skill Level">
              <Tag {...getTagColorProps(skill.color)} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                {SkillIcon ? <SkillIcon size={12} /> : null}
                <span>{skill.label}</span>
              </Tag>
            </Tooltip>
          )}
        </div>

        <div className="mt-4 flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Tooltip title={t('common.edit')}>
            <Button
              type="text"
              size="small"
              aria-label={t('common.edit')}
              icon={<Pencil size={15} />}
              onClick={() => onEdit(recipe)}
            />
          </Tooltip>
          <Tooltip title={t('common.delete')}>
            <Button
              type="text"
              size="small"
              aria-label={t('common.delete')}
              className="!border-0 !shadow-none !text-red-500 hover:!bg-red-500/10 hover:!text-red-500"
              icon={<Trash2 size={15} />}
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
                  onOk: () => onDelete(recipe),
                });
              }}
            />
          </Tooltip>
        </div>
      </div>
    </article>
  );
}
