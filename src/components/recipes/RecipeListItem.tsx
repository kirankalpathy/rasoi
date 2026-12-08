import { App } from 'antd';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { cn } from '../../utils/cn';
import { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import FoodLabelIndicator from '../common/FoodLabelIndicator';
import { VegOnlyModeMessage } from '../common/VegOnlyNotice';
import ImagePreview from '../common/ImagePreview';
import IconButton from '../common/IconButton';
import RemoveButton from '../common/RemoveButton';
import EditButton from '../common/EditButton';
import DeleteButton from '../common/DeleteButton';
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
  const { modal } = App.useApp();
  const { settings: cookSettings } = useCookModeSettings();
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);
  const vegOnlyBlocked = cookSettings.vegOnly && foodLabel !== 'veg';
  const showVegOnlyBlocked = () => {
    modal.info({ title: t('cookMode.vegOnly'), content: <VegOnlyModeMessage />, okText: 'OK', centered: true });
  };

  return (
    <div
      className={cn(
        "rasoi-card rasoi-card-enter group flex cursor-pointer items-center gap-3 p-3 transition-all duration-200 sm:gap-4 sm:p-4",
        vegOnlyBlocked ? "opacity-45 grayscale" : "hover:border-rasoi-primary/25 hover:bg-rasoi-primary/[0.03] hover:shadow-rasoi-md dark:hover:border-rasoi-accent/20 dark:hover:bg-rasoi-accent/[0.04]"
      )}
      role="button"
      tabIndex={0}
      aria-label={recipe.name}
      onClick={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onOpen(recipe))}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (vegOnlyBlocked) showVegOnlyBlocked(); else onOpen(recipe); } }}
    >
      {typeof position === 'number' ? <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-rasoi-ink/10 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/60 dark:bg-white/10 dark:text-white/60">{position}</span> : null}
      <ImagePreview
        src={recipe.imageDataUrl}
        name={recipe.name}
        alt={recipe.name}
        className="h-16 w-16 sm:h-20 sm:w-20"
        imageClassName="transition-transform duration-200 group-hover:scale-[1.05]"
        placeholderIconSize={28}
        favourite={!!recipe.favourite}
        onToggleFavourite={onToggleFavourite ? () => onToggleFavourite(recipe) : undefined}
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          {foodLabel ? <FoodLabelIndicator state={foodLabel} size={14} /> : null}
          <span className="truncate text-left text-sm font-semibold text-rasoi-role-text group-hover:text-rasoi-primary sm:text-base">
            {recipe.name}
          </span>
        </div>
        <RecipeTags recipe={recipe} className="mt-1" showUserTags={false} showAlsoKnownAs={false} />
      </div>
      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        {onMoveUp || onMoveDown ? (
          <div className="mr-1 flex items-center gap-0.5">
            <IconButton tooltip="Move before" ariaLabel="Move before" icon={<ChevronUp size={16} />} type="text" size="small" disabled={disableMoveUp} onClick={(e) => { onMoveUp?.(); (e.currentTarget as HTMLElement).blur(); }} />
            <IconButton tooltip="Move after" ariaLabel="Move after" icon={<ChevronDown size={16} />} type="text" size="small" disabled={disableMoveDown} onClick={(e) => { onMoveDown?.(); (e.currentTarget as HTMLElement).blur(); }} />
          </div>
        ) : null}
        {onRemove ? (
          <RemoveButton tooltip={t('collections.remove')} onClick={() => onRemove(recipe)} />
        ) : null}
        {onEdit ? <EditButton onClick={() => onEdit(recipe)} /> : null}
        {!onRemove && onDelete ? <DeleteButton onClick={() => onDelete(recipe)} /> : null}
      </div>
    </div>
  );
}
