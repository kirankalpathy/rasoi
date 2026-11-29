import { Button, Tooltip } from 'antd';
import { ChevronDown, ChevronUp, Grid2x2X, Pencil, Trash2 } from 'lucide-react';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import FoodLabelIndicator from '../common/FoodLabelIndicator';
import RecipeImagePlaceholder from '../common/RecipeImagePlaceholder';
import FavouriteButton from '../common/FavouriteButton';
import ClickTooltip from '../common/ClickTooltip';
import RecipeTags from './RecipeTags';

interface RecipeListItemProps {
  recipe: Recipe;
  onOpen: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onRemove?: (recipe: Recipe) => void;
  onToggleFavourite?: (recipe: Recipe) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableMoveUp?: boolean;
  disableMoveDown?: boolean;
  position?: number;
}

export default function RecipeListItem({ recipe, onOpen, onEdit, onDelete, onRemove, onToggleFavourite, onMoveUp, onMoveDown, disableMoveUp, disableMoveDown, position }: RecipeListItemProps) {
  const { t } = useI18n();
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  return (
    <div
      className="rasoi-card rasoi-card-enter group flex cursor-pointer items-center gap-3 p-3 transition-all duration-200 hover:border-rasoi-primary/25 hover:bg-rasoi-primary/[0.03] hover:shadow-rasoi-md dark:hover:border-rasoi-accent/20 dark:hover:bg-rasoi-accent/[0.04] sm:gap-4 sm:p-4"
      role="button"
      tabIndex={0}
      aria-label={recipe.name}
      onClick={() => onOpen(recipe)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(recipe); } }}
    >
      {typeof position === 'number' ? <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-rasoi-ink/10 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/60 dark:bg-white/10 dark:text-white/60">{position}</span> : null}
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-rasoi-ink/[0.04] dark:bg-white/[0.04] sm:h-20 sm:w-20">
        {recipe.imageDataUrl ? <img draggable={false} src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.05]" /> : <RecipeImagePlaceholder iconSize={28} name={recipe.name} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          {foodLabel ? <FoodLabelIndicator state={foodLabel} size={14} /> : null}
          <span className="truncate text-left text-sm font-semibold text-rasoi-role-text group-hover:text-rasoi-primary sm:text-base">
            {recipe.name}
          </span>
        </div>
        <RecipeTags recipe={recipe} className="mt-1 flex flex-wrap items-center gap-1" />
      </div>
      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        {onMoveUp || onMoveDown ? (
          <div className="mr-1 flex items-center gap-0.5">
            <ClickTooltip title="Move before">
              <Button type="text" size="small" aria-label="Move before" icon={<ChevronUp size={16} />} disabled={disableMoveUp} onClick={(e) => { onMoveUp?.(); (e.currentTarget as HTMLElement).blur(); }} />
            </ClickTooltip>
            <ClickTooltip title="Move after">
              <Button type="text" size="small" aria-label="Move after" icon={<ChevronDown size={16} />} disabled={disableMoveDown} onClick={(e) => { onMoveDown?.(); (e.currentTarget as HTMLElement).blur(); }} />
            </ClickTooltip>
          </div>
        ) : null}
        {onToggleFavourite ? <FavouriteButton favourite={!!recipe.favourite} onToggle={() => onToggleFavourite(recipe)} /> : null}
        {onRemove ? (
          <Tooltip title={t('collections.remove')}>
            <button
              type="button"
              aria-label={t('collections.remove')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-red-500 transition hover:bg-red-500/10 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-400/10"
              onClick={() => onRemove(recipe)}
            >
              <Grid2x2X size={14} strokeWidth={2.5} />
            </button>
          </Tooltip>
        ) : null}
        {onEdit ? (
          <Tooltip title={t('common.edit')}>
            <Button type="text" size="small" aria-label={t('common.edit')} icon={<Pencil size={15} />} onClick={() => onEdit(recipe)} />
          </Tooltip>
        ) : null}
        {!onRemove && onDelete ? (
          <Tooltip title={t('common.delete')}>
            <Button type="text" size="small" danger aria-label={t('common.delete')} icon={<Trash2 size={15} />} onClick={() => onDelete(recipe)} />
          </Tooltip>
        ) : null}
      </div>
    </div>
  );
}
