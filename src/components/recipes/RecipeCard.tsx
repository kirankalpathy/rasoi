import { App, Button, Tooltip } from 'antd';
import { AlertTriangle, ChevronLeft, ChevronRight, Grid2x2X, Pencil, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { cn } from '../../utils/cn';
import type { Recipe } from '../../types/recipe';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import FavouriteButton from '../common/FavouriteButton';
import ClickTooltip from '../common/ClickTooltip';
import RecipeTags from './RecipeTags';
import RecipeImagePlaceholder from '../common/RecipeImagePlaceholder';

interface RecipeCardProps {
  recipe: Recipe;
  onOpen: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onRemove?: (recipe: Recipe) => void;
  onToggleFavourite?: (recipe: Recipe) => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  disableMoveLeft?: boolean;
  disableMoveRight?: boolean;
  position?: number;
}

export default function RecipeCard({ recipe, onOpen, onEdit, onDelete, onRemove, onToggleFavourite, onMoveLeft, onMoveRight, disableMoveLeft, disableMoveRight, position }: RecipeCardProps) {
  const { t } = useI18n();
  const { modal } = App.useApp();
  const { settings: cookSettings } = useCookModeSettings();
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);
  const vegOnlyBlocked = cookSettings.vegOnly && foodLabel !== 'veg';

  const showVegOnlyBlocked = () => {
    modal.info({
      title: t('cookMode.vegOnly'),
      content: t('vegOnly.blocked'),
      okText: 'OK',
      centered: true,
    });
  };

  return (
    <article
      className={cn(
        'rasoi-card group flex h-full w-full cursor-pointer flex-col overflow-hidden transition-shadow',
        vegOnlyBlocked ? 'opacity-45 grayscale' : 'hover:shadow-rasoi-lg'
      )}
      role="button"
      tabIndex={0}
      aria-label={t('recipes.open')}
      onClick={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onOpen(recipe))}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (vegOnlyBlocked) showVegOnlyBlocked();
          else onOpen(recipe);
        }
      }}
    >
      <div className="relative h-44 w-full overflow-hidden bg-rasoi-ink/[0.04] dark:bg-white/[0.04]">
        {recipe.imageDataUrl ? <img draggable={false} src={recipe.imageDataUrl} alt={recipe.name} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]" /> : <RecipeImagePlaceholder iconSize={40} name={recipe.name} />}
        {typeof position === 'number' ? (
          <div className="absolute left-2 top-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/90 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/75 shadow-sm backdrop-blur-sm dark:bg-black/55 dark:text-white/85">
            {position}
          </div>
        ) : null}
        {onRemove ? (
          <div className={cn("absolute top-2 z-10", typeof position === 'number' ? 'left-11' : 'left-2')} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <Tooltip title={t('collections.remove')}>
              <button
                type="button"
                aria-label={t('collections.remove')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/75 text-red-500 shadow-none backdrop-blur-sm transition hover:bg-white/95 hover:text-red-600 hover:shadow-sm dark:bg-black/40 dark:text-red-400 dark:hover:bg-black/60"
                onClick={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onRemove(recipe))}
              >
                <Grid2x2X size={14} strokeWidth={2.5} />
              </button>
            </Tooltip>
          </div>
        ) : null}
        {onMoveLeft || onMoveRight ? (
          <div className="absolute left-1/2 top-2 z-10 flex -translate-x-1/2 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <ClickTooltip title="Move before">
              <Button type="text" size="small" aria-label="Move before" disabled={disableMoveLeft} onClick={(e) => { onMoveLeft?.(); (e.currentTarget as HTMLElement).blur(); }}
                className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30"
                icon={<ChevronLeft size={16} />} />
            </ClickTooltip>
            <ClickTooltip title="Move after">
              <Button type="text" size="small" aria-label="Move after" disabled={disableMoveRight} onClick={(e) => { onMoveRight?.(); (e.currentTarget as HTMLElement).blur(); }}
                className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30"
                icon={<ChevronRight size={16} />} />
            </ClickTooltip>
          </div>
        ) : null}
        {onToggleFavourite ? (
          <div className="absolute right-2 top-2 z-10" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <FavouriteButton favourite={!!recipe.favourite} overlay onToggle={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onToggleFavourite(recipe))} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          {foodLabel ? <FoodLabelIndicator state={foodLabel} size={16} className="mt-0.5" /> : null}
          <h3 className="line-clamp-2 text-base font-semibold tracking-[-0.02em] text-rasoi-role-text">
            {recipe.name}
          </h3>
        </div>
        <RecipeTags recipe={recipe} className="mt-2 flex flex-wrap gap-1.5" />

        <div className="mt-auto flex items-center justify-end gap-1 pt-4" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            {onEdit ? (
              <Tooltip title={t('common.edit')}>
                <Button type="text" size="small" aria-label={t('common.edit')} icon={<Pencil size={15} />} onClick={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onEdit(recipe))} />
              </Tooltip>
            ) : null}
            {!onRemove && onDelete ? (
              <Tooltip title={t('common.delete')}>
                <Button type="text" size="small" aria-label={t('common.delete')} className="!border-0 !shadow-none !text-red-500 hover:!bg-red-500/10 hover:!text-red-500" icon={<Trash2 size={15} />}
                  onClick={() => {
                    if (vegOnlyBlocked) { showVegOnlyBlocked(); return; }
                    modal.confirm({
                      title: <span className="text-red-500">{t('recipes.deleteConfirm.title', { recipe: recipe.name })}</span>,
                      icon: <AlertTriangle size={20} className="mr-2 text-red-500" />,
                      content: <div className="text-sm text-rasoi-role-text">{t('recipes.deleteConfirm.body', { recipe: recipe.name })}</div>,
                      okText: t('common.proceed'), cancelText: t('common.cancel'), okButtonProps: { danger: true }, centered: true,
                      onOk: () => onDelete(recipe),
                    });
                  }}
                />
              </Tooltip>
            ) : null}
        </div>
      </div>
    </article>
  );
}
