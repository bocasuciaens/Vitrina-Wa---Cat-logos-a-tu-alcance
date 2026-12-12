import { StoreTheme } from '../types/catalog';

export function parseAndNormalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function normalizeHex(hex: string, fallback = '#E11D48'): string {
  return parseAndNormalizeHex(hex) ?? fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  const num = parseInt(norm, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function isColorLight(bgHex: string): boolean {
  return relativeLuminance(hexToRgb(bgHex)) > 0.42;
}

export function getContrastTextColor(bgHex: string): '#FFFFFF' | '#0F172A' {
  return isColorLight(bgHex) ? '#0F172A' : '#FFFFFF';
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a.r * (1 - w) + b.r * w);
  const g = Math.round(a.g * (1 - w) + b.g * w);
  const bl = Math.round(a.b * (1 - w) + b.b * w);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export interface SurfacePalette {
  isLightBg: boolean;
  canvasBg: string;
  headerBg: string;
  surfaceBg: string;
  surfaceAltBg: string;
  inputBg: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  shadow: string;
}

export function resolveBackgroundHex(theme: StoreTheme, backgroundColor?: string): string {
  if (theme === 'dark') {
    return '#0F172A';
  }
  if (theme === 'custom') {
    return normalizeHex(backgroundColor || '#FFFFFF', '#FFFFFF');
  }
  return '#FFFFFF';
}

export function computeSurfacePalette(
  theme: StoreTheme,
  backgroundColor?: string
): SurfacePalette {
  const canvasBg = resolveBackgroundHex(theme, backgroundColor);
  const isLightBg = isColorLight(canvasBg);

  if (isLightBg) {
    const isPureWhite = canvasBg === '#FFFFFF';
    return {
      isLightBg: true,
      canvasBg,
      headerBg: hexToRgba(canvasBg, 0.9),
      surfaceBg: isPureWhite ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)',
      surfaceAltBg: 'rgba(15, 23, 42, 0.05)',
      inputBg: 'rgba(255, 255, 255, 0.85)',
      textColor: '#0F172A',
      mutedTextColor: 'rgba(15, 23, 42, 0.68)',
      borderColor: 'rgba(15, 23, 42, 0.1)',
      shadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    };
  }

  return {
    isLightBg: false,
    canvasBg,
    headerBg: hexToRgba(canvasBg, 0.9),
    surfaceBg: mixHex(canvasBg, '#FFFFFF', 0.07),
    surfaceAltBg: mixHex(canvasBg, '#FFFFFF', 0.13),
    inputBg: mixHex(canvasBg, '#FFFFFF', 0.11),
    textColor: '#F8FAFC',
    mutedTextColor: 'rgba(248, 250, 252, 0.74)',
    borderColor: 'rgba(248, 250, 252, 0.13)',
    shadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
  };
}
