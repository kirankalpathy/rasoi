import { Circle, Document, Ellipse, Image, Page, Path, StyleSheet, Svg, Text, View, pdf } from '@react-pdf/renderer';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement, type ComponentType } from 'react';
import type { Recipe } from '../types/recipe';
import { Course, DietaryCategory } from '../types/recipe';
import { COURSE_OPTIONS, DIETARY_CATEGORY_OPTIONS, MEASURE_OPTIONS, SKILL_LEVEL_OPTIONS, DEFAULT_CUISINE_OPTIONS, CUSTOM_CUISINE_ICON } from '../config/recipeConfig';
import { formatQuantity } from '../utils/quantity';
import { formatDurationMinutes } from '../utils/time';
import { sanitizeFileNamePart } from './pdfExportUtils';
import { dietaryCategoryToFoodLabel, type FoodLabelState } from '../components/common/FoodLabelIndicator';

type TagIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
type TagInfo = { text: string; iconDataUrl?: string | null; bg: string; border: string; color: string };

const styles = StyleSheet.create({
  page: { padding: 72, fontSize: 10, fontFamily: 'Helvetica', color: '#1C2A21', backgroundColor: '#FFFFFF' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
  titleCol: { flex: 1, paddingRight: 10 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: 700 },
  aka: { fontSize: 9, color: '#6B7280', marginBottom: 6 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  tagIcon: { width: 9, height: 9 },
  tagText: { fontSize: 7 },
  image: { width: 72, height: 72, borderRadius: 10, objectFit: 'cover', backgroundColor: '#F3F4F6' },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 14 },
  stat: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 8 },
  statLabel: { fontSize: 8, marginBottom: 4, fontWeight: 600 },
  statValue: { fontSize: 12, fontWeight: 700 },
  section: { marginTop: 8, marginBottom: 10, paddingTop: 2 },
  sectionTitle: { fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#1C2A21' },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#D9E0D9', paddingBottom: 4, marginBottom: 2 },
  thIndex: { width: 24, fontSize: 8, fontWeight: 700, color: '#6B7280' },
  thName: { flex: 1, fontSize: 8, fontWeight: 700, color: '#6B7280' },
  thQty: { width: 120, fontSize: 8, fontWeight: 700, color: '#6B7280' },
  row: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: '#EDF0ED' },
  tdIndex: { width: 24, fontSize: 9, color: '#8A948A' },
  tdNameWrap: { flex: 1, paddingRight: 8 },
  nameLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  star: { width: 10, height: 10, marginTop: 1 },
  tdName: { fontSize: 9, color: '#1C2A21', flex: 1 },
  optional: { fontSize: 8, color: '#15803D' },
  comment: { fontSize: 8, color: '#7A847A', marginTop: 2 },
  tdQty: { width: 120, fontSize: 9, color: '#3A4A3D' },
  step: { flexDirection: 'row', marginBottom: 6 },
  stepNum: { width: 28, fontSize: 9, fontWeight: 700, color: '#3A7D52' },
  stepText: { flex: 1, fontSize: 9, lineHeight: 1.4, color: '#1C2A21' },
  servedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  servedChip: { fontSize: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: '#FAF6F0', borderWidth: 1, borderColor: '#E2D8CC', color: '#54290C' },
  footer: { position: 'absolute', bottom: 30, left: 72, right: 72, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLeft: { fontSize: 8, color: '#8A948A', width: '33%', textAlign: 'left' },
  footerCenter: { fontSize: 8, color: '#8A948A', width: '34%', textAlign: 'center' },
  footerRightWrap: { width: '33%', flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  footerLogo: { width: 44, height: 14, objectFit: 'contain' },
  muted: { fontSize: 9, color: '#8A948A' },
});

function FoodLabelPdf({ state }: { state: FoodLabelState }) {
  const color = state === 'veg' ? '#0D8113' : state === 'egg' ? '#F2A900' : '#8E4527';
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path d="M1 1 H17 V17 H1 Z" stroke={color} strokeWidth={1.5} />
      {state === 'veg' ? <Circle cx="9" cy="9" r="5.2" fill={color} /> : null}
      {state === 'egg' ? <Ellipse cx="9" cy="9.2" rx="4.2" ry="5.2" fill={color} /> : null}
      {state === 'non' ? <Path d="M9 3 L15 14 H3 Z" fill={color} /> : null}
    </Svg>
  );
}

const ANTD_PRESET_HEX: Record<string, string> = {
  green: '#52C41A', lime: '#A0D911', gold: '#FAAD14', orange: '#FA8C16', blue: '#1677FF', cyan: '#13C2C2',
  volcano: '#FA541C', magenta: '#EB2F96', purple: '#722ED1', pink: '#EB2F96', geekblue: '#2F54EB', red: '#F5222D', default: '#8C8C8C',
};

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m || !m[1]) return [140, 140, 140];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}
function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function tint(color: string) {
  const base = hexToRgb(ANTD_PRESET_HEX[color] ?? color);
  return { bg: rgbToHex(mix(base, [255, 255, 255], 0.88)), border: rgbToHex(mix(base, [255, 255, 255], 0.55)), color: rgbToHex(mix(base, [0, 0, 0], 0.2)) };
}

async function renderIconDataUrl(icon: TagIcon, color: string): Promise<string | null> {
  try {
    const size = 64; // high-res to avoid blur in PDF
    const svg = renderToStaticMarkup(createElement(icon, { size, color, strokeWidth: 2 }));
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) { URL.revokeObjectURL(url); return null; }
    ctx.drawImage(img, 0, 0, size, size);
    URL.revokeObjectURL(url);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

async function getTags(recipe: Recipe): Promise<TagInfo[]> {
  const defs: Array<{ text: string; icon?: TagIcon; color: string }> = [];
  const diet = DIETARY_CATEGORY_OPTIONS.find((d) => d.value === recipe.dietaryCategory);
  if (diet && diet.value !== DietaryCategory.Other) defs.push({ text: diet.label, icon: diet.icon as TagIcon, color: diet.color });
  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  if (course && course.value !== Course.Other) defs.push({ text: course.label, icon: course.icon as TagIcon, color: course.color });
  if (recipe.cuisine) {
    const cuisineMeta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === recipe.cuisine.toLowerCase());
    defs.push({ text: recipe.cuisine, icon: (cuisineMeta?.icon ?? CUSTOM_CUISINE_ICON) as TagIcon, color: cuisineMeta?.color ?? 'default' });
  }
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  if (skill) defs.push({ text: skill.label, icon: skill.icon as TagIcon, color: skill.color });

  return Promise.all(defs.map(async (d) => {
    const c = tint(d.color);
    const iconDataUrl = d.icon ? await renderIconDataUrl(d.icon, c.color) : null;
    return { text: d.text, iconDataUrl, ...c };
  }));
}

function MarkdownPdfText({ text, style }: { text: string; style?: any }) {
  const lines = text.split('\n');
  const re = /(\*\*[^*]+\*\*|\+\+[^+]+\+\+|<u>[\s\S]+?<\/u>|\*[^*\n]+\*|_[^_\n]+_)/g;
  return (
    <View>
      {lines.map((line, lineIdx) => {
        const parts: any[] = [];
        let last = 0;
        let m: RegExpExecArray | null;
        let k = 0;
        re.lastIndex = 0;
        while ((m = re.exec(line)) !== null) {
          if (m.index > last) parts.push(<Text key={`t-${lineIdx}-${k++}`}>{line.slice(last, m.index)}</Text>);
          const token = m[0];
          if (token.startsWith('**') && token.endsWith('**')) {
            parts.push(<Text key={`b-${lineIdx}-${k++}`} style={{ fontWeight: 700 }}>{token.slice(2, -2)}</Text>);
          } else if (token.startsWith('++') && token.endsWith('++')) {
            parts.push(<Text key={`u-${lineIdx}-${k++}`} style={{ textDecoration: 'underline' }}>{token.slice(2, -2)}</Text>);
          } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
            parts.push(<Text key={`u2-${lineIdx}-${k++}`} style={{ textDecoration: 'underline' }}>{token.slice(3, -4)}</Text>);
          } else if ((token.startsWith('*') && token.endsWith('*')) || (token.startsWith('_') && token.endsWith('_'))) {
            parts.push(<Text key={`i-${lineIdx}-${k++}`} style={{ fontStyle: 'italic' }}>{token.slice(1, -1)}</Text>);
          } else {
            parts.push(<Text key={`p-${lineIdx}-${k++}`}>{token}</Text>);
          }
          last = m.index + token.length;
        }
        if (last < line.length) parts.push(<Text key={`r-${lineIdx}-${k++}`}>{line.slice(last)}</Text>);
        if (parts.length === 0) parts.push(<Text key={`e-${lineIdx}`}> </Text>);
        return <Text key={lineIdx} style={style}>{parts}</Text>;
      })}
    </View>
  );
}

function StarIcon() {
  return (
    <Svg width={10} height={10} viewBox="0 0 24 24">
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#D97706" />
    </Svg>
  );
}

const STAT_TINTS = {
  sky: { bg: '#F0F8FF', border: '#BFDBFE', label: '#0369A1', value: '#0C4A6E' },
  emerald: { bg: '#ECFDF5', border: '#A7F3D0', label: '#047857', value: '#064E3B' },
  orange: { bg: '#FFF7ED', border: '#FED7AA', label: '#C2410C', value: '#7C2D12' },
  violet: { bg: '#F5F3FF', border: '#DDD6FE', label: '#6D28D9', value: '#4C1D95' },
} as const;

function StatCardPdf({ label, value, tint }: { label: string; value: string; tint: keyof typeof STAT_TINTS }) {
  const c = STAT_TINTS[tint];
  return (
    <View style={[styles.stat, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.statLabel, { color: c.label }]}>{label}</Text>
      <Text style={[styles.statValue, { color: c.value }]}>{value}</Text>
    </View>
  );
}

function RecipePdfDocument({ recipe, tags, logoDataUrl }: { recipe: Recipe; tags: TagInfo[]; logoDataUrl?: string | null }) {
  const aka = (recipe.alsoKnownAs ?? []).map((n) => n.trim()).filter(Boolean);
  const ingredients = recipe.ingredients ?? [];
  const steps = recipe.steps ?? [];
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);

  let stepNum = 0;
  let subNum = 0;

  return (
    <Document title={recipe.name || 'Recipe'} author="Rasoi" creator="Rasoi" producer="Rasoi">
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.titleRow}>
          <View style={styles.titleCol}>
            <View style={styles.titleLine}>
              {foodLabel ? <FoodLabelPdf state={foodLabel} /> : null}
              <Text style={styles.title}>{recipe.name || 'Recipe'}</Text>
            </View>
            {aka.length > 0 ? <Text style={styles.aka}>{aka.join(' \u2022 ')}</Text> : null}
            {tags.length > 0 ? (
              <View style={styles.tagsRow}>
                {tags.map((tag) => (
                  <View key={tag.text} style={[styles.tag, { backgroundColor: tag.bg, borderColor: tag.border }]}>
                    {tag.iconDataUrl ? <Image src={tag.iconDataUrl} style={styles.tagIcon} /> : null}
                    <Text style={[styles.tagText, { color: tag.color }]}>{tag.text}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          {recipe.imageDataUrl ? <Image src={recipe.imageDataUrl} style={styles.image} /> : null}
        </View>

        <View style={styles.statsRow}>
          <StatCardPdf label="Servings" value={String(recipe.servings ?? '—')} tint="sky" />
          <StatCardPdf label="Ingredients" value={String(ingredients.length)} tint="sky" />
          <StatCardPdf label="Prep Time" value={formatDurationMinutes(recipe.prepTimeMinutes)} tint="emerald" />
          <StatCardPdf label="Cooking Time" value={formatDurationMinutes(recipe.cookTimeMinutes)} tint="orange" />
          <StatCardPdf label="Ready In" value={formatDurationMinutes(recipe.prepTimeMinutes + recipe.cookTimeMinutes)} tint="violet" />
        </View>

        <View style={styles.section} wrap>
          <Text style={styles.sectionTitle}>Ingredients ({ingredients.length})</Text>
          <View style={styles.tableHeader} wrap={false}>
            <Text style={styles.thIndex}>#</Text>
            <Text style={styles.thName}>Ingredient</Text>
            <Text style={styles.thQty}>Quantity</Text>
          </View>
          {ingredients.length === 0 ? <Text style={styles.muted}>No ingredients added yet.</Text> : ingredients.map((row, idx) => {
            const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure ?? '';
            const qty = formatQuantity(row.quantity);
            const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
            return (
              <View key={idx} style={styles.row} wrap={false}>
                <Text style={styles.tdIndex}>{String(idx + 1)}</Text>
                <View style={styles.tdNameWrap}>
                  <View style={styles.nameLine}>
                    {row.isMainIngredient ? <View style={styles.star}><StarIcon /></View> : null}
                    <Text style={styles.tdName}>{row.ingredient || '—'}{row.isOptional ? <Text style={styles.optional}> (optional)</Text> : null}</Text>
                  </View>
                  {row.comments?.trim() ? <Text style={styles.comment}>{row.comments.trim()}</Text> : null}
                </View>
                <Text style={styles.tdQty}>{qtyText || '—'}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.section} wrap>
          <Text style={styles.sectionTitle}>Method</Text>
          {steps.length === 0 ? <Text style={styles.muted}>No steps added yet.</Text> : steps.map((step, idx) => {
            if (step.level === 0) { stepNum += 1; subNum = 0; } else { subNum += 1; }
            const num = step.level === 0 ? String(stepNum) : `${stepNum}.${subNum}`;
            return (
              <View key={idx} style={{ ...styles.step, paddingLeft: step.level === 1 ? 14 : 0 }} wrap={false}>
                <Text style={styles.stepNum}>{num}.</Text>
                <View style={styles.stepText}>
                  <MarkdownPdfText text={step.instruction || '—'} style={{ fontSize: 9, lineHeight: 1.4, color: '#1C2A21' }} />
                </View>
              </View>
            );
          })}
        </View>

        {recipe.servedWith && recipe.servedWith.length > 0 ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Served With</Text>
            <View style={styles.servedRow}>
              {recipe.servedWith.map((item, idx) => <Text key={`${item.name}-${idx}`} style={styles.servedChip}>{item.name || '—'}</Text>)}
            </View>
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text style={styles.footerLeft}>{recipe.name || 'Recipe'}</Text>
          <Text style={styles.footerCenter} render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) => `Page ${pageNumber} of ${totalPages}`} />
          <View style={styles.footerRightWrap}>
            {logoDataUrl ? <Image src={logoDataUrl} style={styles.footerLogo} /> : <Text style={{ fontSize: 8, color: '#8A948A' }}>Rasoi</Text>}
          </View>
        </View>
      </Page>
    </Document>
  );
}

async function normalizeImageDataUrl(dataUrl?: string): Promise<string | undefined> {
  if (!dataUrl) return undefined;
  if (dataUrl.startsWith('data:image/png') || dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return dataUrl;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch('/rasoi-wordmark-color.svg');
    const svg = await res.text();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    const w = 400;
    const h = Math.max(100, Math.round((img.height / img.width) * w)) || 160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) { URL.revokeObjectURL(url); return null; }
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export async function downloadRecipePdfReact(recipe: Recipe): Promise<boolean> {
  const [tags, logoDataUrl] = await Promise.all([getTags(recipe), loadLogoDataUrl()]);
  const imageDataUrl = await normalizeImageDataUrl(recipe.imageDataUrl);
  const recipeForPdf = imageDataUrl ? { ...recipe, imageDataUrl } : recipe;
  const blob = await pdf(<RecipePdfDocument recipe={recipeForPdf} tags={tags} logoDataUrl={logoDataUrl} />).toBlob();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const defaultName = `${sanitizeFileNamePart(recipe.name || 'recipe')}.pdf`;
  const path = await save({
    title: 'Export recipe as PDF',
    defaultPath: defaultName,
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (!path) return false;
  await writeFile(path, bytes);
  return true;
}
