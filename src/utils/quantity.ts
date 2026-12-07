function replaceUnicodeFractions(str: string): string {
  return str.replace(/[¼⅓½⅔¾]/g, (ch) => {
    if (ch === '¼') return '1/4';
    if (ch === '⅓') return '1/3';
    if (ch === '½') return '1/2';
    if (ch === '⅔') return '2/3';
    if (ch === '¾') return '3/4';
    return ch;
  });
}

function parseSingleQuantity(input: string): number | null {
  const str = replaceUnicodeFractions(String(input).trim()).replace(/\s+/g, ' ').trim();
  if (str === '') return null;
  // "1(1/2)" or "1 (1/2)"
  const mixedParen = str.match(/^(\d+)\s*\(\s*(\d+)\s*\/\s*(\d+)\s*\)$/);
  if (mixedParen) {
    const whole = parseFloat(mixedParen[1] ?? "0");
    const num = parseFloat(mixedParen[2] ?? "0");
    const den = parseFloat(mixedParen[3] ?? "0");
    if (!den) return null;
    return whole + num / den;
  }
  // "1 1/2"
  const mixedSpace = str.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedSpace) {
    const whole = parseFloat(mixedSpace[1] ?? "0");
    const num = parseFloat(mixedSpace[2] ?? "0");
    const den = parseFloat(mixedSpace[3] ?? "0");
    if (!den) return null;
    return whole + num / den;
  }
  // "1/2"
  const fraction = str.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fraction) {
    const num = parseFloat(fraction[1] ?? "0");
    const den = parseFloat(fraction[2] ?? "0");
    if (!den) return null;
    return num / den;
  }
  const n = Number(str);
  return Number.isFinite(n) ? n : null;
}

function splitRange(str: string): [string, string] | null {
  const normalized = str.replace(/\s+to\s+/i, '-').trim();
  // split on '-' but avoid cases where there is no right side; also don't split negative sign at start
  const idx = normalized.indexOf('-', 1);
  if (idx <= 0) return null;
  const left = normalized.slice(0, idx).trim();
  const right = normalized.slice(idx + 1).trim();
  if (!left || !right) return null;
  if (parseSingleQuantity(left) === null || parseSingleQuantity(right) === null) return null;
  return [left, right];
}

export function parseQuantity(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const raw = String(input).trim();
  if (raw === '') return null;
  const range = splitRange(raw);
  if (range) {
    const a = parseSingleQuantity(range[0]);
    const b = parseSingleQuantity(range[1]);
    if (a !== null && b !== null) return Math.min(a, b);
    return a ?? b;
  }
  return parseSingleQuantity(raw);
}

export function normalizeQuantityInput(input: string | number | null | undefined): string | number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const raw = String(input).trim();
  if (raw === '') return null;
  const str = replaceUnicodeFractions(raw).replace(/\s+/g, ' ').trim();

  const range = splitRange(str);
  if (range) {
    const a = normalizeQuantityInput(range[0]);
    const b = normalizeQuantityInput(range[1]);
    const left = a === null ? '' : String(a);
    const right = b === null ? '' : String(b);
    if (!left || !right) return raw;
    return `${left}-${right}`;
  }

  // fraction-like formats - keep canonical
  if (/^\d+\s*\(\s*\d+\s*\/\s*\d+\s*\)$/.test(str)) {
    const m = str.match(/^(\d+)\s*\(\s*(\d+)\s*\/\s*(\d+)\s*\)$/)!;
    return `${m[1]}(${m[2]}/${m[3]})`;
  }
  if (/^\d+\s+\d+\s*\/\s*\d+$/.test(str)) {
    const m = str.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/)!;
    return `${m[1]} ${m[2]}/${m[3]}`;
  }
  if (/^\d+\s*\/\s*\d+$/.test(str)) {
    const m = str.match(/^(\d+)\s*\/\s*(\d+)$/)!;
    return `${m[1]}/${m[2]}`;
  }
  // plain number
  const n = Number(str);
  if (Number.isFinite(n)) return n;
  return raw; // keep unknown string as-is rather than dropping user input
}

export function formatQuantityValue(value: number): string {
  if (!Number.isFinite(value)) return '';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const rounded = Math.round(abs * 10000) / 10000;
  if (Number.isInteger(rounded)) return `${sign}${rounded}`;

  const common: Array<[number, string]> = [
    [1 / 4, '¼'],
    [1 / 3, '⅓'],
    [1 / 2, '½'],
    [2 / 3, '⅔'],
    [3 / 4, '¾'],
  ];
  for (const [v, s] of common) {
    if (Math.abs(rounded - v) < 0.02) return `${sign}${s}`;
  }
  const whole = Math.floor(rounded);
  const frac = rounded - whole;
  for (const [v, s] of common) {
    if (Math.abs(frac - v) < 0.02) {
      return whole > 0 ? `${sign}${whole} ${s}` : `${sign}${s}`;
    }
  }
  // fallback decimal
  const dec = String(Math.round(rounded * 100) / 100).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
  return `${sign}${dec}`;
}

export function formatQuantity(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed === '') return '';
    const range = splitRange(trimmed);
    if (range) {
      const a = parseSingleQuantity(range[0]);
      const b = parseSingleQuantity(range[1]);
      if (a !== null && b !== null) return `${formatQuantityValue(a)}-${formatQuantityValue(b)}`;
      return trimmed;
    }
    const n = parseSingleQuantity(trimmed);
    if (n === null) return trimmed;
    return formatQuantityValue(n);
  }
  return formatQuantityValue(input);
}

export function scaleQuantity(input: string | number | null | undefined, factor: number): string {
  if (input === null || input === undefined) return '';
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed === '') return '';
    const range = splitRange(trimmed);
    if (range) {
      const a = parseSingleQuantity(range[0]);
      const b = parseSingleQuantity(range[1]);
      if (a !== null && b !== null) {
        const low = Math.min(a, b);
        const high = Math.max(a, b);
        const diff = high - low;
        const scaledLow = low * factor;
        const scaledHigh = scaledLow + diff; // keep same difference
        return `${formatQuantityValue(scaledLow)}-${formatQuantityValue(scaledHigh)}`;
      }
    }
  }
  const num = typeof input === 'number' ? (Number.isFinite(input) ? input : null) : parseSingleQuantity(String(input));
  if (num === null) return '';
  return formatQuantityValue(num * factor);
}

export function hasQuantityValue(input: string | number | null | undefined): boolean {
  if (input === null || input === undefined) return false;
  if (typeof input === 'number') return Number.isFinite(input);
  return String(input).trim() !== '';
}
