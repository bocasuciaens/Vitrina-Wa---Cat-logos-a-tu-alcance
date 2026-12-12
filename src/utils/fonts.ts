import { StoreFontFamily } from '../types/catalog';

export interface FontOption {
  id: StoreFontFamily;
  label: string;
  category: 'sans-serif' | 'serif';
  weights: string;
}

export const FONT_OPTIONS: FontOption[] = [
  { id: 'Inter', label: 'Inter', category: 'sans-serif', weights: '400;500;600;700;800' },
  {
    id: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    category: 'sans-serif',
    weights: '400;500;600;700;800',
  },
  { id: 'Poppins', label: 'Poppins', category: 'sans-serif', weights: '400;500;600;700;800' },
  {
    id: 'Montserrat',
    label: 'Montserrat',
    category: 'sans-serif',
    weights: '400;500;600;700;800',
  },
  { id: 'DM Sans', label: 'DM Sans', category: 'sans-serif', weights: '400;500;600;700' },
  { id: 'Roboto', label: 'Roboto', category: 'sans-serif', weights: '400;500;700' },
  {
    id: 'Playfair Display',
    label: 'Playfair Display',
    category: 'serif',
    weights: '400;500;600;700;800',
  },
  { id: 'Lora', label: 'Lora', category: 'serif', weights: '400;500;600;700' },
  {
    id: 'Space Grotesk',
    label: 'Space Grotesk',
    category: 'sans-serif',
    weights: '400;500;600;700',
  },
  {
    id: 'Merriweather',
    label: 'Merriweather',
    category: 'serif',
    weights: '400;700',
  },
];

export const DEFAULT_FONT_FAMILY: StoreFontFamily = 'Inter';

export function normalizeFontFamily(raw?: string): StoreFontFamily {
  const found = FONT_OPTIONS.find((f) => f.id === raw);
  return found ? found.id : DEFAULT_FONT_FAMILY;
}

export function getFontOption(font?: string): FontOption {
  const id = normalizeFontFamily(font);
  return FONT_OPTIONS.find((f) => f.id === id) || FONT_OPTIONS[0];
}

export function getFontStack(font?: string): string {
  const option = getFontOption(font);
  const fallback =
    option.category === 'serif'
      ? 'Georgia, Cambria, "Times New Roman", serif'
      : 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  return `'${option.id}', ${fallback}`;
}

export function getGoogleFontUrl(font?: string): string {
  const option = getFontOption(font);
  const familySlug = option.id.replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?family=${familySlug}:wght@${option.weights}&display=swap`;
}

export function getAllGoogleFontsUrl(): string {
  const families = FONT_OPTIONS.map(
    (option) => `family=${option.id.replace(/\s+/g, '+')}:wght@${option.weights}`
  ).join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
