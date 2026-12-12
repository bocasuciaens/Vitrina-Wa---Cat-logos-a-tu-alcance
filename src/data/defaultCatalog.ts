import {
  AboutConfig,
  CatalogData,
  ColorPaletteOption,
  SpecialistConfig,
  TemplateId,
} from '../types/catalog';
import { DEFAULT_FONT_FAMILY, normalizeFontFamily } from '../utils/fonts';

export const DEFAULT_HERO_BANNER =
  '/src/assets/images/hero_cafe_bruma_1797032966415.jpg';

export const TEMPLATE_OPTIONS: Array<{
  id: TemplateId;
  label: string;
  shortLabel: string;
}> = [
  {
    id: 'catalogo-whatsapp-v1',
    label: 'Catálogo con Precios',
    shortLabel: 'Catálogo con Precios',
  },
  {
    id: 'escaparate-empresarial-v1',
    label: 'Escaparate Empresarial (Sin Precios)',
    shortLabel: 'Escaparate (Sin Precios)',
  },
  {
    id: 'servicios-citas-v1',
    label: 'Servicios y Citas (Consultorios y Salones)',
    shortLabel: 'Servicios y Citas',
  },
];

export const COLOR_PALETTES: ColorPaletteOption[] = [
  { id: 'crimson', name: 'Carmesí', hex: '#E11D48' },
  { id: 'emerald', name: 'Esmeralda', hex: '#059669' },
  { id: 'terracotta', name: 'Terracota', hex: '#EA580C' },
  { id: 'indigo', name: 'Índigo', hex: '#4F46E5' },
  { id: 'amber', name: 'Ámbar', hex: '#D97706' },
  { id: 'teal', name: 'Turquesa', hex: '#0D9488' },
  { id: 'plum', name: 'Ciruela', hex: '#9333EA' },
  { id: 'graphite', name: 'Grafito', hex: '#18181B' },
];

export const BACKGROUND_PRESETS: ColorPaletteOption[] = [
  { id: 'cream', name: 'Crema', hex: '#FDF8F6' },
  { id: 'sand', name: 'Arena', hex: '#F5F5F4' },
  { id: 'mint', name: 'Menta suave', hex: '#F0FDF4' },
  { id: 'ice', name: 'Azul hielo', hex: '#F0F9FF' },
];

export const MIN_DIFFERENTIATORS = 1;
export const MAX_DIFFERENTIATORS = 6;
export const MAX_PRODUCTS = 20;

export const DEFAULT_ABOUT_CONFIG: AboutConfig = {
  text: 'Diseñamos y fabricamos soluciones a medida para marcas, comercios y espacios corporativos con acabados duraderos, entrega puntual y asesoría personalizada.',
  differentiators: [
    {
      id: 'diff-1',
      title: 'Fabricación a la medida',
      description:
        'Adaptamos dimensiones, materiales y acabados exactamente a las necesidades de tu proyecto.',
    },
    {
      id: 'diff-2',
      title: 'Cotización en menos de 2 h',
      description:
        'Atención directa por WhatsApp con tiempos de entrega claros y ficha técnica detallada.',
    },
    {
      id: 'diff-3',
      title: 'Garantía y soporte directo',
      description:
        'Acompañamiento desde el diseño inicial hasta la instalación o envío asegurado.',
    },
  ],
};

export const DEFAULT_SPECIALIST_CONFIG: SpecialistConfig = {
  about:
    'Atención profesional enfocada en resultados naturales, diagnóstico personalizado y protocolos clínicos de alta precisión en un espacio tranquilo y privado.',
  credentials: 'Céd. Prof. 8492014 · Certificación en Atención Clínica Integral',
};

export const DEFAULT_CATALOG_DATA: CatalogData = {
  templateId: 'catalogo-whatsapp-v1',
  plan: 'hosted',
  brand: {
    name: 'Café Bruma',
    tagline:
      'Café de especialidad tostado en casa y panadería artesanal de masa madre cada mañana.',
    logoUrl: '',
    primaryColor: '#E11D48',
    theme: 'light',
    backgroundColor: '#FFFFFF',
    fontFamily: DEFAULT_FONT_FAMILY,
  },
  hero: {
    headline: 'Tueste fresco y horneado artesanal directo a tu mesa',
    bannerUrl: DEFAULT_HERO_BANNER,
    ctaText: 'Explorar menú',
    badgeText: 'Envíos el mismo día · Pedidos hasta las 19:00',
  },
  about: DEFAULT_ABOUT_CONFIG,
  specialist: DEFAULT_SPECIALIST_CONFIG,
  products: [
    {
      id: 'prod-cold-brew',
      name: 'Cold Brew Origen 355 ml',
      category: 'Bebidas',
      price: 85,
      description:
        'Extracción en frío de 18 horas con notas a cacao y avellana tostada.',
      imageUrl: '/src/assets/images/product_cold_brew_1797032966863.jpg',
      available: true,
      badge: 'Nuevo',
      duration: '30 min',
    },
    {
      id: 'prod-croissant',
      name: 'Croissant de Masa Madre',
      category: 'Panadería',
      price: 68,
      description:
        'Laminado tradicional con mantequilla francesa fermentado 48 horas.',
      imageUrl: '/src/assets/images/product_croissant_artisan_1797032967524.jpg',
      available: true,
      badge: 'Sobre pedido',
      duration: '45 min',
    },
    {
      id: 'prod-matcha',
      name: 'Matcha Latte Ceremonial',
      category: 'Bebidas',
      price: 92,
      description:
        'Té verde japonés grado ceremonial batido con leche de avena orgánica.',
      imageUrl: '/src/assets/images/product_matcha_ceramica_1797032968127.jpg',
      available: true,
      badge: '',
      duration: '60 min',
    },
  ],
  contact: {
    whatsapp: '5215512345678',
    deliveryModes: ['pickup', 'delivery'],
    address:
      'Calle Colima 184, Col. Roma Norte · Entregas en zona centro y poniente',
    mapsUrl: 'https://maps.google.com/?q=Roma+Norte+CDMX',
    hours: 'Lun a Sáb 08:00 – 20:00 · Dom 09:00 – 16:00',
    bankTransfer: '',
    customDomain: '',
    instagram: 'https://instagram.com/cafebruma',
    facebook: '',
    tiktok: '',
  },
};

export function normalizeCatalogData(raw: Partial<CatalogData>): CatalogData {
  const validTemplate: TemplateId =
    raw.templateId === 'escaparate-empresarial-v1' ||
    raw.templateId === 'servicios-citas-v1'
      ? raw.templateId
      : 'catalogo-whatsapp-v1';

  const rawTheme = raw.brand?.theme;
  const validTheme =
    rawTheme === 'dark' || rawTheme === 'custom' ? rawTheme : 'light';
  const defaultBg = validTheme === 'dark' ? '#0F172A' : '#FFFFFF';
  const rawBg =
    typeof raw.brand?.backgroundColor === 'string' &&
    raw.brand.backgroundColor.trim()
      ? raw.brand.backgroundColor
      : defaultBg;

  const diffs = raw.about?.differentiators;
  const normalizedDiffs =
    Array.isArray(diffs) && diffs.length >= MIN_DIFFERENTIATORS
      ? diffs.slice(0, MAX_DIFFERENTIATORS).map((d, i) => ({
          id: d?.id || `diff-${i + 1}`,
          title: d?.title ?? '',
          description: d?.description ?? '',
        }))
      : DEFAULT_ABOUT_CONFIG.differentiators;

  const rawProducts = Array.isArray(raw.products)
    ? raw.products.slice(0, MAX_PRODUCTS)
    : DEFAULT_CATALOG_DATA.products;

  return {
    templateId: validTemplate,
    plan: raw.plan || 'hosted',
    brand: {
      ...DEFAULT_CATALOG_DATA.brand,
      ...(raw.brand || {}),
      theme: validTheme,
      backgroundColor: rawBg,
      fontFamily: normalizeFontFamily(raw.brand?.fontFamily),
    },
    hero: {
      ...DEFAULT_CATALOG_DATA.hero,
      ...(raw.hero || {}),
    },
    about: {
      text: raw.about?.text ?? DEFAULT_ABOUT_CONFIG.text,
      differentiators: normalizedDiffs,
    },
    specialist: {
      about: raw.specialist?.about ?? DEFAULT_SPECIALIST_CONFIG.about,
      credentials:
        raw.specialist?.credentials ?? DEFAULT_SPECIALIST_CONFIG.credentials,
    },
    products: rawProducts.map((p) => ({
      id: p.id || `item-${Math.random().toString(36).slice(2, 8)}`,
      name: p.name ?? '',
      category: p.category ?? 'General',
      price: typeof p.price === 'number' ? p.price : Number(p.price) || 0,
      description: p.description ?? '',
      imageUrl: p.imageUrl ?? '',
      available: p.available !== false,
      badge: p.badge ?? '',
      duration: p.duration ?? '45 min',
    })),
    contact: {
      ...DEFAULT_CATALOG_DATA.contact,
      ...(raw.contact || {}),
      bankTransfer:
        typeof raw.contact?.bankTransfer === 'string'
          ? raw.contact.bankTransfer
          : '',
      customDomain:
        typeof raw.contact?.customDomain === 'string'
          ? raw.contact.customDomain
          : '',
      deliveryModes: Array.isArray(raw.contact?.deliveryModes)
        ? raw.contact.deliveryModes
        : DEFAULT_CATALOG_DATA.contact.deliveryModes,
    },
  };
}
