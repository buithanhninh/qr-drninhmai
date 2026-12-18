// Scannability check for a QR design: colour contrast, inverted colours and logo vs. error correction.
// Shared by the customizer (with the fix buttons) and the live preview (as a short warning).

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Ecl = 'L' | 'M' | 'Q' | 'H';

const ECL_ORDER: Ecl[] = ['L', 'M', 'Q', 'H'];

/** Minimum contrast between modules and background that phone cameras read reliably. */
export const MIN_CONTRAST = 4;

/** Error correction a code with a logo should have at least. */
export const LOGO_MIN_ECL: Ecl = 'Q';

function parseHex(color: unknown): [number, number, number] | null {
  if (typeof color !== 'string') return null;
  let hex = color.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** WCAG relative luminance (0 = black, 1 = white); null for colours that are not #rgb/#rrggbb. */
export function relativeLuminance(color: unknown): number | null {
  const rgb = parseHex(color);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours (1 to 21); null when a colour cannot be parsed. */
export function contrastRatio(a: unknown, b: unknown): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === null || lb === null) return null;
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function eclOf(options: any): Ecl {
  const e = String(options?.errorCorrectionLevel || 'M').toUpperCase();
  return (ECL_ORDER as string[]).includes(e) ? (e as Ecl) : 'M';
}

export function eclAtLeast(ecl: Ecl, min: Ecl): boolean {
  return ECL_ORDER.indexOf(ecl) >= ECL_ORDER.indexOf(min);
}

export interface ScanIssue {
  id: 'contrast' | 'inverted' | 'logo-ecl';
  message: string;
}

export interface ScanReport {
  fg: string;
  bg: string;
  contrast: number | null;
  issues: ScanIssue[];
}

/** What could make this design hard to scan. An empty `issues` list means it looks fine. */
export function checkScannability(options: any): ScanReport {
  const fg = options?.dotsOptions?.color || '#000000';
  const bg = options?.backgroundOptions?.color || '#ffffff';
  const contrast = contrastRatio(fg, bg);
  const issues: ScanIssue[] = [];
  const lf = relativeLuminance(fg);
  const lb = relativeLuminance(bg);
  if (lf !== null && lb !== null && lf > lb) {
    issues.push({ id: 'inverted', message: 'Màu mã sáng hơn màu nền: nhiều camera và ứng dụng quét không đọc được mã đảo màu. Hãy dùng mã tối trên nền sáng.' });
  }
  if (contrast !== null && contrast < MIN_CONTRAST) {
    issues.push({ id: 'contrast', message: `Độ tương phản giữa mã và nền chỉ ${contrast.toFixed(1)}:1 (nên từ ${MIN_CONTRAST}:1 trở lên), mã có thể khó quét.` });
  }
  if (options?.image && !eclAtLeast(eclOf(options), LOGO_MIN_ECL)) {
    issues.push({ id: 'logo-ecl', message: `Mã có logo nhưng mức sửa lỗi chỉ là ${eclOf(options)}: nên dùng Q hoặc H để logo không làm hỏng mã.` });
  }
  return { fg, bg, contrast, issues };
}
