import {
  Beef,
  ChefHat,
  CircleEllipsis,
  Coffee,
  CookingPot,
  Croissant,
  CupSoda,
  Drumstick,
  Egg,
  Fish,
  Flame,
  Globe,
  HandPlatter,
  IceCreamBowl,
  Sprout,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Sparkles,
  Sun,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Course, DietaryCategory, SkillLevel, type Measure } from '../types/recipe';

export interface CourseOption {
  value: Course;
  label: string;
  icon: LucideIcon;
  color: string;
}

export interface SkillLevelOption {
  value: SkillLevel;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

export const COURSE_OPTIONS: CourseOption[] = [
  { value: Course.Breakfast, label: 'Breakfast', icon: Coffee, color: 'gold' },
  { value: Course.Brunch, label: 'Brunch', icon: Croissant, color: 'orange' },
  { value: Course.Lunch, label: 'Lunch', icon: Sandwich, color: 'blue' },
  { value: Course.Snack, label: 'Snack', icon: CupSoda, color: 'cyan' },
  { value: Course.Dinner, label: 'Dinner', icon: UtensilsCrossed, color: 'volcano' },
  { value: Course.Appetizer, label: 'Appetizer (Starter)', icon: HandPlatter, color: 'magenta' },
  { value: Course.SoupSalad, label: 'Soup & Salad', icon: Soup, color: '#5F9468' },
  { value: Course.MainCourse, label: 'Main Course', icon: CookingPot, color: 'purple' },
  { value: Course.SideDish, label: 'Side Dish', icon: Salad, color: '#86A873' },
  { value: Course.Dessert, label: 'Dessert', icon: IceCreamBowl, color: 'pink' },
  { value: Course.Beverage, label: 'Beverage / Drink', icon: CupSoda, color: 'geekblue' },
  { value: Course.Other, label: 'Other', icon: CircleEllipsis, color: 'default' },
];

export const SKILL_LEVEL_OPTIONS: SkillLevelOption[] = [
  { value: SkillLevel.NoCook, label: 'No-Cook', description: 'Assembly only, no heat required', icon: Sprout, color: '#5F9468' },
  { value: SkillLevel.Beginner, label: 'Beginner', description: 'Basic chopping, boiling, and simple steps', icon: Sparkles, color: 'cyan' },
  { value: SkillLevel.Easy, label: 'Easy', description: 'Everyday cooking with minimal prep and few ingredients', icon: Sun, color: 'blue' },
  { value: SkillLevel.Intermediate, label: 'Intermediate', description: 'Multi-step recipes, timing multiple dishes, or basic baking', icon: Flame, color: 'gold' },
  { value: SkillLevel.Advanced, label: 'Advanced', description: 'Complex techniques, specialized tools, or precise timing', icon: Zap, color: 'volcano' },
  { value: SkillLevel.Expert, label: 'Expert / Chef', description: 'Professional-level skills like pastry work, sous-vide, or intricate plating', icon: ChefHat, color: 'purple' },
];

export interface DietaryCategoryOption {
  value: DietaryCategory;
  label: string;
  icon: LucideIcon;
  color: string;
}

export const DIETARY_CATEGORY_OPTIONS: DietaryCategoryOption[] = [
  { value: DietaryCategory.Vegan, label: 'Vegan', icon: Sprout, color: '#5F9468' },
  { value: DietaryCategory.Vegetarian, label: 'Vegetarian', icon: Salad, color: '#86A873' },
  { value: DietaryCategory.Eggetarian, label: 'Eggetarian', icon: Egg, color: 'gold' },
  { value: DietaryCategory.NonVegetarian, label: 'Non-Vegetarian', icon: Drumstick, color: 'volcano' },
  { value: DietaryCategory.Jain, label: 'Jain', icon: Sparkles, color: 'purple' },
  { value: DietaryCategory.Sattvic, label: 'Sattvic', icon: Sun, color: 'cyan' },
  { value: DietaryCategory.Other, label: 'Other', icon: CircleEllipsis, color: 'default' },
];

export interface CuisineOptionMeta {
  name: string;
  icon: LucideIcon;
  color: string;
}

// TODO: User to provide the fixed cuisine list. These are placeholders.
export const DEFAULT_CUISINE_OPTIONS: CuisineOptionMeta[] = [
  { name: 'Indian', icon: Flame, color: '#E67E22' },
  { name: 'Italian', icon: Pizza, color: '#27AE60' },
  { name: 'Chinese', icon: Soup, color: '#C0392B' },
  { name: 'Mexican', icon: CupSoda, color: '#F39C12' },
  { name: 'Thai', icon: Sprout, color: '#16A085' },
  { name: 'Mediterranean', icon: Salad, color: '#2980B9' },
  { name: 'American', icon: Beef, color: '#8E44AD' },
  { name: 'Japanese', icon: Fish, color: '#D35400' },
  { name: 'French', icon: Croissant, color: '#2C3E50' },
  { name: 'Other', icon: Globe, color: '#7F8C8D' },
];

export const DEFAULT_CUISINES: string[] = DEFAULT_CUISINE_OPTIONS.map((c) => c.name);

export const CUSTOM_CUISINE_ICON: LucideIcon = UtensilsCrossed;
export const CUSTOM_CUISINE_COLOR = '#5B7C5B';

export type { Measure } from '../types/recipe';
export { MEASURE_OPTIONS } from '../types/recipe';
export type MeasureOption = { value: Measure; label: string; description: string };
