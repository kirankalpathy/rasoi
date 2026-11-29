import { Button, Tooltip } from 'antd';
import { ChevronLeft, ChevronRight, Pencil, LibraryBig, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Collection } from '../../types/collection';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import FavouriteButton from '../common/FavouriteButton';
import ClickTooltip from '../common/ClickTooltip';
import RecipeImagePlaceholder from '../common/RecipeImagePlaceholder';

interface CollectionCardProps {
  collection: Collection;
  recipes?: Recipe[];
  onOpen?: (collection: Collection) => void;
  onEdit?: (collection: Collection) => void;
  onDelete?: (collection: Collection) => void;
  onToggleFavourite?: (collection: Collection) => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  disableMoveLeft?: boolean;
  disableMoveRight?: boolean;
  position?: number;
}

export default function CollectionCard({ collection, recipes = [], onOpen, onEdit, onDelete, onToggleFavourite, onMoveLeft, onMoveRight, disableMoveLeft, disableMoveRight, position }: CollectionCardProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const open = () => (onOpen ? onOpen(collection) : navigate(`/collections/${collection.id}`));
  const count = collection.recipeIds.length;
  const previewRecipes = collection.recipeIds
    .map((rid) => recipes.find((r) => r.id === rid))
    .filter((r): r is Recipe => !!r)
    .slice(0, 3);

  return (
    <article className="rasoi-card group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg">
      <div className="relative">
        <button type="button" className="block w-full text-left" onClick={open}>
          <div className="grid h-36 grid-cols-3 gap-0.5 bg-rasoi-ink/[0.04] dark:bg-white/[0.04]">
            {previewRecipes.length > 0 ? previewRecipes.map((r) => (
              <div key={r.id} className="overflow-hidden">
                {r.imageDataUrl ? <img src={r.imageDataUrl} alt="" draggable={false} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]" /> : <RecipeImagePlaceholder iconSize={20} name={r.name} />}
              </div>
            )) : <div className="col-span-3 flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20"><LibraryBig size={34} /></div>}
            {previewRecipes.length > 0 && previewRecipes.length < 3 && Array.from({ length: 3 - previewRecipes.length }).map((_, i) => (
              <div key={`e-${i}`} className="bg-rasoi-ink/[0.03] dark:bg-white/[0.03]" />
            ))}
          </div>
        </button>
        {typeof position === 'number' ? (
          <div className="absolute left-2 top-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/90 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/75 shadow-sm backdrop-blur-sm dark:bg-black/55 dark:text-white/85">
            {position}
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
          <div className="absolute right-2 top-2 z-10">
            <FavouriteButton favourite={!!collection.favourite} overlay onToggle={() => onToggleFavourite(collection)} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <button type="button" className="text-left" onClick={open}>
          <h3 className="truncate text-base font-semibold text-rasoi-role-text hover:text-rasoi-primary">{collection.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-rasoi-ink/55 dark:text-white/50">{collection.description || t('collections.noDescription')}</p>
        </button>
        <div className="mt-3 text-xs text-rasoi-ink/45 dark:text-white/40">{t('collections.recipeCount', { count })}</div>
        {(onEdit || onDelete) ? (
          <div className="mt-auto flex justify-end gap-1 pt-4">
            {onEdit ? <Tooltip title={t('common.edit')}><Button type="text" size="small" aria-label={t('common.edit')} icon={<Pencil size={15} />} onClick={() => onEdit(collection)} /></Tooltip> : null}
            {onDelete ? <Tooltip title={t('common.delete')}><Button type="text" size="small" danger aria-label={t('common.delete')} icon={<Trash2 size={15} />} onClick={() => onDelete(collection)} /></Tooltip> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
