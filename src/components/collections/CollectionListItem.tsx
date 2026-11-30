import { ChevronDown, ChevronUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Collection } from '../../types/collection';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import IconButton from '../common/IconButton';
import EditButton from '../common/EditButton';
import DeleteButton from '../common/DeleteButton';
import ImagePreview from '../common/ImagePreview';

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
    .slice(0, 9);

  return (
    <div
      className="rasoi-card rasoi-card-enter group flex cursor-pointer items-center gap-3 p-3 transition-all duration-200 hover:border-rasoi-primary/25 hover:bg-rasoi-primary/[0.03] hover:shadow-rasoi-md dark:hover:border-rasoi-accent/20 dark:hover:bg-rasoi-accent/[0.04] sm:gap-4 sm:p-4"
      role="button"
      tabIndex={0}
      aria-label={collection.name}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
    >
      {typeof position === 'number' ? <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-rasoi-ink/10 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/60 dark:bg-white/10 dark:text-white/60">{position}</span> : null}
      <ImagePreview
        className="h-16 w-16"
        imageClassName="transition-transform duration-200 group-hover:scale-[1.05]"
        placeholderIconSize={24}
        name={collection.name}
        mosaicItems={previewRecipes.map((r) => ({ src: r.imageDataUrl, name: r.name }))}
        favourite={!!collection.favourite}
        onToggleFavourite={onToggleFavourite ? () => onToggleFavourite(collection) : undefined}
      />
      <div className="min-w-0 flex-1">
        <span className="block w-full truncate text-left text-sm font-semibold text-rasoi-role-text group-hover:text-rasoi-primary sm:text-base">{collection.name}</span>
        <p className="mt-1 truncate text-xs text-rasoi-ink/55 dark:text-white/50">{collection.description || t('collections.noDescription')}</p>
        <p className="mt-1 text-xs text-rasoi-ink/45 dark:text-white/40">{t('collections.recipeCount', { count: collection.recipeIds.length })}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        {onMoveUp || onMoveDown ? (
          <div className="mr-1 flex items-center gap-0.5">
            <IconButton tooltip="Move before" ariaLabel="Move before" icon={<ChevronUp size={16} />} type="text" size="small" disabled={disableMoveUp} onClick={(e) => { onMoveUp?.(); (e.currentTarget as HTMLElement).blur(); }} />
            <IconButton tooltip="Move after" ariaLabel="Move after" icon={<ChevronDown size={16} />} type="text" size="small" disabled={disableMoveDown} onClick={(e) => { onMoveDown?.(); (e.currentTarget as HTMLElement).blur(); }} />
          </div>
        ) : null}
        {onEdit ? <EditButton onClick={() => onEdit(collection)} /> : null}
        {onDelete ? <DeleteButton onClick={() => onDelete(collection)} /> : null}
      </div>
    </div>
  );
}
