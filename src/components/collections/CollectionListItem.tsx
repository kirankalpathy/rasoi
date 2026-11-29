import { Button, Tooltip } from 'antd';
import { ChevronDown, ChevronUp, Pencil, LibraryBig, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Collection } from '../../types/collection';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import FavouriteButton from '../common/FavouriteButton';
import ClickTooltip from '../common/ClickTooltip';

interface CollectionListItemProps {
  collection: Collection;
  recipes?: Recipe[];
  onOpen?: (collection: Collection) => void;
  onEdit?: (collection: Collection) => void;
  onDelete?: (collection: Collection) => void;
  onToggleFavourite?: (collection: Collection) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableMoveUp?: boolean;
  disableMoveDown?: boolean;
  position?: number;
}

export default function CollectionListItem({ collection, recipes = [], onOpen, onEdit, onDelete, onToggleFavourite, onMoveUp, onMoveDown, disableMoveUp, disableMoveDown, position }: CollectionListItemProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const open = () => (onOpen ? onOpen(collection) : navigate(`/collections/${collection.id}`));
  const previewRecipes = collection.recipeIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is Recipe => !!r)
    .slice(0, 3);

  return (
    <div
      className="rasoi-card group flex cursor-pointer items-center gap-3 p-3 transition-all duration-200 hover:border-rasoi-primary/25 hover:bg-rasoi-primary/[0.03] hover:shadow-rasoi-md dark:hover:border-rasoi-accent/20 dark:hover:bg-rasoi-accent/[0.04] sm:gap-4 sm:p-4"
      role="button"
      tabIndex={0}
      aria-label={collection.name}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
    >
      {typeof position === 'number' ? <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-rasoi-ink/10 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/60 dark:bg-white/10 dark:text-white/60">{position}</span> : null}
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-rasoi-ink/[0.04] dark:bg-white/[0.04]">
        {previewRecipes.length > 0 ? (
          <div className="grid h-full w-full grid-cols-3 gap-px">
            {previewRecipes.map((r) => (
              <div key={r.id} className="overflow-hidden">
                {r.imageDataUrl ? <img src={r.imageDataUrl} alt="" draggable={false} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.05]" /> : <div className="flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20"><LibraryBig size={10} /></div>}
              </div>
            ))}
            {previewRecipes.length < 3 && Array.from({ length: 3 - previewRecipes.length }).map((_, i) => (
              <div key={`e-${i}`} className="bg-rasoi-ink/[0.03] dark:bg-white/[0.03]" />
            ))}
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-rasoi-ink/20 dark:text-white/20"><LibraryBig size={24} /></div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <span className="block w-full truncate text-left text-sm font-semibold text-rasoi-role-text group-hover:text-rasoi-primary sm:text-base">{collection.name}</span>
        <p className="mt-1 truncate text-xs text-rasoi-ink/55 dark:text-white/50">{collection.description || t('collections.noDescription')}</p>
        <p className="mt-1 text-xs text-rasoi-ink/45 dark:text-white/40">{t('collections.recipeCount', { count: collection.recipeIds.length })}</p>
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
        {onToggleFavourite ? <FavouriteButton favourite={!!collection.favourite} onToggle={() => onToggleFavourite(collection)} /> : null}
        {onEdit ? <Tooltip title={t('common.edit')}><Button type="text" size="small" aria-label={t('common.edit')} icon={<Pencil size={15} />} onClick={() => onEdit(collection)} /></Tooltip> : null}
        {onDelete ? <Tooltip title={t('common.delete')}><Button type="text" size="small" danger aria-label={t('common.delete')} icon={<Trash2 size={15} />} onClick={() => onDelete(collection)} /></Tooltip> : null}
      </div>
    </div>
  );
}
