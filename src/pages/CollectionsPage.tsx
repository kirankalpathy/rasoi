import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, AutoComplete, Button, Empty, Form, Input, Modal, Pagination, Segmented, Select } from 'antd';
import { Archive, ArrowDownAZ, ArrowUpAZ, Heart, HeartCrack, LayoutGrid, LibraryBig, List, Plus, Search, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { useI18n } from '../i18n';
import { useToast } from '../components/common/toast/ToastProvider';
import { subscribeDb } from '../services/dbEvents';
import { createCollection, deleteCollection, loadCollections, toggleCollectionFavourite, updateCollection } from '../services/collections';
import { loadRecipes } from '../services/recipes';
import { exportCollectionsAsZip, importBackupFromFile } from '../services/backup';
import { applyCollectionOrder, getCollectionOrder, moveInCollectionOrder, setCollectionOrder } from '../utils/collectionOrder';
import type { Collection } from '../types/collection';
import type { Recipe } from '../types/recipe';
import CollectionCard from '../components/collections/CollectionCard';
import CollectionListItem from '../components/collections/CollectionListItem';
import { useViewMode } from '../hooks/useViewMode';
import { PAGE_SIZE_OPTIONS, usePageSize } from '../hooks/usePageSize';

interface CollectionFormValues {
  name: string;
  description?: string;
}

export default function CollectionsPage() {
  const { t } = useI18n();
  const { modal } = App.useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'manual' | 'name-asc' | 'name-desc'>('manual');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize();
  const [pageSizeInput, setPageSizeInput] = useState(String(pageSize));
  const [viewMode, setViewMode] = useViewMode();
  const [form] = Form.useForm<CollectionFormValues>();
  const collectionModalInitialRef = useRef('');

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const [c, r] = await Promise.all([loadCollections(), loadRecipes()]);
      setCollections(c);
      setRecipes(r);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return subscribeDb(() => { void refresh(); });
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = collections.filter((c) => {
      if (favOnly && !c.favourite) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === 'manual') {
      list = applyCollectionOrder(list, getCollectionOrder());
    } else {
      list = [...list].sort((a, b) => {
        const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        return sortBy === 'name-desc' ? -cmp : cmp;
      });
    }
    return list;
  }, [collections, search, favOnly, sortBy]);

  useEffect(() => { setPage(1); }, [search, favOnly, sortBy, pageSize]);
  useEffect(() => { setPageSizeInput(String(pageSize)); }, [pageSize]);

  const paged = useMemo(() => filtered.slice((page - 1) * pageSize, page * pageSize), [filtered, page, pageSize]);
  const canReorder = sortBy === 'manual' && !search.trim() && !favOnly;

  const commitPageSize = (raw: string) => {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) { setPageSizeInput(String(pageSize)); return; }
    const n = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(n) || n < 1) { setPageSizeInput(String(pageSize)); return; }
    const clamped = Math.min(96, n);
    setPageSize(clamped);
    setPageSizeInput(String(clamped));
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    const vals = { name: '', description: '' };
    form.setFieldsValue(vals);
    collectionModalInitialRef.current = JSON.stringify(vals);
    setModalOpen(true);
  };

  const openEdit = (collection: Collection) => {
    setEditing(collection);
    const vals = { name: collection.name, description: collection.description ?? '' };
    form.setFieldsValue(vals);
    collectionModalInitialRef.current = JSON.stringify(vals);
    setModalOpen(true);
  };

  const isCollectionModalDirty = () => {
    const vals = form.getFieldsValue();
    return JSON.stringify({ name: vals.name ?? '', description: vals.description ?? '' }) !== collectionModalInitialRef.current;
  };

  const closeCollectionModal = () => { setModalOpen(false); setEditing(null); form.resetFields(); };
  const requestCloseCollectionModal = () => {
    if (!isCollectionModalDirty()) { closeCollectionModal(); return; }
    modal.confirm({
      title: 'Unsaved changes',
      content: 'Are you sure you do not want to save the changes?',
      okText: 'Yes',
      cancelText: 'Cancel',
      centered: true,
      onOk: closeCollectionModal,
    });
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const input = {
        name: values.name.trim(),
        description: values.description?.trim() ?? '',
        recipeIds: editing ? editing.recipeIds : [],
        favourite: editing ? editing.favourite : false,
      };
      if (editing) {
        await updateCollection(editing.id, input);
        toast.success(t('collections.updated', { name: values.name.trim() }));
      } else {
        await createCollection(input);
        toast.success(t('collections.created', { name: values.name.trim() }));
      }
      collectionModalInitialRef.current = JSON.stringify({ name: values.name.trim(), description: values.description?.trim() ?? '' });
      closeCollectionModal();
      void refresh();
    } catch (e) {
      if (e && typeof e === 'object' && 'errorFields' in e) return;
      const name = String(form.getFieldValue('name') ?? '').trim();
      toast.error(e instanceof Error ? e.message : t('collections.saveFailed', { name }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (collection: Collection) => {
    modal.confirm({
      title: t('collections.deleteTitle'),
      content: (
        <span>
          {t('collections.deleteConfirm', { name: collection.name }).split('<br/>').map((part, i) => (
            <span key={i}>{part}{i === 0 ? <br /> : null}</span>
          ))}
        </span>
      ),
      okText: t('common.delete'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true },
      centered: true,
      onOk: async () => {
        try {
          await deleteCollection(collection.id);
          toast.success(t('collections.deleted', { name: collection.name }));
          void refresh();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : t('collections.deleteFailed', { name: collection.name }));
        }
      },
    });
  };

  const handleToggleFavourite = async (collection: Collection) => {
    try {
      const updated = await toggleCollectionFavourite(collection.id);
      if (updated) {
        toast.neutral(updated.favourite ? <>{updated.name} is now a favourite!</> : <>{updated.name} is removed from your favourites</>, {
          icon: updated.favourite ? <Heart size={18} className="shrink-0 fill-red-500 text-red-500" aria-hidden="true" /> : <HeartCrack size={18} className="shrink-0 text-amber-500" aria-hidden="true" />,
        });
      }
      void refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not update favourite.'); }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.group.library')}
        title={t('nav.collections')}
        description={t('collections.pageDescription')}
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Button icon={<Upload size={16} />} onClick={() => { void importBackupFromFile().then((r: { importedRecipes: number; importedCollections: number } | null) => { if (r) { toast.success(`Imported ${r.importedRecipes} recipe(s), ${r.importedCollections} collection(s).`); void refresh(); } }).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Import failed.')); }}>Import</Button>
            <Button icon={<Archive size={16} />} onClick={() => { void (async () => { try { const allRecipes = await loadRecipes(); const saved = await exportCollectionsAsZip(collections, allRecipes, 'rasoi-collections'); if (saved) toast.success('Collections backup exported.'); } catch (e) { toast.error(e instanceof Error ? e.message : 'Export failed.'); } })(); }}>Export all</Button>
            <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>{t('collections.new')}</Button>
          </div>
        )}
      />

      <div className="rasoi-card rasoi-slide-up p-3 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-rasoi-ink/55 dark:text-white/50">Filter</h2>
            <Segmented
              size="small"
              value={viewMode}
              onChange={(v) => setViewMode(v as 'grid' | 'list')}
              options={[
                { value: 'grid', icon: <LayoutGrid size={14} />, 'aria-label': 'Grid', tooltip: 'Grid view' } as any,
                { value: 'list', icon: <List size={14} />, 'aria-label': 'List', tooltip: 'List view' } as any,
              ]}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              allowClear
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('collections.searchPlaceholder')}
              prefix={<Search size={14} className="text-rasoi-ink/40 dark:text-white/35" />}
              className="sm:max-w-xs"
            />
            <Select
              value={favOnly ? 'fav' : 'all'}
              onChange={(v) => setFavOnly(v === 'fav')}
              className="sm:w-44"
              options={[
                { value: 'all', label: t('collections.all') },
                { value: 'fav', label: <span className="inline-flex items-center gap-2"><Heart size={14} className="text-red-500" />Favourites</span> },
              ]}
            />
            <Select
              value={sortBy}
              onChange={(v) => setSortBy(v)}
              className="sm:w-52"
              options={[
                { value: 'manual', label: <span className="inline-flex items-center gap-2"><List size={14} className="text-rasoi-ink/45 dark:text-white/45" />Custom Sort</span> },
                { value: 'name-asc', label: <span className="inline-flex items-center gap-2"><ArrowDownAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" />Name <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Ascending</span></span> },
                { value: 'name-desc', label: <span className="inline-flex items-center gap-2"><ArrowUpAZ size={14} className="text-rasoi-ink/45 dark:text-white/45" />Name <span className="text-[0.6875rem] text-rasoi-ink/45 dark:text-white/45">Descending</span></span> },
              ]}
            />
          </div>
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="rasoi-card p-10">
          <Empty
            image={<LibraryBig size={42} className="mx-auto text-rasoi-ink/25 dark:text-white/25" />}
            description={
              <div>
                <p className="text-sm font-medium text-rasoi-role-text">{collections.length === 0 ? t('collections.emptyTitlePage') : 'No matching collections'}</p>
                <p className="mt-1 text-sm text-rasoi-ink/55 dark:text-white/50">{collections.length === 0 ? t('collections.emptyDescriptionPage') : 'Try adjusting your search.'}</p>
              </div>
            }
          >
            {collections.length === 0 ? <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>{t('collections.new')}</Button> : null}
          </Empty>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {paged.map((collection, idx) => (
            <CollectionListItem
              key={collection.id}
              collection={collection}
              recipes={recipes}
              position={(page - 1) * pageSize + idx + 1}
              onOpen={(c) => navigate(`/collections/${c.id}`)}
              onEdit={openEdit}
              onDelete={handleDelete}
              onToggleFavourite={(c) => void handleToggleFavourite(c)}
              onMoveUp={canReorder ? () => { const prev = paged[idx - 1]; if (prev) { const next = moveInCollectionOrder(getCollectionOrder(), filtered.map((c) => c.id), collection.id, prev.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
              onMoveDown={canReorder ? () => { const nextI = paged[idx + 1]; if (nextI) { const next = moveInCollectionOrder(getCollectionOrder(), filtered.map((c) => c.id), collection.id, nextI.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
              disableMoveUp={idx === 0}
              disableMoveDown={idx === paged.length - 1}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          {paged.map((collection, idx) => (
            <div key={collection.id} className="flex w-full max-w-[340px] sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-2rem)/3)] [html.rasoi-sidebar-collapsed_&]:xl:w-[calc((100%-3rem)/4)]">
              <CollectionCard
                collection={collection}
                recipes={recipes}
                position={(page - 1) * pageSize + idx + 1}
                onOpen={(c) => navigate(`/collections/${c.id}`)}
                onEdit={openEdit}
                onDelete={handleDelete}
                onToggleFavourite={(c) => void handleToggleFavourite(c)}
                onMoveLeft={canReorder ? () => { const prev = paged[idx - 1]; if (prev) { const next = moveInCollectionOrder(getCollectionOrder(), filtered.map((c) => c.id), collection.id, prev.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                onMoveRight={canReorder ? () => { const nextI = paged[idx + 1]; if (nextI) { const next = moveInCollectionOrder(getCollectionOrder(), filtered.map((c) => c.id), collection.id, nextI.id); setCollectionOrder(next); setCollections((p) => applyCollectionOrder(p, next)); } } : undefined}
                disableMoveLeft={idx === 0}
                disableMoveRight={idx === paged.length - 1}
              />
            </div>
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <div className="flex justify-center pt-2">
          <Pagination
            current={page}
            pageSize={pageSize}
            total={filtered.length}
            showSizeChanger={false}
            align="center"
            onChange={(p) => setPage(p)}
            showTotal={(tCount, range) => (
              <>
                <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">
                  <AutoComplete
                    size="small"
                    value={pageSizeInput}
                    options={PAGE_SIZE_OPTIONS}
                    onSelect={(value) => commitPageSize(value)}
                    onChange={(value) => setPageSizeInput(value.replace(/[^\d]/g, ''))}
                    onBlur={() => commitPageSize(pageSizeInput)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitPageSize(pageSizeInput);
                        (e.currentTarget as HTMLElement).blur();
                      }
                    }}
                    style={{ width: 64 }}
                    popupMatchSelectWidth={64}
                    filterOption={(input, option) => (option?.value ?? '').includes(input)}
                  />
                  <span>{t('common.pagination.items')}</span>
                </span>
                <span className="text-[0.75rem] text-rasoi-ink/55 dark:text-white/50">
                  {tCount > 0 ? `${range[0]}-${range[1]} ${t('common.pagination.of')} ${tCount}` : `0 ${t('common.pagination.of')} ${tCount}`}
                </span>
              </>
            )}
          />
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? t('collections.edit') : t('collections.new')}
        onCancel={requestCloseCollectionModal}
        onOk={handleSave}
        okText={editing ? t('common.save') : t('common.create')}
        cancelText={t('common.cancel')}
        confirmLoading={saving}
        centered
        destroyOnClose
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item name="name" label={t('collections.name')} rules={[{ required: true, message: t('collections.nameRequired') }]}>
            <Input maxLength={80} placeholder={t('collections.namePlaceholder')} />
          </Form.Item>
          <Form.Item name="description" label={t('collections.description')}>
            <Input.TextArea rows={3} maxLength={240} placeholder={t('collections.descriptionPlaceholder')} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
