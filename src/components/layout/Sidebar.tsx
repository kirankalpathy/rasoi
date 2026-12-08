import { useEffect, useState } from 'react';
import { Button } from 'antd';
import { Heart, PanelLeft, PanelLeftClose } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { NAV_GROUPS } from '../../config/navigation';
import { cn } from '../../utils/cn';
import { useI18n } from '../../i18n';
import { subscribeDb } from '../../services/dbEvents';
import { loadRecipes } from '../../services/recipes';
import { loadCollections } from '../../services/collections';

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  topOffset?: number;
  showCollapseButton?: boolean;
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  topOffset = 0,
  showCollapseButton = false,
}: SidebarProps) {
  const { t } = useI18n();
  const [recipeCount, setRecipeCount] = useState(0);
  const [collectionCount, setCollectionCount] = useState(0);
  const [favouriteCount, setFavouriteCount] = useState(0);

  useEffect(() => {
    const refresh = async () => {
      try {
        const [recipes, collections] = await Promise.all([loadRecipes(), loadCollections()]);
        setRecipeCount(recipes.length);
        setCollectionCount(collections.length);
        setFavouriteCount(recipes.filter((r) => r.favourite).length + collections.filter((c) => c.favourite).length);
      } catch {
        setRecipeCount(0);
        setCollectionCount(0);
        setFavouriteCount(0);
      }
    };
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, []);

  return (
    <aside
      className={cn(
        'rasoi-no-print print:hidden fixed bottom-0 left-0 z-50 flex flex-col border-r border-rasoi-ink/[0.08] bg-rasoi-shell transition-[width,transform] duration-200 dark:border-white/10 dark:bg-rasoi-dark-surface',
        'w-[280px] lg:translate-x-0',
        collapsed ? 'lg:w-[68px]' : 'lg:w-[252px]',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
      )}
      style={{ top: topOffset }}
    >
      <div
        className={cn(
          'shrink-0 items-center gap-1 px-3.5',
          showCollapseButton ? 'flex h-0 lg:h-16 lg:justify-end' : 'hidden',
          showCollapseButton && collapsed ? 'lg:justify-center lg:px-2' : undefined,
        )}
      >
        {showCollapseButton && (
          <Button
            type="text"
            size="small"
            className="hidden shrink-0 lg:inline-flex"
            aria-label={t(collapsed ? 'nav.expand' : 'nav.collapse')}
            title={t(collapsed ? 'nav.expand' : 'nav.collapse')}
            icon={collapsed ? <PanelLeft size={16} /> : <PanelLeftClose size={16} />}
            onClick={onToggleCollapse}
          />
        )}
      </div>

      <nav className={cn('flex flex-1 flex-col overflow-y-auto px-1.5 py-3', collapsed && 'lg:px-1')}>
        <div className="flex-1" aria-hidden="true" />
        <div className="w-full">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mt-5 first:mt-0">
              <p
                className={cn(
                  'mb-1 px-2 font-mono text-[0.5625rem] font-medium uppercase tracking-[0.18em] text-rasoi-ink/30 dark:text-white/25',
                  collapsed && 'lg:hidden',
                )}
              >
                {t(group.label)}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        onClick={onCloseMobile}
                        title={collapsed ? t(item.label) : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex h-8 items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors',
                            collapsed && 'lg:justify-center lg:px-0',
                            isActive
                              ? 'bg-rasoi-primary/[0.09] text-rasoi-primary hover:bg-rasoi-primary/[0.09] hover:text-rasoi-primary active:bg-rasoi-primary/[0.12] active:text-rasoi-primary dark:bg-rasoi-primary/15 dark:text-rasoi-accent dark:hover:bg-rasoi-primary/15 dark:hover:text-rasoi-accent dark:active:bg-rasoi-primary/20 dark:active:text-rasoi-accent'
                              : 'text-rasoi-ink/60 hover:bg-rasoi-ink/[0.04] hover:text-rasoi-ink active:bg-rasoi-ink/[0.06] dark:text-white/50 dark:hover:bg-white/[0.05] dark:hover:text-white/80 dark:active:bg-white/[0.07]',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-rasoi-primary dark:bg-rasoi-accent" />
                            )}
                            {item.path === '/favourites' && favouriteCount > 0 ? (
                              <Heart size={16} className="shrink-0 fill-red-500 text-red-500" />
                            ) : (
                              <Icon size={16} className="shrink-0" />
                            )}
                            <span className={cn('min-w-0 flex-1 truncate', collapsed && 'lg:hidden')}>
                              {t(item.label)}
                            </span>
                            {item.path === '/recipes' && recipeCount > 0 && (
                              <span
                                className={cn(
                                  'rounded-full bg-rasoi-ink/[0.06] px-1.5 py-0.5 font-mono text-[0.5625rem] tabular-nums text-rasoi-ink/45 dark:bg-white/[0.07] dark:text-white/40',
                                  collapsed && 'lg:hidden',
                                )}
                              >
                                {recipeCount}
                              </span>
                            )}
                            {item.path === '/collections' && collectionCount > 0 && (
                              <span
                                className={cn(
                                  'rounded-full bg-rasoi-ink/[0.06] px-1.5 py-0.5 font-mono text-[0.5625rem] tabular-nums text-rasoi-ink/45 dark:bg-white/[0.07] dark:text-white/40',
                                  collapsed && 'lg:hidden',
                                )}
                              >
                                {collectionCount}
                              </span>
                            )}
                            {item.path === '/favourites' && favouriteCount > 0 && (
                              <span
                                className={cn(
                                  'rounded-full bg-rasoi-ink/[0.06] px-1.5 py-0.5 font-mono text-[0.5625rem] tabular-nums text-rasoi-ink/45 dark:bg-white/[0.07] dark:text-white/40',
                                  collapsed && 'lg:hidden',
                                )}
                              >
                                {favouriteCount}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex-1" aria-hidden="true" />
      </nav>
    </aside>
  );
}
