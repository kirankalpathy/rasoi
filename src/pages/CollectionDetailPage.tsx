import { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Button, Checkbox, Empty, Form, Input, Modal } from 'antd';
import { Archive, BookPlus, Heart, HeartCrack, LibraryBig, Plus, Search } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import EditButton from '../components/common/EditButton';
import DeleteButton from '../components/common/DeleteButton';
import IconButton from '../components/common/IconButton';
import RecipeCollection from '../components/recipes/RecipeCollection';
import RecipeImagePlaceholder from '../components/common/RecipeImagePlaceholder';
import RecipeTags from '../components/recipes/RecipeTags';
import FoodLabelIndicator, { dietaryCategoryToFoodLabel } from '../components/common/FoodLabelIndicator';
import { useI18n } from '../i18n';
import { useToast } from '../components/common/toast/ToastProvider';
import { useCookModeSettings } from '../context/CookModeSettingsContext';
import { subscribeDb } from '../services/dbEvents';
import { addRecipesToCollection, deleteCollection, getCollection, removeRecipeFromCollection, updateCollection } from '../services/collections';
import { exportCollectionAsYaml } from '../services/backup';
import { loadRecipes, toggleFavourite } from '../services/recipes';
import type { Collection } from '../types/collection';
import type { Recipe } from '../types/recipe';

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { modal } = App.useApp();
  const { toast } = useToast();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm] = Form.useForm<{ name: string; description?: string }>();
  const { settings: cookSettings } = useCookModeSettings();
  const vegOnly = !!cookSettings.vegOnly;

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [c, allRecipes] = await Promise.all([getCollection(id), loadRecipes()]);
      setCollection(c);
      setRecipes(allRecipes);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

  const collectionRecipes = useMemo(() => {
    if (!collection) return [];
    const byId = new Map(recipes.map((r) => [r.id, r]));
    return collection.recipeIds.map((rid) => byId.get(rid)).filter((r): r is Recipe => !!r);
  }, [collection, recipes]);

  const availableToAdd = useMemo(() => {
    if (!collection) return [];
    const inCollection = new Set(collection.recipeIds);
    const q = addSearch.trim().toLowerCase();
    return recipes.filter((r) => {
      if (inCollection.has(r.id)) return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.cuisine.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [collection, recipes, addSearch]);

  const handleAdd = async () => {
    if (!collection || selectedToAdd.length === 0) return;
    try {
      await addRecipesToCollection(collection.id, selectedToAdd);
      toast.success(t('collections.recipesAdded'));
      setSelectedToAdd([]);
      setAddSearch('');
      setAddOpen(false);
      void refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('collections.addFailed', { name: collection.name }));
    }
  };

  const handleRemove = (recipe: Recipe) => {
    if (!collection) return;
    modal.confirm({
      title: t('collections.removeRecipeTitle'),
      content: t('collections.removeRecipeConfirm', { recipe: recipe.name, collection: collection.name }),
      okText: t('collections.remove'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await removeRecipeFromCollection(collection.id, recipe.id);
          toast.success(t('collections.recipeRemoved', { recipe: recipe.name, collection: collection.name }));
          void refresh();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : t('collections.removeFailed', { recipe: recipe.name, collection: collection.name }));
        }
      },
    });
  };

  const handleReorder = async (sourceId: string, targetId: string) => {
    if (!collection || !sourceId || sourceId === targetId) return;
    const ids = [...collection.recipeIds];
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, sourceId);
    // optimistic update
    setCollection({ ...collection, recipeIds: ids });
    try {
      await updateCollection(collection.id, { name: collection.name, description: collection.description, recipeIds: ids, favourite: collection.favourite });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('collections.saveFailed', { name: collection.name }));
      void refresh();
    }
  };

  const handleToggleFavourite = async (recipe: Recipe) => {
    try {
      const updated = await toggleFavourite(recipe.id);
      if (updated) {
        toast.neutral(updated.favourite ? <>{updated.name} is now a favourite!</> : <>{updated.name} is removed from your favourites</>, {
          icon: updated.favourite ? <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> : <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" />,
        });
      }
      void refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update favourite.');
    }
  };

  const openEdit = () => {
    if (!collection) return;
    editForm.setFieldsValue({ name: collection.name, description: collection.description ?? '' });
    setEditOpen(true);
  };

  const handleEditSave = async () => {
    if (!collection) return;
    try {
      const vals = await editForm.validateFields();
      setEditSaving(true);
      await updateCollection(collection.id, { name: vals.name.trim(), description: vals.description?.trim() ?? '', recipeIds: collection.recipeIds, favourite: collection.favourite });
      toast.success(t('collections.updated', { name: vals.name.trim() }));
      setEditOpen(false);
      void refresh();
    } catch (e) {
      if (e && typeof e === 'object' && 'errorFields' in e) return;
      toast.error(e instanceof Error ? e.message : t('collections.saveFailed', { name: collection.name }));
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteCollection = () => {
    if (!collection) return;
    modal.confirm({
      title: t('collections.deleteTitle'),
      content: (
        <span>
          {t('collections.deleteConfirm', { name: collection.name }).split('<br/>').map((part, i, arr) => (
            <span key={i}>{part}{i < arr.length - 1 ? <br /> : null}</span>
          ))}
        </span>
      ),
      okText: t('common.delete'),
      okButtonProps: { danger: true },
      cancelText: t('common.cancel'),
      centered: true,
      onOk: async () => {
        try {
          await deleteCollection(collection.id);
          toast.success(t('collections.deleted', { name: collection.name }));
          navigate('/collections');
        } catch (e) {
          toast.error(e instanceof Error ? e.message : t('collections.deleteFailed', { name: collection.name }));
        }
      },
    });
  };

  if (!loading && !collection) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow={t('nav.collections')} title={t('collections.notFound', { collection: id ?? 'Collection' })} />
        <Button onClick={() => navigate('/collections')}>{t('collections.backToCollections')}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.collections')}
        title={collection?.name ?? '...'}
        description={collection?.description || t('collections.noDescription')}
        actions={(
          <div className="flex items-center gap-2">
            <Button type="primary" icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>
              {t('collections.addRecipesToCollection')}
            </Button>
            <EditButton type="default" size="middle" iconSize={16} onClick={openEdit} />
            <IconButton icon={<Archive size={16} />} tooltip="Backup (YAML)" ariaLabel="Backup collection" onClick={() => { if (!collection) return; void exportCollectionAsYaml(collection, collectionRecipes).then((saved)=>{ if(saved) toast.success('Collection backup exported.'); }).catch((e)=>toast.error(e instanceof Error ? e.message : 'Failed to export backup.')); }} />
            <DeleteButton type="default" size="middle" iconSize={16} onClick={handleDeleteCollection} />
          </div>
        )}
      />

      {collectionRecipes.length === 0 && !loading ? (
        <div className="rasoi-card p-10">
          <Empty
            image={<LibraryBig size={42} className="mx-auto text-rasoi-ink/25 dark:text-white/25" />}
            description={
              <div>
                <p className="text-sm font-medium text-rasoi-role-text">{t('collections.emptyTitle', { name: collection?.name ?? '' })}</p>
                <p className="mt-1 text-sm text-rasoi-ink/55 dark:text-white/50">{t('collections.emptyDescription', { name: collection?.name ?? '' })}</p>
              </div>
            }
          >
            <Button type="primary" icon={<BookPlus size={16} />} onClick={() => setAddOpen(true)}>{t('collections.addRecipesToCollection')}</Button>
          </Empty>
        </div>
      ) : (
        <RecipeCollection
          recipes={collectionRecipes}
          loading={loading}
          storageKey={`rasoi:collection:${id}:view`}
          emptyTitle={t('collections.emptyTitle', { name: collection?.name ?? '' })}
          emptyDescription={t('collections.emptyDescription', { name: collection?.name ?? '' })}
          onOpen={(r) => navigate(`/recipes/${r.id}`)}
          onToggleFavourite={(r) => void handleToggleFavourite(r)}
          onRemove={(r) => handleRemove(r)}
          onReorder={(src, target) => void handleReorder(src, target)}
          defaultSortBy="manual"
        />
      )}

      <Modal
        open={addOpen}
        title={t('collections.addRecipes')}
        onCancel={() => { setAddOpen(false); setSelectedToAdd([]); setAddSearch(''); }}
        onOk={handleAdd}
        okText={selectedToAdd.length === 1 ? 'Add 1 Recipe' : `Add ${selectedToAdd.length} Recipes`}
        okButtonProps={{ disabled: selectedToAdd.length === 0 }}
        cancelText={t('common.cancel')}
        centered
        destroyOnClose
      >
        <div className="space-y-3">
          <Input allowClear prefix={<Search size={14} />} placeholder={t('collections.searchRecipes')} value={addSearch} onChange={(e) => setAddSearch(e.target.value)} />
          <div className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {availableToAdd.length === 0 ? (
              <p className="py-6 text-center text-sm text-rasoi-ink/50 dark:text-white/45">{t('collections.noRecipesToAdd')}</p>
            ) : availableToAdd.map((r) => {
              const selected = selectedToAdd.includes(r.id);
              const foodLabel = dietaryCategoryToFoodLabel(r.dietaryCategory);
              const vegBlocked = vegOnly && foodLabel !== 'veg';
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={vegBlocked}
                  onClick={() => !vegBlocked && setSelectedToAdd((prev) => selected ? prev.filter((x) => x !== r.id) : [...prev, r.id])}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${vegBlocked ? 'cursor-not-allowed border-rasoi-ink/10 opacity-45 dark:border-white/10' : selected ? 'border-rasoi-primary bg-rasoi-primary/[0.06]' : 'border-rasoi-ink/10 hover:border-rasoi-primary/30 dark:border-white/10'}`}
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-rasoi-ink/5 dark:bg-white/5">
                    {r.imageDataUrl ? <img draggable={false} src={r.imageDataUrl} alt="" className="h-full w-full object-cover" /> : <RecipeImagePlaceholder iconSize={20} name={r.name} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      {foodLabel ? <FoodLabelIndicator state={foodLabel} size={14} /> : null}
                      <p className="truncate text-sm font-medium text-rasoi-role-text">{r.name}</p>
                    </div>
                    <RecipeTags recipe={r} size="sm" className="mt-1 flex flex-wrap items-center gap-1" />
                  </div>
                  <Checkbox checked={selected} disabled={vegBlocked} className="pointer-events-none" />
                </button>
              );
            })}
          </div>
        </div>
      </Modal>

      <Modal
        open={editOpen}
        title={t('collections.edit')}
        onCancel={() => setEditOpen(false)}
        onOk={() => void handleEditSave()}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        confirmLoading={editSaving}
        centered
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" className="mt-4">
          <Form.Item name="name" label={t('collections.name')} rules={[{ required: true, message: t('collections.nameRequired') }]}>
            <Input maxLength={80} />
          </Form.Item>
          <Form.Item name="description" label={t('collections.description')}>
            <Input.TextArea rows={3} maxLength={240} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
