import { App } from 'antd';
import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useCookModeSettings } from '../../context/CookModeSettingsContext';
import { cn } from '../../utils/cn';
import type { Recipe } from '../../types/recipe';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../common/FoodLabelIndicator';
import { VegOnlyModeMessage } from '../common/VegOnlyNotice';
import IconButton from '../common/IconButton';
import RecipeTags from './RecipeTags';
import ImagePreview from '../common/ImagePreview';
import RemoveButton from '../common/RemoveButton';
import EditButton from '../common/EditButton';
import DeleteButton from '../common/DeleteButton';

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
  subtitle?: import('react').ReactNode;
}

export default function RecipeCard({ recipe, onOpen, onEdit, onDelete, onRemove, onToggleFavourite, onMoveLeft, onMoveRight, disableMoveLeft, disableMoveRight, position, subtitle }: RecipeCardProps) {
  const { t } = useI18n();
  const { modal } = App.useApp();
  const { settings: cookSettings } = useCookModeSettings();
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);
  const vegOnlyBlocked = cookSettings.vegOnly && foodLabel !== 'veg';

  const showVegOnlyBlocked = () => {
    modal.info({
      title: t('cookMode.vegOnly'),
      content: <VegOnlyModeMessage />,
      okText: t('common.ok'),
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
      <ImagePreview
        src={recipe.imageDataUrl}
        name={recipe.name}
        alt={recipe.name}
        className="h-44 w-full border-b border-rasoi-ink/[0.08] dark:border-white/10"
        imageContainerClassName="rounded-t-2xl rounded-b-none"
        imageClassName="transition-transform duration-200 group-hover:scale-[1.02]"
        placeholderIconSize={40}
        favourite={!!recipe.favourite}
        onToggleFavourite={onToggleFavourite ? () => onToggleFavourite(recipe) : undefined}
        favouriteOverlap={false}
      >
        {typeof position === 'number' ? (
          <div className="absolute left-2 top-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/90 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/75 shadow-sm backdrop-blur-sm dark:bg-black/55 dark:text-white/85">
            {position}
          </div>
        ) : null}
        {onRemove ? (
          <div className={cn('absolute right-2 z-10', onToggleFavourite ? 'top-12' : 'top-2')} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <RemoveButton tooltip={t('collections.remove')} onClick={() => onRemove(recipe)} />
          </div>
        ) : null}
        {onMoveLeft || onMoveRight ? (
          <div className="absolute left-1/2 top-2 z-10 flex -translate-x-1/2 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <IconButton tooltip={t('recipes.moveBefore')} ariaLabel={t('recipes.moveBefore')} type="text" size="small" disabled={disableMoveLeft} onClick={(e) => { onMoveLeft?.(); (e.currentTarget as HTMLElement).blur(); }} className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30" icon={<ChevronLeft size={16} />} />
            <IconButton tooltip={t('recipes.moveAfter')} ariaLabel={t('recipes.moveAfter')} type="text" size="small" disabled={disableMoveRight} onClick={(e) => { onMoveRight?.(); (e.currentTarget as HTMLElement).blur(); }} className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30" icon={<ChevronRight size={16} />} />
          </div>
        ) : null}
      </ImagePreview>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-2">
          {foodLabel ? <FoodLabelIndicator state={foodLabel} size={16} className="mt-0.5" /> : null}
          <h3 className="line-clamp-2 text-base font-semibold tracking-[-0.02em] text-rasoi-role-text">
            {recipe.name}
          </h3>
        </div>
        {subtitle ? <p className="mt-1 truncate text-xs text-rasoi-ink/55 dark:text-white/50">{subtitle}</p> : null}
        <RecipeTags recipe={recipe} className="mt-2" showUserTags={false} showAlsoKnownAs={false} />

        <div className="mt-auto flex items-center justify-end gap-1 pt-4" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            {onEdit ? <EditButton onClick={() => (vegOnlyBlocked ? showVegOnlyBlocked() : onEdit(recipe))} /> : null}
            {!onRemove && onDelete ? (
              <DeleteButton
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
            ) : null}
        </div>
      </div>
    </article>
  );
}
