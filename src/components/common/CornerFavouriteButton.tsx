import { cn } from '../../utils/cn';
import FavouriteButton from './FavouriteButton';

interface CornerFavouriteButtonProps {
  favourite: boolean;
  onToggle: () => void;
  className?: string;
  overlap?: boolean;
}

export default function CornerFavouriteButton({ favourite, onToggle, className, overlap = true }: CornerFavouriteButtonProps) {
  return (
    <div
      className={cn('absolute z-10', overlap ? '-right-2 -top-2' : 'right-2 top-2', className)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <FavouriteButton favourite={favourite} overlay onToggle={onToggle} />
    </div>
  );
}
