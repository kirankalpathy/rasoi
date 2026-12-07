import { useCallback, useEffect, useState } from 'react';
import { Button } from 'antd';
import { Archive, Heart, HeartCrack, Plus, Undo2, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import RecipeCollection from '../components/recipes/RecipeCollection';
import { useI18n } from '../i18n';
import { subscribeDb } from '../services/dbEvents';
import { deleteRecipe, loadRecipes, restoreRecipe, toggleFavourite } from '../services/recipes';
import { applyRecipeOrder, getRecipeOrder, moveInOrder, setRecipeOrder } from '../utils/recipeOrder';
import type { Recipe } from '../types/recipe';
import { useToast } from '../components/common/toast/ToastProvider';
import { exportRecipesAsZip, importBackupFromFile } from '../services/backup';

export default function RecipesPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await loadRecipes();
      const order = getRecipeOrder();
      setRecipes(applyRecipeOrder(data, order));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load recipes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

  const handleToggleFavourite = async (recipe: Recipe) => {
    try {
      const updated = await toggleFavourite(recipe.id);
      if (updated) {
        if (updated.favourite) {
          toast.neutral(<>{updated.name} is now a favourite!</>, { icon: <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> });
        } else {
          toast.neutral(<>{updated.name} is removed from your favourites</>, { icon: <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" /> });
        }
      }
      void refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update favourite.');
    }
  };

  const handleDelete = async (recipe: Recipe) => {
    try {
      await deleteRecipe(recipe.id);
      toast.success(t('recipes.deleted', { recipe: recipe.name }), {
        action: {
          label: t('common.undo'),
          icon: <Undo2 size={14} />,
          onClick: () => {
            void (async () => {
              try {
                await restoreRecipe(recipe);
                toast.success(t('recipes.restored', { recipe: recipe.name }));
                void refresh();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Could not restore recipe.');
              }
            })();
          },
        },
      });
      void refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete recipe.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.group.library')}
        title={t('recipes.title')}
        description={t('recipes.description')}
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Button icon={<Upload size={16} />} onClick={() => { void importBackupFromFile().then((r: { importedRecipes: number; importedCollections: number } | null) => { if (r) { toast.success(`Imported ${r.importedRecipes} recipe(s), ${r.importedCollections} collection(s).`); void refresh(); } }).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Import failed.')); }}>Import</Button>
            <Button icon={<Archive size={16} />} onClick={() => { void exportRecipesAsZip(recipes, 'rasoi-recipes').then((saved: boolean) => { if (saved) toast.success('Recipes backup exported.'); }).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Export failed.')); }}>Export all</Button>
            <Button type="primary" icon={<Plus size={16} />} onClick={() => navigate('/recipes/new')}>
              {t('recipes.add')}
            </Button>
          </div>
        )}
      />

      <RecipeCollection
        recipes={recipes}
        loading={loading}
        error={error}
        storageKey="rasoi:recipesViewState"
        emptyTitle={t('recipes.empty.title')}
        emptyDescription={t('recipes.empty.description')}
        emptyAction={(
          <Button type="primary" icon={<Plus size={16} />} onClick={() => navigate('/recipes/new')}>
            {t('recipes.add')}
          </Button>
        )}
        onOpen={(r) => navigate(`/recipes/${r.id}`)}
        onEdit={(r) => navigate(`/recipes/${r.id}/edit`)}
        onDelete={(r) => void handleDelete(r)}
        onToggleFavourite={(r) => void handleToggleFavourite(r)}
        defaultSortBy="manual"
        onReorder={(sourceId, targetId) => {
          const ids = recipes.map((r) => r.id);
          const nextOrder = moveInOrder(getRecipeOrder(), ids, sourceId, targetId);
          setRecipeOrder(nextOrder);
          setRecipes((prev) => applyRecipeOrder(prev, nextOrder));
        }}
      />
    </div>
  );
}
