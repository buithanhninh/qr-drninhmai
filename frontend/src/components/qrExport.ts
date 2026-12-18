// Rendering and downloading QR codes: qr-code-styling options, quiet zone, and a vector
// composition (frame + text drawn as native SVG) used for SVG, PNG and JPG downloads.

/* eslint-disable @typescript-eslint/no-explicit-any */
import QRCodeStyling, { type Options as QRStylingOptions } from 'qr-code-styling';

/** Export size when the visitor has not picked one. */
export const DEFAULT_EXPORT_SIZE = 1000;
/** Quiet zone around every code, in modules (ISO/IEC 18004 asks for 4). */
const QUIET_ZONE_MODULES = 4;

export type ExportFormat = 'png' | 'svg' | 'jpeg';

export function exportSizeOf(options: any): number {
  const n = Number(options?.qrSize);
  return Number.isFinite(n) && n >= 100 && n <= 4000 ? Math.round(n) : DEFAULT_EXPORT_SIZE;
}

const moduleCountCache = new Map<string, number>();

/** Margin in px that leaves QUIET_ZONE_MODULES modules of background around the code. */
function quietZone(data: string, ecl: string, size: number): number {
  const key = `${ecl}\u0000${data}`;
  let count = moduleCountCache.get(key);
  if (count === undefined) {
    const probe = new QRCodeStyling({ type: 'svg', width: 2000, height: 2000, data, qrOptions: { errorCorrectionLevel: ecl as 'L' | 'M' | 'Q' | 'H' } });
    count = probe._qr?.getModuleCount() ?? 25;
    if (moduleCountCache.size > 200) moduleCountCache.clear();
    moduleCountCache.set(key, count);
  }
  return Math.round((size * QUIET_ZONE_MODULES) / (count + 2 * QUIET_ZONE_MODULES));
}

/** qr-code-styling options for a code of `size` px, including a ~4 module background margin. */
export function buildStylingOptions(data: string, options: any, size: number): Partial<QRStylingOptions> {
  const ecl = options?.errorCorrectionLevel || 'M';
  const color = options?.dotsOptions?.color || '#000000';
  return {
    type: 'svg',
    width: size,
    height: size,
    data,
    image: options?.image || undefined,
    qrOptions: { errorCorrectionLevel: ecl },
    dotsOptions: { color, type: options?.dotsOptions?.type || 'square' },
    backgroundOptions: { color: options?.backgroundOptions?.color || '#ffffff' },
    cornersSquareOptions: { type: options?.cornersSquareOptions?.type || undefined, color },
    cornersDotOptions: { type: options?.cornersDotOptions?.type || undefined, color },
    imageOptions: {
      crossOrigin: 'anonymous',
      // The slider is in px of the old 250px preview: scale it with the code.
      margin: Math.round((options?.imageMargin || 10) * size / 250),
    },
    margin: quietZone(data, ecl, size),
  };
}

/* ───────────── Frame and text (shared by the HTML preview and the SVG composition) ───────────── */

/** On-screen code width the frame/text layout is designed for (the preview at sm and up). */
export const LAYOUT_QR = 280;
const LAYOUT_PADDING = 24;
const LAYOUT_BORDER = 8;
const LAYOUT_GAP = 16;
const LINE_HEIGHT = 1.5;

export const FRAME_COLORS: Record<string, string> = {
  'simple-black': '#000000',
  'simple-white': '#ffffff',
  'rounded-red': '#ef4444',
  'rounded-blue': '#3b82f6',
  'rounded-green': '#22c55e',
  'rounded-purple': '#a855f7',
  'rounded-orange': '#f97316',
  'rounded-pink': '#ec4899',
  'rounded-yellow': '#eab308',
  'rounded-teal': '#14b8a6',
};

export const FRAME_GRADIENT = ['#f97316', '#ec4899'] as const;

export interface FrameSpec {
  /** null = no frame. */
  kind: null | 'color' | 'gradient';
  color: string;
  radius: number;
  border: number;
}

export function frameSpec(options: any): FrameSpec {
  const frame: string = typeof options?.frame === 'string' ? options.frame : 'none';
  if (!frame || frame === 'none') return { kind: null, color: 'transparent', radius: 0, border: 0 };
  const radius = frame.startsWith('simple-') ? 8 : 32;
  if (frame === 'gradient-sunset') return { kind: 'gradient', color: FRAME_GRADIENT[0], radius, border: LAYOUT_BORDER };
  const color = FRAME_COLORS[frame] ?? (/^#[0-9a-f]{3,8}$/i.test(frame) ? frame : '#8b5cf6');
  return { kind: 'color', color, radius, border: LAYOUT_BORDER };
}

export interface TextSpec {
  text: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  color: string;
  size: number;
  font: string;
}

export function textSpec(options: any): TextSpec | null {
  const text = typeof options?.additionalText === 'string' ? options.additionalText.trim() : '';
  if (!text) return null;
  const pos = options?.textPosition;
  const size = Number(options?.textSize);
  return {
    text,
    position: pos === 'top' || pos === 'left' || pos === 'right' ? pos : 'bottom',
    color: options?.textColor || '#9C3AAF',
    size: Number.isFinite(size) && size > 0 ? size : 18,
    font: options?.textFont || 'Inter',
  };
}

export function hasOverlay(options: any): boolean {
  return frameSpec(options).kind !== null || textSpec(options) !== null;
}

export function frameBackground(options: any): string | null {
  return options?.frameTransparent ? null : (options?.frameBackgroundColor || '#FFFFFF');
}

/* ───────────── Vector composition ───────────── */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function fontStack(font: string) {
  return `'${font.replace(/'/g, '')}', 'Be Vietnam Pro', Arial, Helvetica, sans-serif`;
}

let measureCtx: CanvasRenderingContext2D | null = null;
function measure(text: string, spec: TextSpec): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * spec.size * 0.6;
  measureCtx.font = `700 ${spec.size}px ${fontStack(spec.font)}`;
  return measureCtx.measureText(text).width;
}

/** Greedy word wrap to `maxWidth` (long words are broken by character). */
function wrapLines(spec: TextSpec, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of spec.text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(candidate, spec) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      let rest = word;
      while (measure(rest, spec) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && measure(rest.slice(0, cut), spec) > maxWidth) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines.filter((l, i, all) => l || all.length === 1);
}

function el(name: string, attrs: Record<string, string | number>) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** The plain code as an SVG element (from qr-code-styling, logo embedded as a data URL). */
async function qrSvgElement(data: string, options: any, size: number): Promise<SVGSVGElement> {
  const qr = new QRCodeStyling(buildStylingOptions(data, options, size));
  const blob = await qr.getRawData('svg');
  if (!blob || !(blob instanceof Blob)) throw new Error('Không tạo được SVG của mã QR.');
  const doc = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.nodeName.toLowerCase() !== 'svg') throw new Error('SVG không hợp lệ.');
  return document.importNode(svg, true) as unknown as SVGSVGElement;
}

/**
 * A standalone vector SVG: the code is exactly `size` px wide, frame and text are native
 * <rect>/<text> laid out like the on-screen preview (scaled from its 280px code).
 */
export async function composeSvg(data: string, options: any, size: number): Promise<{ svg: string; width: number; height: number }> {
  const frame = frameSpec(options);
  const text = textSpec(options);
  const bg = frameBackground(options);
  const k = size / LAYOUT_QR;

  // Layout in preview px, scaled by k at the end.
  let lines: string[] = [];
  let textW = 0;
  let textH = 0;
  if (text) {
    const horizontal = text.position === 'left' || text.position === 'right';
    lines = horizontal ? [text.text.replace(/\s*\r?\n\s*/g, ' ')] : wrapLines(text, LAYOUT_QR);
    textW = Math.max(...lines.map(l => measure(l, text)));
    textH = lines.length * text.size * LINE_HEIGHT;
  }
  const horizontal = !!text && (text.position === 'left' || text.position === 'right');
  const contentW = text ? (horizontal ? LAYOUT_QR + LAYOUT_GAP + textW : Math.max(LAYOUT_QR, textW)) : LAYOUT_QR;
  const contentH = text ? (horizontal ? Math.max(LAYOUT_QR, textH) : LAYOUT_QR + LAYOUT_GAP + textH) : LAYOUT_QR;
  const inset = frame.border + LAYOUT_PADDING;
  const W = contentW + inset * 2;
  const H = contentH + inset * 2;

  let qrX = inset + (contentW - LAYOUT_QR) / 2;
  let qrY = inset + (contentH - LAYOUT_QR) / 2;
  let textX = inset + contentW / 2;
  let textY = inset;
  if (text) {
    if (text.position === 'top') { qrY = inset + textH + LAYOUT_GAP; textY = inset; }
    if (text.position === 'bottom') { qrY = inset; textY = inset + LAYOUT_QR + LAYOUT_GAP; }
    if (text.position === 'left') { qrX = inset + textW + LAYOUT_GAP; textX = inset + textW / 2; textY = inset + (contentH - textH) / 2; }
    if (text.position === 'right') { qrX = inset; textX = inset + LAYOUT_QR + LAYOUT_GAP + textW / 2; textY = inset + (contentH - textH) / 2; }
  }

  const width = Math.round(W * k);
  const height = Math.round(H * k);
  const root = el('svg', { xmlns: SVG_NS, width, height, viewBox: `0 0 ${W} ${H}` });

  if (frame.kind === 'gradient') {
    const defs = el('defs', {});
    const grad = el('linearGradient', { id: 'qr-frame-gradient', x1: '0', y1: '0', x2: '1', y2: '1' });
    grad.appendChild(el('stop', { offset: '0', 'stop-color': FRAME_GRADIENT[0] }));
    grad.appendChild(el('stop', { offset: '1', 'stop-color': FRAME_GRADIENT[1] }));
    defs.appendChild(grad);
    root.appendChild(defs);
  }

  const half = frame.border / 2;
  root.appendChild(el('rect', {
    x: half,
    y: half,
    width: W - frame.border,
    height: H - frame.border,
    rx: Math.max(0, frame.radius - half),
    fill: bg ?? 'none',
    ...(frame.kind
      ? { stroke: frame.kind === 'gradient' ? 'url(#qr-frame-gradient)' : frame.color, 'stroke-width': frame.border }
      : {}),
  }));

  const code = await qrSvgElement(data, options, size);
  code.setAttribute('x', String(qrX));
  code.setAttribute('y', String(qrY));
  code.setAttribute('width', String(LAYOUT_QR));
  code.setAttribute('height', String(LAYOUT_QR));
  code.setAttribute('viewBox', `0 0 ${size} ${size}`);
  root.appendChild(code);

  if (text) {
    const t = el('text', {
      'text-anchor': 'middle',
      'font-family': fontStack(text.font),
      'font-weight': 700,
      'font-size': text.size,
      fill: text.color,
    });
    lines.forEach((line, i) => {
      const span = el('tspan', { x: textX, y: textY + text.size * LINE_HEIGHT * i + text.size * (LINE_HEIGHT / 2 + 0.35) });
      span.textContent = line;
      t.appendChild(span);
    });
    root.appendChild(t);
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(root)}`;
  return { svg, width, height };
}

async function rasterize(svg: string, width: number, height: number, format: 'png' | 'jpeg'): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Không dựng được ảnh từ SVG.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas.');
    if (format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Không xuất được ảnh.'))), `image/${format}`, 0.95);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Downloads the code. The code part is always `qrSize` px (default 1000) with a 4-module quiet
 * zone; frame and text are drawn as vectors around it, so SVG stays a true vector file.
 */
export async function downloadQR(data: string, options: any, format: ExportFormat, fileName: string): Promise<void> {
  const size = exportSizeOf(options);
  if (!hasOverlay(options)) {
    const exporter = new QRCodeStyling(buildStylingOptions(data, options, size));
    await exporter.download({ name: fileName, extension: format });
    return;
  }
  const { svg, width, height } = await composeSvg(data, options, size);
  const ext = format === 'jpeg' ? 'jpeg' : format;
  if (format === 'svg') {
    saveBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileName}.svg`);
    return;
  }
  saveBlob(await rasterize(svg, width, height, format), `${fileName}.${ext}`);
}
