import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement, type ComponentType } from 'react';
import type { Recipe } from '../types/recipe';
import { Course, DietaryCategory } from '../types/recipe';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, MEASURE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../config/recipeConfig';
import { drawRoundedRect, registerInterFont, sanitizeFileNamePart, type Rgb } from './pdfExportUtils';
import { dietaryCategoryToFoodLabel, type FoodLabelState } from '../components/common/FoodLabelIndicator';

type TagIcon = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
type TagInfo = { text: string; bg: Rgb; border: Rgb; textColor: Rgb; icon?: TagIcon; iconColor?: string };

const ANTD_PRESET_RGB: Record<string, Rgb> = {
  green: [82, 196, 26],
  lime: [160, 217, 17],
  gold: [250, 173, 20],
  orange: [250, 140, 22],
  blue: [22, 119, 255],
  cyan: [19, 194, 194],
  volcano: [250, 84, 28],
  magenta: [235, 47, 150],
  purple: [114, 46, 209],
  pink: [235, 47, 150],
  geekblue: [47, 84, 235],
  red: [245, 34, 45],
  default: [140, 140, 140],
};

const FOOD_LABEL_COLORS: Record<FoodLabelState, Rgb> = {
  veg: [13, 129, 19],
  egg: [242, 169, 0],
  non: [142, 69, 39],
};

function presetToRgb(color: string): Rgb {
  if (color.startsWith('#')) return hexToRgb(color);
  return ANTD_PRESET_RGB[color] ?? ANTD_PRESET_RGB.default!;
}

function hexToRgb(hex: string): Rgb {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return [84, 41, 12];
  return [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)];
}

function rgbToHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function tint(color: string, bgAlpha = 0.14): { bg: Rgb; border: Rgb; textColor: Rgb } {
  const [r, g, b] = presetToRgb(color);
  const mix = (c: number) => Math.round(255 * (1 - bgAlpha) + c * bgAlpha);
  const mixBorder = (c: number) => Math.round(255 * 0.45 + c * 0.55);
  return { bg: [mix(r), mix(g), mix(b)], border: [mixBorder(r), mixBorder(g), mixBorder(b)], textColor: [Math.max(0, r - 30), Math.max(0, g - 30), Math.max(0, b - 30)] };
}

type MdSegment = { text: string; bold?: boolean; italic?: boolean; underline?: boolean };

function parseMarkdownSegments(text: string): MdSegment[] {
  const segments: MdSegment[] = [];
  const re = /(\*\*[^*]+\*\*|\+\+[^+]+\+\+|<u>[\s\S]+?<\/u>|\*[^*\n]+\*|_[^_\n]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) segments.push({ text: text.slice(last, m.index) });
    const token = m[0];
    if (token.startsWith('**') && token.endsWith('**')) segments.push({ text: token.slice(2, -2), bold: true });
    else if (token.startsWith('++') && token.endsWith('++')) segments.push({ text: token.slice(2, -2), underline: true });
    else if (token.startsWith('<u>') && token.endsWith('</u>')) segments.push({ text: token.slice(3, -4), underline: true });
    else if (token.startsWith('*') && token.endsWith('*')) segments.push({ text: token.slice(1, -1), italic: true });
    else if (token.startsWith('_') && token.endsWith('_')) segments.push({ text: token.slice(1, -1), italic: true });
    else segments.push({ text: token });
    last = m.index + token.length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments.length ? segments : [{ text }];
}

function mdFontStyle(seg: MdSegment): 'normal' | 'bold' | 'italic' | 'bolditalic' {
  if (seg.bold && seg.italic) return 'bolditalic';
  if (seg.bold) return 'bold';
  if (seg.italic) return 'italic';
  return 'normal';
}

function layoutMarkdownLines(
  doc: jsPDF,
  font: string,
  text: string,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
): number {
  const rawLines = text.split('\n');
  let total = 0;
  for (const rawLine of rawLines) {
    const segments = parseMarkdownSegments(rawLine || ' ');
    const tokens: Array<MdSegment> = [];
    for (const seg of segments) {
      const parts = seg.text.split(/(\s+)/);
      for (const part of parts) {
        if (part === '') continue;
        tokens.push({ text: part, bold: seg.bold, italic: seg.italic, underline: seg.underline });
      }
    }
    let cx = 0;
    for (const tok of tokens) {
      doc.setFont(font, mdFontStyle(tok));
      doc.setFontSize(fontSize);
      const tw = doc.getTextWidth(tok.text);
      if (cx > 0 && cx + tw > maxWidth && !/^\s+$/.test(tok.text)) {
        cx = 0;
        total += lineHeight;
      }
      if (/^\s+$/.test(tok.text) && cx === 0) continue;
      cx += tw;
    }
    total += lineHeight;
  }
  return total;
}

function drawMarkdownText(
  doc: jsPDF,
  font: string,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  color: Rgb,
  lineHeight: number,
): number {
  const rawLines = text.split('\n');
  let cy = y;
  for (const rawLine of rawLines) {
    const segments = parseMarkdownSegments(rawLine || ' ');
    const tokens: Array<MdSegment> = [];
    for (const seg of segments) {
      const parts = seg.text.split(/(\s+)/);
      for (const part of parts) {
        if (part === '') continue;
        tokens.push({ text: part, bold: seg.bold, italic: seg.italic, underline: seg.underline });
      }
    }
    let cx = x;
    for (const tok of tokens) {
      const style = mdFontStyle(tok);
      doc.setFont(font, style);
      doc.setFontSize(fontSize);
      doc.setTextColor(...color);
      const tw = doc.getTextWidth(tok.text);
      if (cx > x && cx + tw > x + maxWidth && !/^\s+$/.test(tok.text)) {
        cx = x;
        cy += lineHeight;
      }
      if (/^\s+$/.test(tok.text) && cx === x) continue;
      doc.text(tok.text, cx, cy);
      if (tok.underline && !/^\s+$/.test(tok.text)) {
        doc.setDrawColor(...color);
        doc.setLineWidth(0.6);
        doc.line(cx, cy + 1.5, cx + tw, cy + 1.5);
      }
      cx += tw;
    }
    cy += lineHeight;
  }
  return cy - y;
}

function drawFoodLabel(doc: jsPDF, state: FoodLabelState, x: number, y: number, size: number) {
  const color = FOOD_LABEL_COLORS[state];
  // white background + colored border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...color);
  doc.setLineWidth(1.2);
  doc.roundedRect(x, y, size, size, 1.5, 1.5, 'FD');
  const cx = x + size / 2;
  const cy = y + size / 2;
  doc.setFillColor(...color);
  doc.setDrawColor(...color);
  if (state === 'veg') {
    doc.circle(cx, cy, size * 0.28, 'F');
  } else if (state === 'egg') {
    doc.ellipse(cx, cy + size * 0.02, size * 0.22, size * 0.29, 'F');
  } else {
    // triangle
    const top = y + size * 0.18;
    const bottom = y + size * 0.78;
    const left = x + size * 0.18;
    const right = x + size * 0.82;
    doc.triangle(cx, top, right, bottom, left, bottom, 'F');
  }
}

const tagIconCache = new Map<string, Promise<string | null>>();

async function renderTagIconDataUrl(icon: TagIcon, color: string): Promise<string | null> {
  const key = `${(icon as any).displayName ?? icon.name ?? 'icon'}:${color}`;
  const cached = tagIconCache.get(key);
  if (cached) return cached;
  const p = (async () => {
    try {
      const svg = renderToStaticMarkup(createElement(icon, { size: 24, color, strokeWidth: 2 }));
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error('icon load failed'));
          image.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.clearRect(0, 0, 24, 24);
        ctx.drawImage(img, 0, 0, 24, 24);
        return canvas.toDataURL('image/png');
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch {
      return null;
    }
  })();
  tagIconCache.set(key, p);
  return p;
}

function drawTag(doc: jsPDF, font: string, tag: TagInfo, x: number, yTop: number, iconDataUrl?: string | null): number {
  doc.setFont(font, 'normal');
  doc.setFontSize(7.5);
  const padX = 7;
  const iconSpace = tag.icon ? 12 : 0;
  const h = 18;
  const textW = doc.getTextWidth(tag.text);
  const w = padX + iconSpace + textW + padX;
  drawRoundedRect(doc, x, yTop, w, h, 9, tag.bg, tag.border);
  if (iconDataUrl) {
    try {
      doc.addImage(iconDataUrl, 'PNG', x + padX - 1, yTop + 3, 12, 12, undefined, 'FAST');
    } catch {
      // ignore icon draw errors
    }
  }
  doc.setTextColor(...tag.textColor);
  doc.text(tag.text, x + padX + iconSpace, yTop + 12);
  return w;
}

function getImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' | null {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return null;
}

async function rasterizeImageDataUrl(dataUrl: string): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('image load failed'));
      image.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.naturalWidth || img.width);
    canvas.height = Math.max(1, img.naturalHeight || img.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return { dataUrl: canvas.toDataURL('image/png'), format: 'PNG' };
  } catch {
    return null;
  }
}


export async function exportRecipePdf(recipe: Recipe): Promise<boolean> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const font = await registerInterFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  const marginTop = 40;
  const marginBottom = 40;
  const contentW = pageWidth - marginX * 2;

  let y = marginTop + 8;

  const drawPageBackground = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  const newPage = () => {
    doc.addPage();
    drawPageBackground();
    y = marginTop;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - marginBottom) newPage();
  };

  drawPageBackground();

  // Title + food label
  const foodLabel = dietaryCategoryToFoodLabel(recipe.dietaryCategory);
  const titleSize = 22;
  doc.setFont(font, 'bold');
  doc.setFontSize(titleSize);
  const titleXOffset = foodLabel ? 26 : 0;
  const titleLines = doc.splitTextToSize(recipe.name || 'Recipe', contentW - titleXOffset) as string[];
  const titleLineH = 26;
  ensureSpace(titleLines.length * titleLineH + 8);
  if (foodLabel) {
    drawFoodLabel(doc, foodLabel, marginX, y - 16, 18);
  }
  doc.setTextColor(28, 42, 33);
  doc.text(titleLines, marginX + titleXOffset, y);
  y += titleLines.length * titleLineH + 2;

  // Tags with same colors/icons
  const tags: TagInfo[] = [];
  const diet = DIETARY_CATEGORY_OPTIONS.find((d) => d.value === recipe.dietaryCategory);
  if (diet && diet.value !== DietaryCategory.Other) {
    const c = tint(diet.color);
    tags.push({ text: diet.label, icon: diet.icon, ...c });
  }
  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  if (course && course.value !== Course.Other) {
    const c = tint(course.color);
    tags.push({ text: course.label, icon: course.icon, ...c });
  }
  if (recipe.cuisine) {
    const cuisineMeta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === recipe.cuisine.toLowerCase());
    const c = tint(cuisineMeta?.color ?? CUSTOM_CUISINE_COLOR);
    tags.push({ text: recipe.cuisine, icon: cuisineMeta?.icon ?? CUSTOM_CUISINE_ICON, ...c });
  }
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  if (skill) {
    const c = tint(skill.color);
    tags.push({ text: skill.label, icon: skill.icon, ...c });
  }

  if (tags.length > 0) {
    const tagIconUrls = await Promise.all(
      tags.map((tag) => (tag.icon ? renderTagIconDataUrl(tag.icon, rgbToHex(tag.textColor)) : Promise.resolve(null))),
    );
    ensureSpace(24);
    let tx = marginX;
    let ty = y;
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i]!;
      doc.setFont(font, 'normal');
      doc.setFontSize(7.5);
      const estW = 14 + (tag.icon ? 12 : 0) + doc.getTextWidth(tag.text) + 14;
      if (tx !== marginX && tx + estW > marginX + contentW) { tx = marginX; ty += 22; ensureSpace(24); }
      const w = drawTag(doc, font, tag, tx, ty, tagIconUrls[i]);
      tx += w + 6;
    }
    y = ty + 30;
  }

  // Meta row: Servings, Ready In (like detail page)
  ensureSpace(20);
  y += 2;
  doc.setFont(font, 'normal');
  doc.setFontSize(8.5);
  const metaItems = [
    { label: 'Servings', value: String(recipe.servings ?? '—') },
    { label: 'Prep Time', value: recipe.prepTimeMinutes > 0 ? `${recipe.prepTimeMinutes} min` : '—' },
    { label: 'Cooking Time', value: recipe.cookTimeMinutes > 0 ? `${recipe.cookTimeMinutes} min` : '—' },
    { label: 'Ready In', value: (recipe.prepTimeMinutes + recipe.cookTimeMinutes) > 0 ? `${recipe.prepTimeMinutes + recipe.cookTimeMinutes} min` : '—' },
  ];
  let mx = marginX;
  for (let i = 0; i < metaItems.length; i++) {
    const item = metaItems[i]!;
    doc.setFont(font, 'bold');
    doc.setTextColor(75, 85, 75);
    doc.text(`${item.label}:`, mx, y);
    const lw = doc.getTextWidth(`${item.label}: `);
    doc.setFont(font, 'normal');
    doc.setTextColor(100, 110, 100);
    doc.text(item.value, mx + lw, y);
    mx += lw + doc.getTextWidth(item.value) + 18;
  }
  y += 18;

  // Image + Ingredients side-by-side (like display page)
  let imageData: { dataUrl: string; format: 'PNG' | 'JPEG' | 'WEBP'; w: number; h: number } | null = null;
  if (recipe.imageDataUrl) {
    try {
      let dataUrl = recipe.imageDataUrl;
      let format = getImageFormat(dataUrl);
      if (!format) {
        const raster = await rasterizeImageDataUrl(dataUrl);
        if (raster) { dataUrl = raster.dataUrl; format = raster.format; }
      }
      if (format) {
        const imgProps = doc.getImageProperties(dataUrl);
        imageData = { dataUrl, format, w: imgProps.width, h: imgProps.height };
      }
    } catch { /* ignore */ }
  }

  const gap = 14;
  const imgColW = imageData ? 210 : 0;
  const ingColW = imageData ? contentW - imgColW - gap : contentW;
  const ingX = marginX;
  const imgX = marginX + ingColW + gap;

  ensureSpace(80);
  const sectionTop = y;
  const cardPadX = 14;
  const ingInnerW = ingColW - cardPadX * 2;

  // Ingredients card
  doc.setFont(font, 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 42, 33);
  doc.text(`Ingredients (${recipe.ingredients.length})`, ingX + cardPadX, y + 18);
  let ingY = y + 30;

  if (recipe.ingredients.length === 0) {
    doc.setFont(font, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(110, 120, 110);
    doc.text('No ingredients added yet.', ingX + cardPadX, ingY);
    ingY += 14;
  } else {
    const body = recipe.ingredients.map((row, idx) => {
      const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure ?? '';
      const qty = row.quantity === null || row.quantity === undefined ? '' : Number.isInteger(row.quantity) ? String(row.quantity) : String(row.quantity);
      const qtyText = [qty, measureLabel].filter(Boolean).join(' ');
      const name = row.ingredient || '—';
      const comment = row.comments ? `\n${row.comments}` : '';
      return [String(idx + 1), `${name}${comment}`, qtyText || '—'];
    });
    autoTable(doc, {
      startY: ingY,
      margin: { left: ingX + cardPadX, right: pageWidth - (ingX + ingColW - cardPadX), top: marginTop, bottom: marginBottom + 12 },
      tableWidth: ingInnerW,
      head: [['#', 'INGREDIENT', 'QTY']],
      body,
      theme: 'plain',
      styles: {
        font,
        fontSize: 8,
        cellPadding: { top: 5, right: 3, bottom: 5, left: 0 },
        textColor: [42, 20, 6],
        lineColor: [232, 224, 214],
        lineWidth: 0,
        valign: 'top',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [120, 100, 85],
        fontStyle: 'bold',
        fontSize: 6.5,
        cellPadding: { top: 4, right: 3, bottom: 6, left: 0 },
      },
      bodyStyles: { fillColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [250, 246, 240] },
      columnStyles: {
        0: { cellWidth: 22, textColor: [120, 100, 85] },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 80, textColor: [120, 100, 85] },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const raw = String(data.cell.raw ?? '');
          const parts = raw.split('\n');
          const name = parts[0] ?? '';
          const comment = parts.slice(1).join(' ').trim();
          const isStar = !!recipe.ingredients[data.row.index]?.isMainIngredient;
          if (comment || isStar) {
            const bg = data.row.index % 2 === 1 ? [250, 246, 240] : [255, 255, 255];
            data.cell.styles.textColor = bg as [number, number, number];
            const padL = Number(data.cell.padding('left') ?? 0);
            const padR = Number(data.cell.padding('right') ?? 0);
            const padT = Number(data.cell.padding('top') ?? 0);
            const padB = Number(data.cell.padding('bottom') ?? 0);
            const maxW = data.cell.width - padL - padR - (isStar ? 10 : 0);
            doc.setFont(font, 'normal');
            doc.setFontSize(8);
            const nameLines = doc.splitTextToSize(name || '—', Math.max(20, maxW)) as string[];
            const nameH = nameLines.length * 9.5;
            if (comment) {
              doc.setFontSize(6.8);
              const commentLines = doc.splitTextToSize(comment, Math.max(20, data.cell.width - padL - padR)) as string[];
              const commentH = commentLines.length * 8;
              data.cell.styles.minCellHeight = Math.max(30, padT + nameH + 2 + commentH + padB);
            } else {
              data.cell.styles.minCellHeight = Math.max(0, padT + nameH + padB);
            }
          }
        }
      },
      didDrawPage: (data) => { if (data.pageNumber > 1) drawPageBackground(); },
      didDrawCell: (data) => {
        const { cell, doc: d, section } = data;
        const fill = cell.styles.fillColor;
        const bg: Rgb = Array.isArray(fill) && fill.length >= 3 ? [Number(fill[0]), Number(fill[1]), Number(fill[2])] : [255, 255, 255];
        d.setDrawColor(232, 236, 232);
        d.setLineWidth(section === 'head' ? 0.7 : 0.5);
        d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
        if (section === 'body' && data.column.index === 1) {
          const raw = String(cell.raw ?? '');
          const parts = raw.split('\n');
          const name = parts[0] ?? '';
          const comment = parts.slice(1).join(' ').trim();
          const isStar = !!recipe.ingredients[data.row.index]?.isMainIngredient;
          const drawStar = (cx: number, cy: number) => {
            d.setFillColor(245, 158, 11);
            d.setDrawColor(245, 158, 11);
            const r1 = 3.2, r2 = 1.3;
            const pts: [number, number][] = [];
            for (let i = 0; i < 10; i++) {
              const a = -Math.PI / 2 + (i * Math.PI) / 5;
              const r = i % 2 === 0 ? r1 : r2;
              pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
            }
            for (let i = 1; i < pts.length - 1; i++) {
              d.triangle(pts[0]![0], pts[0]![1], pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], 'F');
            }
          };
          if (comment) {
            d.setFillColor(...bg);
            d.rect(cell.x, cell.y, cell.width, cell.height, 'F');
            d.setDrawColor(232, 236, 232);
            d.setLineWidth(0.5);
            d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
            const baseX = cell.x + cell.padding('left');
            const nameY = cell.y + cell.padding('top') + 8;
            const starGap = isStar ? 10 : 0;
            const maxNameW = cell.width - cell.padding('left') - cell.padding('right') - starGap;
            const textX = baseX + starGap;
            d.setFont(font, 'normal');
            d.setFontSize(8);
            d.setTextColor(42, 20, 6);
            const nameLines = d.splitTextToSize(name || '—', Math.max(20, maxNameW)) as string[];
            d.text(nameLines, textX, nameY);
            if (isStar) {
              drawStar(baseX + 3, nameY - 1.8);
            }
            const commentY = nameY + nameLines.length * 9.5 + 2;
            d.setFontSize(6.8);
            d.setTextColor(120, 100, 85);
            const commentLines = d.splitTextToSize(comment, Math.max(20, cell.width - cell.padding('left') - cell.padding('right'))) as string[];
            d.text(commentLines, cell.x + cell.padding('left'), commentY);
          } else if (isStar) {
            // Redraw name with star before it
            d.setFillColor(...bg);
            d.rect(cell.x, cell.y, cell.width, cell.height, 'F');
            d.setDrawColor(232, 236, 232);
            d.setLineWidth(0.5);
            d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
            const baseX = cell.x + cell.padding('left');
            const nameY = cell.y + cell.padding('top') + 8;
            const textX = baseX + 10;
            const maxNameW = cell.width - cell.padding('left') - cell.padding('right') - 10;
            d.setFont(font, 'normal');
            d.setFontSize(8);
            d.setTextColor(42, 20, 6);
            const nameLines = d.splitTextToSize(name || '—', Math.max(20, maxNameW)) as string[];
            d.text(nameLines, textX, nameY);
            drawStar(baseX + 3, nameY - 1.8);
          }
        }

      },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableInfo = (doc as any).lastAutoTable;
    ingY = tableInfo ? tableInfo.finalY + 10 : ingY + 18;
  }

  // Draw image on right
  let imgBottom = sectionTop;
  if (imageData) {
    const maxW = imgColW;
    const maxH = Math.max(220, ingY - sectionTop - 10);
    const ratio = imageData.w / imageData.h;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    const ix = imgX + (imgColW - w) / 2;
    try {
      doc.addImage(imageData.dataUrl, imageData.format, ix, sectionTop, w, h, undefined, 'FAST');
      imgBottom = sectionTop + h;
    } catch { imgBottom = sectionTop; }
  }

  // Draw ingredient card border (only on first page of table)
  const ingCardBottom = Math.max(ingY + 4, imgBottom);
  doc.setDrawColor(226, 232, 226);
  doc.setLineWidth(0.8);
  doc.roundedRect(ingX, sectionTop, ingColW, ingCardBottom - sectionTop, 10, 10, 'S');
  // redraw title
  doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(28, 42, 33);
  doc.text(`Ingredients (${recipe.ingredients.length})`, ingX + cardPadX, sectionTop + 18);

  y = ingCardBottom + 14;

  // Method card
  ensureSpace(60);
  const methodCardTop = y;
  const methodStartPage = doc.getNumberOfPages();
  const mPadX = 14;
  doc.setFont(font, 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 42, 33);
  doc.text('Method', marginX + mPadX, y + 18);
  y += 32;
  if (recipe.steps.length === 0) {
    doc.setFont(font, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(110, 120, 110);
    doc.text('No steps added yet.', marginX + mPadX, y);
    y += 14;
  } else {
    let stepNum = 0;
    let subNum = 0;
    for (const step of recipe.steps) {
      if (step.level === 0) { stepNum += 1; subNum = 0; }
      else { subNum += 1; }
      const displayNum = step.level === 0 ? String(stepNum) : `${stepNum}.${subNum}`;
      const isSub = step.level === 1;
      const indent = isSub ? 18 : 0;
      const prefix = `${displayNum}. `;
      const text = (step.instruction || '').trim() || '—';
      const textX = marginX + mPadX + indent;
      const textW = contentW - mPadX * 2 - indent;
      const lineH = 13;
      doc.setFont(font, 'bold');
      doc.setFontSize(9.5);
      const prefixW = doc.getTextWidth(prefix);
      const bodyW = textW - prefixW;
      const textH = layoutMarkdownLines(doc, font, text, bodyW, 9.5, lineH);
      const blockH = Math.max(14, textH) + 4;
      ensureSpace(blockH + 4);

      if (isSub) {
        // draw substep arrow
        doc.setDrawColor(120, 130, 120);
        doc.setLineWidth(0.8);
        const ax = textX - 10;
        const ay = y + 8;
        doc.line(ax, ay - 3, ax, ay + 1);
        doc.line(ax, ay + 1, ax + 4, ay + 1);
        doc.line(ax + 2.5, ay - 0.5, ax + 4, ay + 1);
        doc.line(ax + 2.5, ay + 2.5, ax + 4, ay + 1);
      }

      doc.setFont(font, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(58, 125, 82);
      doc.text(prefix, textX, y + 11);

      drawMarkdownText(doc, font, text, textX + prefixW, y + 11, bodyW, 9.5, [42, 20, 6], lineH);
      y += blockH + 4;
    }
  }
  const methodEndPage = doc.getNumberOfPages();
  for (let p = methodStartPage; p <= methodEndPage; p++) {
    doc.setPage(p);
    const topY = p === methodStartPage ? methodCardTop : marginTop - 2;
    const bottomY = p === methodEndPage ? (y + 10) : (pageHeight - marginBottom - 8);
    doc.setDrawColor(226, 232, 226);
    doc.setLineWidth(0.8);
    doc.roundedRect(marginX, topY, contentW, bottomY - topY, 10, 10, 'S');
    if (p === methodStartPage) {
      doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(28, 42, 33);
      doc.text('Method', marginX + mPadX, methodCardTop + 18);
    }
  }
  doc.setPage(methodEndPage);
  y += 22;

  // Served With card
  if (recipe.servedWith && recipe.servedWith.length > 0) {
    ensureSpace(50);
    const swCardTop = y;
    const swStartPage = doc.getNumberOfPages();
    const swPadX = 14;
    doc.setFont(font, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(42, 20, 6);
    doc.text('Served With', marginX + swPadX, y + 18);
    y += 30;
    const chipH = 20;
    const chipGapX = 8;
    const chipGapY = 8;
    const chipPadX = 10;
    let cx = marginX + swPadX;
    const maxX = marginX + contentW - swPadX;
    doc.setFont(font, 'normal');
    doc.setFontSize(8.5);
    for (const item of recipe.servedWith) {
      const label = item.name || '—';
      const textW = doc.getTextWidth(label);
      const chipW = chipPadX * 2 + textW;
      if (cx + chipW > maxX && cx > marginX + swPadX) {
        cx = marginX + swPadX;
        y += chipH + chipGapY;
      }
      if (y + chipH > pageHeight - marginBottom - 16) {
        // close current card page and continue on new page
        const curPage = doc.getNumberOfPages();
        doc.setPage(curPage);
        doc.setDrawColor(226, 216, 204);
        doc.setLineWidth(0.8);
        doc.roundedRect(marginX, swCardTop, contentW, (pageHeight - marginBottom - 8) - swCardTop, 10, 10, 'S');
        drawPageBackground();
        doc.addPage();
        y = marginTop;
        doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(42, 20, 6);
        doc.text('Served With', marginX + swPadX, y + 18);
        y += 30;
        cx = marginX + swPadX;
        doc.setFont(font, 'normal'); doc.setFontSize(8.5);
      }
      doc.setFillColor(250, 246, 240);
      doc.setDrawColor(226, 216, 204);
      doc.setLineWidth(0.6);
      doc.roundedRect(cx, y, chipW, chipH, 6, 6, 'FD');
      doc.setTextColor(84, 41, 12);
      doc.text(label, cx + chipPadX, y + 13);
      cx += chipW + chipGapX;
    }
    y += chipH + 12;
    const swEndPage = doc.getNumberOfPages();
    for (let p = swStartPage; p <= swEndPage; p++) {
      doc.setPage(p);
      const topY = p === swStartPage ? swCardTop : marginTop - 2;
      const bottomY = p === swEndPage ? y : (pageHeight - marginBottom - 8);
      doc.setDrawColor(226, 216, 204);
      doc.setLineWidth(0.8);
      doc.roundedRect(marginX, topY, contentW, bottomY - topY, 10, 10, 'S');
      if (p === swStartPage) {
        doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(42, 20, 6);
        doc.text('Served With', marginX + swPadX, swCardTop + 18);
      }
    }
    doc.setPage(swEndPage);
    y += 10;
  }

  // Footer: center "Page x of y" only
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont(font, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(140, 120, 105);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 18, { align: 'center' });
  }

  const fileName = `${sanitizeFileNamePart(recipe.name)}.pdf`;
  const path = await save({
    title: 'Export recipe as PDF',
    defaultPath: fileName,
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (!path) return false;
  const buffer = doc.output('arraybuffer');
  await writeFile(path, new Uint8Array(buffer));
  return true;
}
