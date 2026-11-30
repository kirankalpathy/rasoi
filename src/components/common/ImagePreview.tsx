import type { ReactNode } from 'react';
import { LibraryBig } from 'lucide-react';
import { cn } from '../../utils/cn';
import CornerFavouriteButton from './CornerFavouriteButton';
import RecipeImagePlaceholder from './RecipeImagePlaceholder';

interface MosaicItem {
  src?: string | null;
  name?: string;
}

interface ImagePreviewProps {
  src?: string | null;
  name?: string;
  alt?: string;
  mosaicItems?: MosaicItem[];
  className?: string;
  imageContainerClassName?: string;
  imageClassName?: string;
  placeholderIconSize?: number;
  favourite?: boolean;
  onToggleFavourite?: () => void;
  favouriteClassName?: string;
  favouriteOverlap?: boolean;
  children?: ReactNode;
}

export default function ImagePreview({
  src,
  name,
  alt = '',
  mosaicItems,
  className,
  imageContainerClassName,
  imageClassName,
  placeholderIconSize = 28,
  favourite,
  onToggleFavourite,
  favouriteClassName,
  favouriteOverlap = true,
  children,
}: ImagePreviewProps) {
  const items = (mosaicItems ?? []).slice(0, 9);
  const isMosaic = mosaicItems !== undefined;
  return (
    <div className={cn('relative shrink-0', className)}>
      <div className={cn('h-full w-full overflow-hidden rounded-xl bg-rasoi-ink/[0.04] dark:bg-white/[0.04]', imageContainerClassName)}>
        {isMosaic ? (
          items.length > 0 ? (() => {
            const count = items.length;
            const cols = count <= 4 ? 2 : 3;
            const rows = cols;
            const totalCells = cols * rows;
            const empties = Math.max(0, totalCells - count);
            return (
              <div
                className="grid h-full w-full gap-0.5 bg-rasoi-ink/[0.04] dark:bg-white/[0.04]"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
              >
                {items.map((item, i) => (
                  <div key={i} className="overflow-hidden bg-rasoi-ink/[0.03] dark:bg-white/[0.03]">
                    {item.src ? (
                      <img draggable={false} src={item.src} alt="" className={cn('h-full w-full object-cover', imageClassName)} />
                    ) : (
                      <RecipeImagePlaceholder iconSize={Math.max(14, Math.round(placeholderIconSize * 0.55))} name={item.name} />
                    )}
                  </div>
                ))}
                {Array.from({ length: empties }).map((_, i) => (
                  <div key={`e-${i}`} className="bg-rasoi-ink/[0.05] dark:bg-white/[0.05]" />
                ))}
              </div>
            );
          })() : (
            <div className="flex h-full w-full items-center justify-center bg-rasoi-ink/[0.04] text-rasoi-ink/20 dark:bg-white/[0.04] dark:text-white/20">
              <LibraryBig size={Math.max(24, Math.round(placeholderIconSize * 1.1))} />
            </div>
          )
        ) : src ? (
          <img draggable={false} src={src} alt={alt || name || ''} className={cn('h-full w-full object-cover', imageClassName)} />
        ) : (
          <RecipeImagePlaceholder iconSize={placeholderIconSize} name={name} />
        )}
      </div>
      {children}
      {onToggleFavourite ? (
        <CornerFavouriteButton favourite={!!favourite} onToggle={onToggleFavourite} className={favouriteClassName} overlap={favouriteOverlap} />
      ) : null}
    </div>
  );
}
