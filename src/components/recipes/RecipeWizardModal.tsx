import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Form, Input, Modal, Select, Steps, Tag, Upload } from 'antd';
import { Plus, Upload as UploadIcon, UtensilsCrossed, X } from 'lucide-react';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DEFAULT_CUISINES, SKILL_LEVEL_OPTIONS } from '../../config/recipeConfig';
import { useI18n } from '../../i18n';
import { useToast } from '../common/toast/ToastProvider';
import { addCuisine, createRecipe, deleteCuisineAndReassign, loadCuisines, loadRecipes, updateRecipe } from '../../services/recipes';
import { Course, DietaryCategory, SkillLevel, type Recipe, type RecipeInput } from '../../types/recipe';

interface RecipeWizardModalProps {
  open: boolean;
  recipe?: Recipe | null;
  onClose: () => void;
  onSaved: (recipe: Recipe) => void;
}

interface FormValues {
  name: string;
  cuisine?: string;
  course: Course;
  skillLevel: SkillLevel;
  dietaryCategory: DietaryCategory;
}

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function RecipeWizardModal({ open, recipe, onClose, onSaved }: RecipeWizardModalProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [form] = Form.useForm<FormValues>();
  const [currentStep, setCurrentStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [recentCuisines, setRecentCuisines] = useState<string[]>([]);
  const [cuisineSearch, setCuisineSearch] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const pendingCuisineAddRef = useRef<string | null>(null);
  const protectedCuisineRef = useRef<string | null>(null);

  const isEdit = !!recipe;

  useEffect(() => {
    if (!open) return;
    setCurrentStep(0);
    setCuisineSearch('');
    setImageDataUrl(recipe?.imageDataUrl);
    form.setFieldsValue({
      name: recipe?.name ?? '',
      cuisine: recipe?.cuisine || undefined,
      course: recipe?.course ?? Course.Other,
      skillLevel: recipe?.skillLevel ?? SkillLevel.Beginner,
      dietaryCategory: recipe?.dietaryCategory ?? DietaryCategory.Other,
    });
    void Promise.all([loadCuisines(), loadRecipes()]).then(([allCuisines, recipes]) => {
      setCuisines(allCuisines);
      const seen = new Set<string>();
      const recent: string[] = [];
      for (const r of recipes) {
        const c = r.cuisine?.trim();
        if (!c) continue;
        const key = c.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        recent.push(c);
        if (recent.length >= 3) break;
      }
      setRecentCuisines(recent);
    });
  }, [open, recipe, form]);

  const steps = useMemo(() => [
    { title: t('recipes.form.step.overview') },
  ], [t]);

  const refreshCuisines = async () => {
    const [allCuisines, recipes] = await Promise.all([loadCuisines(), loadRecipes()]);
    setCuisines(allCuisines);
    const seen = new Set<string>();
    const recent: string[] = [];
    for (const r of recipes) {
      const c = r.cuisine?.trim();
      if (!c) continue;
      const key = c.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      recent.push(c);
      if (recent.length >= 3) break;
    }
    setRecentCuisines(recent);
  };

  const handleDeleteCuisine = async (name: string) => {
    await deleteCuisineAndReassign(name);
    const current = form.getFieldValue('cuisine');
    if (typeof current === 'string' && current.trim().toLowerCase() === name.trim().toLowerCase()) {
      form.setFieldValue('cuisine', 'Other');
    }
    await refreshCuisines();
  };

  const cuisineOptions = useMemo(() => {
    const q = cuisineSearch.trim().toLowerCase();
    const matches = (c: string) => !q || c.toLowerCase().includes(q);
    const recentSet = new Set(recentCuisines.map((c) => c.toLowerCase()));
    const recent = recentCuisines.filter((c) => matches(c));
    const available = cuisines
      .filter((c) => !recentSet.has(c.toLowerCase()))
      .filter(matches)
      .sort((a, b) => {
        const aOther = a.toLowerCase() === 'other';
        const bOther = b.toLowerCase() === 'other';
        if (aOther && !bOther) return 1;
        if (!aOther && bOther) return -1;
        return a.localeCompare(b);
      });

    const hasAnyMatch = recent.length > 0 || available.length > 0;
    const showAdd = q.length > 0 && !cuisines.some((c) => c.toLowerCase() === q);

    const renderCuisineLabel = (c: string) => {
      const meta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === c.toLowerCase());
      const Icon = meta?.icon ?? CUSTOM_CUISINE_ICON;
      const color = meta?.color ?? CUSTOM_CUISINE_COLOR;
      const isCustom = !DEFAULT_CUISINES.some((d) => d.toLowerCase() === c.toLowerCase());
      return (
        <span className="flex w-full items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-2">
            <Icon size={14} style={{ color }} className="shrink-0" />
            <span className="min-w-0 truncate">{c}</span>
          </span>
          {isCustom && (
            <button
              type="button"
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-red-500 hover:bg-red-500/10"
              aria-label={`Delete ${c}`}
              onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); void handleDeleteCuisine(c); }}
            >
              <X size={12} />
            </button>
          )}
        </span>
      );
    };

    const groups: Array<{ label: ReactNode; options: Array<{ value: string; label: ReactNode; displayLabel?: string }> }> = [];
    if (recent.length > 0) {
      groups.push({ label: 'Recently Used', options: recent.map((c) => ({ value: c, label: renderCuisineLabel(c), displayLabel: c })) });
    }
    if (available.length > 0) {
      groups.push({ label: 'Available Cuisines', options: available.map((c) => ({ value: c, label: renderCuisineLabel(c), displayLabel: c })) });
    }

    if (showAdd) {
      const addOption = {
        value: `__add__:${cuisineSearch.trim()}`,
        displayLabel: cuisineSearch.trim(),
        label: (
          <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rasoi-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rasoi-primary/90 dark:bg-rasoi-accent dark:text-rasoi-ink dark:hover:bg-rasoi-accent/90">
            <Plus size={14} />
            <span>{cuisineSearch.trim()}</span>
          </span>
        ),
      };
      if (hasAnyMatch) {
        groups.push({ label: ' ', options: [addOption] });
      } else {
        return [{ label: ' ', options: [addOption] }];
      }
    }
    return groups;
  }, [cuisines, recentCuisines, cuisineSearch, handleDeleteCuisine]);

  const onCuisineChange = async (value: string) => {
    if (value.startsWith('__add__:')) {
      const name = value.slice('__add__:'.length).trim();
      if (!name) return;
      pendingCuisineAddRef.current = name.toLowerCase();
      protectedCuisineRef.current = name;
      // Optimistically add so the Select can match the value immediately.
      setCuisines((prev) => (prev.some((c) => c.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name]));
      form.setFieldsValue({ cuisine: name });
      setCuisineSearch('');
      try {
        const next = await addCuisine(name);
        setCuisines(next);
        form.setFieldsValue({ cuisine: name });
      } finally {
        window.setTimeout(() => { pendingCuisineAddRef.current = null; }, 500);
      }
      return;
    }
    if (pendingCuisineAddRef.current) {
      return;
    }
    if (protectedCuisineRef.current && value !== protectedCuisineRef.current) {
      // Prevent Select from overriding a just-created cuisine with a stale/default value.
      if (value === 'Other' || !value) {
        form.setFieldsValue({ cuisine: protectedCuisineRef.current });
        return;
      }
      protectedCuisineRef.current = null;
    } else if (protectedCuisineRef.current && value === protectedCuisineRef.current) {
      protectedCuisineRef.current = null;
    }
    form.setFieldsValue({ cuisine: value });
    setCuisineSearch('');
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const input: RecipeInput = {
        name: values.name.trim(),
        cuisine: values.cuisine?.trim() ?? '',
        course: values.course,
        skillLevel: values.skillLevel,
        dietaryCategory: values.dietaryCategory,
        imageDataUrl,
        favourite: recipe?.favourite ?? false,
        servings: recipe?.servings ?? 1,
        prepTimeMinutes: recipe?.prepTimeMinutes ?? 0,
        cookTimeMinutes: recipe?.cookTimeMinutes ?? 0,
        ingredients: recipe?.ingredients ?? [],
        steps: recipe?.steps ?? [],
        servedWith: recipe?.servedWith ?? [],
        tags: recipe?.tags ?? [],
        alsoKnownAs: recipe?.alsoKnownAs ?? [],
      };
      const saved = isEdit && recipe ? await updateRecipe(recipe.id, input) : await createRecipe(input);
      if (saved) onSaved(saved);
    } catch {
      // validation errors shown by form
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? t('recipes.edit') : t('recipes.add')}
      onCancel={onClose}
      footer={null}
      width={720}
      destroyOnClose
      styles={{ body: { overflow: 'visible' } }}
    >
      <div className="mb-5">
        <Steps current={currentStep} size="small" items={steps} />
      </div>

      <Form<FormValues> form={form} layout="vertical" requiredMark={false}>
        {currentStep === 0 && (
          <div className="space-y-1">
            <div className="mb-4">
              <Upload
                accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                showUploadList={false}
                className="block w-full [&_.ant-upload]:!block [&_.ant-upload]:!w-full [&_.ant-upload-select]:!block [&_.ant-upload-select]:!w-full"
                beforeUpload={async (file) => {
                  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
                  const name = file.name.toLowerCase();
                  const extOk = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].some((ext) => name.endsWith(ext));
                  if (!allowed.includes(file.type) && !extOk) {
                    toast.error(t('recipes.imageUnsupported'));
                    return Upload.LIST_IGNORE;
                  }
                  if (file.size > 1024 * 1024) {
                    toast.error(t('recipes.imageTooLarge'));
                    return Upload.LIST_IGNORE;
                  }
                  try {
                    const dataUrl = await toDataUrl(file);
                    setImageDataUrl(dataUrl);
                  } catch {
                    toast.error(t('recipes.imageError'));
                  }
                  return Upload.LIST_IGNORE;
                }}
              >
                <div className={imageDataUrl
                  ? 'group relative flex h-44 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-rasoi-ink/10 bg-rasoi-ink/[0.04] dark:border-white/10 dark:bg-white/[0.04]'
                  : 'group relative flex h-44 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-rasoi-ink/15 bg-rasoi-ink/[0.02] transition-colors hover:border-rasoi-primary/40 hover:bg-rasoi-primary/[0.03] dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-rasoi-accent/40 dark:hover:bg-rasoi-accent/[0.04]'
                }>
                  {imageDataUrl ? (
                    <img draggable={false} src={imageDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-rasoi-ink/10 dark:text-white/10">
                      <UtensilsCrossed size={64} />
                    </div>
                  )}
                  <div className={imageDataUrl ? 'absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20' : 'relative z-10 flex items-center justify-center'}>
                    <Button
                      icon={<UploadIcon size={14} />}
                      className={imageDataUrl ? 'opacity-0 shadow-sm transition-opacity group-hover:opacity-100' : ''}
                    >
                      {imageDataUrl ? t('recipes.form.image.change', { defaultValue: 'Change Image' }) : t('recipes.form.image.upload')}
                    </Button>
                  </div>
                  {imageDataUrl && (
                    <button
                      type="button"
                      className="absolute right-2 top-2 z-20 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/45 text-white transition-colors hover:bg-black/60"
                      aria-label={t('recipes.form.image.remove')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setImageDataUrl(undefined);
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </Upload>
            </div>

            <Form.Item
              name="name"
              label={t('recipes.form.name')}
              rules={[{ required: true, message: t('recipes.form.validation.name') }]}
            >
              <Input placeholder={t('recipes.form.name.placeholder')} />
            </Form.Item>

            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item
                name="cuisine"
                label={t('recipes.form.cuisine')}
                rules={[{ required: true, message: t('recipes.form.validation.cuisine') }]}
              >
                <Select
                  showSearch
                  placeholder={t('recipes.form.cuisine.placeholder')}
                  options={cuisineOptions}
                  searchValue={cuisineSearch}
                  onSearch={setCuisineSearch}
                  onChange={(v) => void onCuisineChange(v)}
                  onOpenChange={(open) => { if (!open) setCuisineSearch(''); }}
                  filterOption={() => true}
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                />
              </Form.Item>
              <Form.Item
                name="course"
                label={t('recipes.form.course')}
                rules={[{ required: true, message: t('recipes.form.validation.course') }]}
              >
                <Select
                  showSearch
                  placeholder={t('recipes.form.course.placeholder')}
                  optionLabelProp="label"
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  filterOption={(input, option) => {
                    const opt = COURSE_OPTIONS.find((o) => o.value === option?.value);
                    return (opt?.label ?? '').toLowerCase().includes(input.toLowerCase());
                  }}
                  options={COURSE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return {
                      value: opt.value,
                      label: (
                        <Tag color={opt.color} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                          <Icon size={12} />
                          <span>{opt.label}</span>
                        </Tag>
                      ),
                    };
                  })}
                  optionRender={(option) => {
                    const opt = COURSE_OPTIONS.find((o) => o.value === option.value);
                    if (!opt) return option.label;
                    const Icon = opt.icon;
                    return (
                      <Tag color={opt.color} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                        <Icon size={12} />
                        <span>{opt.label}</span>
                      </Tag>
                    );
                  }}
                />
              </Form.Item>
            </div>

            <Form.Item
              name="skillLevel"
              label={t('recipes.form.skillLevel')}
              rules={[{ required: true, message: t('recipes.form.validation.skillLevel') }]}
            >
                <Select
                  showSearch
                  placeholder={t('recipes.form.skillLevel.placeholder')}
                  optionLabelProp="label"
                  getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
                  filterOption={(input, option) => {
                    const opt = SKILL_LEVEL_OPTIONS.find((o) => o.value === option?.value);
                    return (opt?.label ?? '').toLowerCase().includes(input.toLowerCase());
                  }}
                  options={SKILL_LEVEL_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return {
                      value: opt.value,
                      label: (
                        <Tag color={opt.color} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                          <Icon size={12} />
                          <span>{opt.label}</span>
                        </Tag>
                      ),
                      title: opt.description,
                    };
                  })}
                  optionRender={(option) => {
                    const opt = SKILL_LEVEL_OPTIONS.find((o) => o.value === option.value);
                    if (!opt) return option.label;
                    const Icon = opt.icon;
                    return (
                      <div className="flex flex-col items-start gap-1 py-0.5">
                        <Tag color={opt.color} className="!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]">
                          <Icon size={12} />
                          <span>{opt.label}</span>
                        </Tag>
                        <div className="text-[0.625rem] leading-4 text-rasoi-ink/55 dark:text-white/50">{opt.description}</div>
                      </div>
                    );
                  }}
                />
              </Form.Item>
          </div>
        )}
      </Form>

      <div className="mt-6 flex items-center justify-end gap-2">
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="primary" loading={saving} onClick={() => void handleSave()}>
          {isEdit ? t('common.save') : t('common.create')}
        </Button>
      </div>
    </Modal>
  );
}
