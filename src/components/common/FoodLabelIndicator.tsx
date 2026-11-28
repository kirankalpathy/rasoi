import { cn } from '../../utils/cn';

export type FoodLabelState = 'veg' | 'egg' | 'non';

export interface FoodLabelIndicatorProps {
  state: FoodLabelState;
  /** Size in pixels. Defaults to 18. */
  size?: number;
  className?: string;
  title?: string;
}

const COLORS: Record<FoodLabelState, string> = {
  veg: '#0D8113',
  egg: '#F2A900', // yellow (Indian food labelling)
  non: '#8E4527',
};

const LABELS: Record<FoodLabelState, string> = {
  veg: 'Vegetarian',
  egg: 'Eggetarian',
  non: 'Non-Vegetarian',
};

export default function FoodLabelIndicator({ state, size = 18, className, title }: FoodLabelIndicatorProps) {
  const color = COLORS[state];
  const label = title ?? LABELS[state];
  const padding = size * 0.14;
  const inner = size - padding * 2;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[2px] bg-white', className)}
      style={{ width: size, height: size, border: `1.5px solid ${color}` }}
    >
      <svg width={inner} height={inner} viewBox="0 0 16 16" fill="none" aria-hidden="true">
        {state === 'veg' && <circle cx="8" cy="8" r="5.8" fill={color} />}
        {state === 'egg' && (
          <ellipse cx="8" cy="8.2" rx="4.5" ry="5.8" fill={color} />
        )}
        {state === 'non' && (
          <path d="M8 1.8L14 13H2L8 1.8Z" fill={color} />
        )}
      </svg>
    </span>
  );
}

export function dietaryCategoryToFoodLabel(
  category: string,
): FoodLabelState | null {
  switch (category) {
    case 'vegan':
    case 'vegetarian':
    case 'jain':
    case 'sattvic':
      return 'veg';
    case 'eggetarian':
      return 'egg';
    case 'non-vegetarian':
      return 'non';
    default:
      return null;
  }
}
