import { BookOpen, CalendarDays, Heart, LayoutGrid, Settings, LibraryBig, type LucideIcon } from 'lucide-react';
import type { MessageKey } from '../i18n';

export interface NavItem {
  path: string;
  label: MessageKey;
  description: MessageKey;
  icon: LucideIcon;
}

export interface NavGroup {
  label: MessageKey;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'nav.group.overview',
    items: [
      {
        path: '/',
        label: 'nav.home',
        description: 'nav.home.description',
        icon: LayoutGrid,
      },
      {
        path: '/favourites',
        label: 'nav.favourites',
        description: 'nav.favourites.description',
        icon: Heart,
      },
      {
        path: '/meal-planner',
        label: 'nav.mealPlanner',
        description: 'nav.mealPlanner.description',
        icon: CalendarDays,
      },
    ],
  },
  {
    label: 'nav.group.library',
    items: [
      {
        path: '/recipes',
        label: 'nav.recipes',
        description: 'nav.recipes.description',
        icon: BookOpen,
      },
      {
        path: '/collections',
        label: 'nav.collections',
        description: 'nav.collections.description',
        icon: LibraryBig,
      },
    ],
  },
  {
    label: 'nav.group.system',
    items: [
      {
        path: '/settings',
        label: 'nav.settings',
        description: 'nav.settings.description',
        icon: Settings,
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
