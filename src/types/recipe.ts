export const Course = {
  Breakfast: 'breakfast',
  Brunch: 'brunch',
  Lunch: 'lunch',
  Snack: 'snack',
  Dinner: 'dinner',
  Appetizer: 'appetizer',
  SoupSalad: 'soup-salad',
  MainCourse: 'main-course',
  SideDish: 'side-dish',
  Dessert: 'dessert',
  Beverage: 'beverage',
  Other: 'other',
} as const;
export type Course = (typeof Course)[keyof typeof Course];

export const SkillLevel = {
  NoCook: 'no-cook',
  Beginner: 'beginner',
  Easy: 'easy',
  Intermediate: 'intermediate',
  Advanced: 'advanced',
  Expert: 'expert',
} as const;
export type SkillLevel = (typeof SkillLevel)[keyof typeof SkillLevel];

export const DietaryCategory = {
  Vegan: 'vegan',
  Vegetarian: 'vegetarian',
  Eggetarian: 'eggetarian',
  NonVegetarian: 'non-vegetarian',
  Jain: 'jain',
  Sattvic: 'sattvic',
  Other: 'other',
} as const;
export type DietaryCategory = (typeof DietaryCategory)[keyof typeof DietaryCategory];

export const Measure = {
  Gram: { value: 'g', label: 'g', description: 'grams' },
  Kilogram: { value: 'kg', label: 'kg', description: 'kilograms' },
  Teaspoon: { value: 'tsp', label: 'tsp', description: 'teaspoon' },
  Tablespoon: { value: 'tbsp', label: 'tbsp', description: 'tablespoon' },
  Cup: { value: 'cup', label: 'cup', description: 'cup' },
  Milliliter: { value: 'ml', label: 'ml', description: 'millilitre' },
  Liter: { value: 'L', label: 'L', description: 'litre' },
  Piece: { value: 'pc', label: 'pc', description: 'piece' },
  Clove: { value: 'cloves', label: 'cloves', description: 'cloves' },
  Slice: { value: 'slice', label: 'slice', description: 'slice' },
  Inch: { value: 'inch', label: 'inch', description: 'inch' },
  Sprig: { value: 'sprig', label: 'sprig', description: 'sprig' },
  Stalk: { value: 'stalk', label: 'stalk', description: 'stalk' },
  Can: { value: 'can', label: 'can', description: 'can' },
  Packet: { value: 'pkt', label: 'pkt', description: 'packet' },
  Package: { value: 'pkg', label: 'pkg', description: 'package' },
  AsNeeded: { value: 'as-needed', label: 'as needed', description: 'as needed' },
  Pinch: { value: 'pinch', label: 'pinch', description: 'pinch' },
  Dash: { value: 'dash', label: 'dash', description: 'dash' },
  Drop: { value: 'drop', label: 'drop', description: 'drop' },
  Bunch: { value: 'bunch', label: 'bunch', description: 'bunch' },
  Handful: { value: 'handful', label: 'handful', description: 'handful' },
  ToTaste: { value: 'to-taste', label: 'to taste', description: 'to taste' },
} as const;
export type Measure = (typeof Measure)[keyof typeof Measure]['value'];
export const MEASURE_OPTIONS = Object.values(Measure) as Array<{ value: Measure; label: string; description: string }>;

export interface Ingredient {
  ingredient: string;
  quantity: number | string | null;
  measure: Measure | '';
  isMainIngredient: boolean;
  isOptional?: boolean;
  comments: string;
}

export interface RecipeStep {
  instruction: string;
  level: 0 | 1;
}

export interface ServedWithItem {
  recipeId?: string;
  name: string;
}

export interface Recipe {
  id: string;
  name: string;
  cuisine: string;
  course: Course;
  skillLevel: SkillLevel;
  dietaryCategory: DietaryCategory;
  imageDataUrl?: string;
  favourite: boolean;
  servings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  servedWith: ServedWithItem[];
  tags: string[];
  alsoKnownAs: string[];
  createdAt: string;
  updatedAt: string;
}

export type RecipeInput = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>;
