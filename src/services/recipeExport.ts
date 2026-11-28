import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import type { Recipe } from '../types/recipe';
import { Course, DietaryCategory } from '../types/recipe';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, MEASURE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../config/recipeConfig';
import { formatDurationMinutes } from '../utils/time';
import { drawRoundedRect, registerInterFont, sanitizeFileNamePart, type Rgb } from './pdfExportUtils';
import { dietaryCategoryToFoodLabel, type FoodLabelState } from '../components/common/FoodLabelIndicator';

type TagInfo = { text: string; bg: Rgb; border: Rgb; textColor: Rgb; icon?: string };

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
  if (!m) return [58, 125, 82];
  return [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)];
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

function drawTagIcon(doc: jsPDF, icon: string | undefined, x: number, cy: number, color: Rgb) {
  const r = 3.2;
  doc.setFillColor(...color);
  doc.setDrawColor(...color);
  doc.setLineWidth(0.8);
  switch (icon) {
    case 'foliage':
      doc.ellipse(x, cy, r * 0.7, r, 'F');
      break;
    case 'salad':
    case 'soup':
      doc.circle(x, cy, r * 0.75, 'F');
      break;
    case 'egg':
      doc.ellipse(x, cy, r * 0.7, r * 0.9, 'F');
      break;
    case 'drumstick':
      doc.circle(x - 0.5, cy - 0.5, r * 0.55, 'F');
      doc.rect(x + 0.2, cy - 0.2, r * 0.9, r * 0.45, 'F');
      break;
    case 'sparkles':
    case 'sun':
    case 'flame':
    case 'zap':
      doc.triangle(x, cy - r, x + r * 0.8, cy + r * 0.7, x - r * 0.8, cy + r * 0.7, 'F');
      break;
    case 'circle':
      doc.circle(x, cy, r * 0.7, 'S');
      break;
    case 'cuisine':
      doc.circle(x, cy, r * 0.75, 'F');
      break;
    default:
      doc.circle(x, cy, r * 0.55, 'F');
      break;
  }
}

function drawTag(doc: jsPDF, font: string, tag: TagInfo, x: number, yTop: number): number {
  doc.setFont(font, 'normal');
  doc.setFontSize(7.5);
  const padX = 7;
  const iconSpace = tag.icon ? 12 : 0;
  const h = 18;
  const textW = doc.getTextWidth(tag.text);
  const w = padX + iconSpace + textW + padX;
  drawRoundedRect(doc, x, yTop, w, h, 9, tag.bg, tag.border);
  if (tag.icon) {
    drawTagIcon(doc, tag.icon, x + padX + 3, yTop + h / 2, tag.textColor);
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

function iconKeyForDiet(value: DietaryCategory): string {
  switch (value) {
    case DietaryCategory.Vegan: return 'foliage';
    case DietaryCategory.Vegetarian: return 'salad';
    case DietaryCategory.Eggetarian: return 'egg';
    case DietaryCategory.NonVegetarian: return 'drumstick';
    case DietaryCategory.Jain: return 'sparkles';
    case DietaryCategory.Sattvic: return 'sun';
    default: return 'circle';
  }
}

function iconKeyForCourse(value: Course): string {
  switch (value) {
    case Course.SoupSalad: return 'soup';
    case Course.MainCourse: return 'flame';
    default: return 'circle';
  }
}

export async function exportRecipePdf(recipe: Recipe): Promise<boolean> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const font = await registerInterFont(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const marginTop = 36;
  const marginBottom = 36;
  const contentW = pageWidth - marginX * 2;

  let y = marginTop;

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
    tags.push({ text: diet.label, icon: iconKeyForDiet(diet.value), ...c });
  }
  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  if (course && course.value !== Course.Other) {
    const c = tint(course.color);
    tags.push({ text: course.label, icon: iconKeyForCourse(course.value), ...c });
  }
  if (recipe.cuisine) {
    const cuisineMeta = DEFAULT_CUISINE_OPTIONS.find((d) => d.name.toLowerCase() === recipe.cuisine.toLowerCase());
    const c = tint(cuisineMeta?.color ?? CUSTOM_CUISINE_COLOR);
    tags.push({ text: recipe.cuisine, icon: 'cuisine', ...c });
  }
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  if (skill) {
    const c = tint(skill.color);
    tags.push({ text: skill.label, icon: skill.value === 'expert' ? 'sparkles' : 'circle', ...c });
  }

  if (tags.length > 0) {
    ensureSpace(24);
    let tx = marginX;
    let ty = y;
    for (const tag of tags) {
      doc.setFont(font, 'normal');
      doc.setFontSize(7.5);
      const estW = 14 + (tag.icon ? 12 : 0) + doc.getTextWidth(tag.text) + 14;
      if (tx !== marginX && tx + estW > marginX + contentW) { tx = marginX; ty += 22; ensureSpace(24); }
      const w = drawTag(doc, font, tag, tx, ty);
      tx += w + 6;
    }
    y = ty + 30;
  }

  // Meta row: Servings, Yield, Ready In (like detail page)
  ensureSpace(20);
  y += 2;
  doc.setFont(font, 'normal');
  doc.setFontSize(8.5);
  const metaItems = [
    { label: 'Servings', value: String(recipe.servings ?? '—') },
    { label: 'Yield', value: String(recipe.yieldCount ?? '—') },
    { label: 'Ready In', value: formatDurationMinutes((recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0)) },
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

  // Image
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
        const maxW = contentW;
        const maxH = 260;
        const ratio = imgProps.width / imgProps.height;
        let w = maxW;
        let h = w / ratio;
        if (h > maxH) { h = maxH; w = h * ratio; }
        ensureSpace(h + 14);
        const x = marginX + (contentW - w) / 2;
        doc.addImage(dataUrl, format, x, y, w, h, undefined, 'FAST');
        y += h + 16;
      }
    } catch {
      // ignore image errors
    }
  }

  // Ingredients card
  ensureSpace(60);
  const ingCardTop = y;
  const cardPadX = 14;
  const innerW = contentW - cardPadX * 2;
  doc.setFont(font, 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 42, 33);
  doc.text(`Ingredients (${recipe.ingredients.length})`, marginX + cardPadX, y + 18);
  y += 30;
  if (recipe.ingredients.length === 0) {
    doc.setFont(font, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(110, 120, 110);
    doc.text('No ingredients added yet.', marginX + cardPadX, y);
    const cardH = y - ingCardTop + 24;
    drawRoundedRect(doc, marginX, ingCardTop, contentW, cardH, 10, [255, 255, 255], [226, 232, 226]);
    doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(28, 42, 33);
    doc.text(`Ingredients (${recipe.ingredients.length})`, marginX + cardPadX, ingCardTop + 18);
    doc.setFont(font, 'normal'); doc.setFontSize(9.5); doc.setTextColor(110, 120, 110);
    doc.text('No ingredients added yet.', marginX + cardPadX, ingCardTop + 30);
    y = ingCardTop + cardH + 14;
  } else {
    const body = recipe.ingredients.map((row, idx) => {
      const measureLabel = MEASURE_OPTIONS.find((m) => m.value === row.measure)?.label ?? row.measure ?? '';
      const qty = row.quantity === null || row.quantity === undefined ? '' : Number.isInteger(row.quantity) ? String(row.quantity) : String(row.quantity);
      return [String(idx + 1), row.ingredient || '—', qty || '—', measureLabel || '—', row.comments || '—', row.isMainIngredient ? 'Yes' : '—'];
    });
    const tableStartY = y;
    autoTable(doc, {
      startY: tableStartY,
      margin: { left: marginX + cardPadX, right: marginX + cardPadX, top: marginTop, bottom: marginBottom + 12 },
      tableWidth: innerW,
      head: [['#', 'INGREDIENT', 'QTY', 'MEASURE', 'COMMENTS', 'MAIN']],
      body,
      theme: 'plain',
      styles: {
        font,
        fontSize: 8.5,
        cellPadding: { top: 7, right: 4, bottom: 7, left: 0 },
        textColor: [28, 42, 33],
        lineColor: [232, 236, 232],
        lineWidth: 0,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [120, 130, 120],
        fontStyle: 'bold',
        fontSize: 6.8,
        cellPadding: { top: 6, right: 4, bottom: 8, left: 0 },
      },
      bodyStyles: { fillColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [255, 255, 255] },
      columnStyles: {
        0: { cellWidth: 28, halign: 'left', textColor: [120, 130, 120] },
        1: { cellWidth: 125, fontStyle: 'normal' },
        2: { cellWidth: 40, halign: 'left' },
        3: { cellWidth: 58 },
        4: { cellWidth: 'auto', textColor: [90, 100, 90] },
        5: { cellWidth: 36, halign: 'left' },
      },
      didDrawPage: (data) => { if (data.pageNumber > 1) drawPageBackground(); },
      didDrawCell: (data) => {
        const { cell, doc: d, section } = data;
        d.setDrawColor(232, 236, 232);
        d.setLineWidth(section === 'head' ? 0.7 : 0.5);
        d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tableInfo = (doc as any).lastAutoTable;
    if (tableInfo) {
      const startPage = tableInfo.startPageNumber ?? 1;
      const endPage = tableInfo.pageNumber ?? doc.getNumberOfPages();
      for (let p = startPage; p <= endPage; p++) {
        doc.setPage(p);
        const topY = p === startPage ? ingCardTop : marginTop - 2;
        const bottomY = p === endPage ? (tableInfo.finalY + 12) : (pageHeight - marginBottom - 8);
        // redraw title on start page on top of border
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 226);
        doc.setLineWidth(0.8);
        doc.roundedRect(marginX, topY, contentW, bottomY - topY, 10, 10, 'S');
        if (p === startPage) {
          doc.setFont(font, 'bold'); doc.setFontSize(10.5); doc.setTextColor(28, 42, 33);
          doc.text(`Ingredients (${recipe.ingredients.length})`, marginX + cardPadX, ingCardTop + 18);
        }
      }
      doc.setPage(endPage);
      y = tableInfo.finalY + 26;
    } else {
      y += 18;
    }
  }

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
      const indent = isSub ? 22 : 0;
      const badgeW = isSub ? 20 : 22;
      const badgeH = isSub ? 20 : 22;
      const text = (step.instruction || '').trim() || '—';
      const textX = marginX + mPadX + indent + badgeW + 10;
      const textW = contentW - mPadX * 2 - indent - badgeW - 10;
      const lineH = 13;
      const textH = layoutMarkdownLines(doc, font, text, textW, 9.5, lineH);
      const blockH = Math.max(badgeH, textH) + 6;
      ensureSpace(blockH + 4);

      const bx = marginX + mPadX + indent;
      const by = y;
      drawRoundedRect(doc, bx, by, badgeW, badgeH, badgeH / 2, [232, 243, 235], [232, 243, 235]);
      doc.setFont(font, 'bold');
      doc.setFontSize(isSub ? 7 : 7.5);
      doc.setTextColor(58, 125, 82);
      doc.text(displayNum, bx + badgeW / 2, by + (isSub ? 13 : 14), { align: 'center' });

      drawMarkdownText(doc, font, text, textX, y + 12, textW, 9.5, [28, 42, 33], lineH);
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

  // Footer: center "Page x of y" only
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont(font, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(130, 140, 130);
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
