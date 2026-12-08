import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Collection } from '../../types/collection';
import type { Recipe } from '../../types/recipe';
import { useI18n } from '../../i18n';
import FavouriteButton from '../common/FavouriteButton';
import IconButton from '../common/IconButton';
import EditButton from '../common/EditButton';
import DeleteButton from '../common/DeleteButton';
import ImagePreview from '../common/ImagePreview';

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
    .slice(0, 9);

  return (
    <article className="rasoi-card rasoi-card-enter group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-rasoi-lg">
      <div className="relative">
        <button type="button" className="block w-full text-left" onClick={open}>
          <ImagePreview
            className="h-44 w-full border-b border-rasoi-ink/[0.08] dark:border-white/10"
            imageContainerClassName="rounded-t-2xl rounded-b-none"
            imageClassName="transition-transform duration-200 group-hover:scale-[1.02]"
            placeholderIconSize={34}
            name={collection.name}
            mosaicItems={previewRecipes.map((r) => ({ src: r.imageDataUrl, name: r.name }))}
            favourite={!!collection.favourite}
            onToggleFavourite={onToggleFavourite ? () => onToggleFavourite(collection) : undefined}
            favouriteOverlap={false}
          />
        </button>
        {typeof position === 'number' ? (
          <div className="absolute left-2 top-2 z-10 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-white/90 px-1.5 text-[0.6875rem] font-semibold text-rasoi-ink/75 shadow-sm backdrop-blur-sm dark:bg-black/55 dark:text-white/85">
            {position}
          </div>
        ) : null}
        {onMoveLeft || onMoveRight ? (
          <div className="absolute left-1/2 top-2 z-10 flex -translate-x-1/2 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <IconButton tooltip="Move before" ariaLabel="Move before" type="text" size="small" disabled={disableMoveLeft} onClick={(e) => { onMoveLeft?.(); (e.currentTarget as HTMLElement).blur(); }} className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30" icon={<ChevronLeft size={16} />} />
            <IconButton tooltip="Move after" ariaLabel="Move after" type="text" size="small" disabled={disableMoveRight} onClick={(e) => { onMoveRight?.(); (e.currentTarget as HTMLElement).blur(); }} className="!h-8 !w-8 !min-w-0 !rounded-full !border-0 !bg-white/75 !p-0 !text-rasoi-ink/70 !shadow-none backdrop-blur-sm hover:!bg-white/95 hover:!text-rasoi-ink hover:!shadow-sm disabled:!bg-white/45 disabled:!text-rasoi-ink/30 dark:!bg-black/40 dark:!text-white/80 dark:hover:!bg-black/60 dark:hover:!shadow-sm dark:disabled:!bg-black/25 dark:disabled:!text-white/30" icon={<ChevronRight size={16} />} />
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
            {onEdit ? <EditButton onClick={() => onEdit(collection)} /> : null}
            {onDelete ? <DeleteButton onClick={() => onDelete(collection)} /> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
