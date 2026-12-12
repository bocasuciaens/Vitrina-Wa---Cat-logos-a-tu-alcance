import {
  Check,
  Clock,
  Globe,
  Image as ImageIcon,
  MapPin,
  Moon,
  Paintbrush,
  Palette,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Sun,
  Trash2,
  Type,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BACKGROUND_PRESETS,
  COLOR_PALETTES,
  DEFAULT_HERO_BANNER,
  MAX_DIFFERENTIATORS,
  MAX_PRODUCTS,
  MIN_DIFFERENTIATORS,
} from '../data/defaultCatalog';
import {
  CatalogData,
  CatalogProduct,
  DeliveryMode,
  DifferentiatorItem,
  EditorTab,
} from '../types/catalog';
import { normalizeHex, parseAndNormalizeHex } from '../utils/color';
import {
  FONT_OPTIONS,
  getAllGoogleFontsUrl,
  getFontStack,
  normalizeFontFamily,
} from '../utils/fonts';
import { ImageField } from './ImageField';

interface EditorPanelProps {
  catalog: CatalogData;
  activeTab: EditorTab;
  onChangeTab: (tab: EditorTab) => void;
  onChangeCatalog: (updater: (prev: CatalogData) => CatalogData) => void;
}

export function EditorPanel({
  catalog,
  activeTab,
  onChangeTab,
  onChangeCatalog,
}: EditorPanelProps) {
  const isCatalog = catalog.templateId === 'catalogo-whatsapp-v1';
  const isShowcase = catalog.templateId === 'escaparate-empresarial-v1';
  const isServices = catalog.templateId === 'servicios-citas-v1';

  const tabs: Array<{ id: EditorTab; label: string; icon: typeof Palette }> = [
    { id: 'identity', label: 'Identidad', icon: Palette },
    {
      id: 'hero',
      label: isShowcase
        ? 'Portada y Nosotros'
        : isServices
        ? 'Portada y Especialista'
        : 'Portada',
      icon: isServices ? Stethoscope : ImageIcon,
    },
    {
      id: 'catalog',
      label: isShowcase
        ? 'Productos / Soluciones'
        : isServices
        ? 'Servicios'
        : 'Catálogo',
      icon: isServices ? Clock : ShoppingBag,
    },
    { id: 'contact', label: 'Contacto', icon: Phone },
  ];

  const normalizedPrimary = normalizeHex(catalog.brand.primaryColor);
  const normalizedBg = normalizeHex(
    catalog.brand.backgroundColor ||
      (catalog.brand.theme === 'dark' ? '#0F172A' : '#FFFFFF'),
    '#FFFFFF'
  );

  const [primaryHexInput, setPrimaryHexInput] = useState(normalizedPrimary);
  const [bgHexInput, setBgHexInput] = useState(normalizedBg);
  const primaryHexInputRef = useRef<HTMLInputElement | null>(null);
  const bgHexInputRef = useRef<HTMLInputElement | null>(null);

  const selectedFont = normalizeFontFamily(catalog.brand.fontFamily);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const linkId = 'vitrinawa-editor-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = getAllGoogleFontsUrl();
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (document.activeElement !== primaryHexInputRef.current) {
      setPrimaryHexInput(normalizedPrimary);
    }
  }, [normalizedPrimary]);

  useEffect(() => {
    if (document.activeElement !== bgHexInputRef.current) {
      setBgHexInput(normalizedBg);
    }
  }, [normalizedBg]);

  const isBasePaletteColor = COLOR_PALETTES.some(
    (p) => p.hex.toUpperCase() === normalizedPrimary
  );
  const isCustomPrimaryActive = !isBasePaletteColor;

  const handlePrimaryHexChange = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, '');
    setPrimaryHexInput(cleaned);
    const parsed = parseAndNormalizeHex(cleaned);
    if (parsed) {
      updateBrand('primaryColor', parsed);
      const stripped = cleaned.replace(/^#/, '');
      if (stripped.length === 6) {
        setPrimaryHexInput(parsed);
      }
    }
  };

  const handlePrimaryHexBlur = () => {
    const parsed = parseAndNormalizeHex(primaryHexInput);
    if (parsed) {
      updateBrand('primaryColor', parsed);
      setPrimaryHexInput(parsed);
    } else {
      setPrimaryHexInput(normalizedPrimary);
    }
  };

  const handleBgHexChange = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, '');
    setBgHexInput(cleaned);
    const parsed = parseAndNormalizeHex(cleaned);
    if (parsed) {
      onChangeCatalog((prev) => ({
        ...prev,
        brand: {
          ...prev.brand,
          theme: 'custom',
          backgroundColor: parsed,
        },
      }));
      const stripped = cleaned.replace(/^#/, '');
      if (stripped.length === 6) {
        setBgHexInput(parsed);
      }
    }
  };

  const handleBgHexBlur = () => {
    const parsed = parseAndNormalizeHex(bgHexInput);
    if (parsed) {
      onChangeCatalog((prev) => ({
        ...prev,
        brand: {
          ...prev.brand,
          theme: 'custom',
          backgroundColor: parsed,
        },
      }));
      setBgHexInput(parsed);
    } else {
      setBgHexInput(normalizedBg);
    }
  };

  const updateBrand = <K extends keyof CatalogData['brand']>(
    key: K,
    value: CatalogData['brand'][K]
  ) => {
    onChangeCatalog((prev) => ({
      ...prev,
      brand: { ...prev.brand, [key]: value },
    }));
  };

  const setThemeMode = (mode: 'light' | 'dark' | 'custom') => {
    onChangeCatalog((prev) => {
      if (mode === 'light') {
        return {
          ...prev,
          brand: { ...prev.brand, theme: 'light', backgroundColor: '#FFFFFF' },
        };
      }
      if (mode === 'dark') {
        return {
          ...prev,
          brand: { ...prev.brand, theme: 'dark', backgroundColor: '#0F172A' },
        };
      }
      const currentBg = normalizeHex(prev.brand.backgroundColor || '#FFFFFF', '#FFFFFF');
      const nextCustomBg =
        currentBg === '#FFFFFF' || currentBg === '#0F172A'
          ? BACKGROUND_PRESETS[0].hex
          : currentBg;
      return {
        ...prev,
        brand: {
          ...prev.brand,
          theme: 'custom',
          backgroundColor: nextCustomBg,
        },
      };
    });
  };

  const updateHero = <K extends keyof CatalogData['hero']>(
    key: K,
    value: CatalogData['hero'][K]
  ) => {
    onChangeCatalog((prev) => ({
      ...prev,
      hero: { ...prev.hero, [key]: value },
    }));
  };

  const updateAboutText = (text: string) => {
    onChangeCatalog((prev) => ({
      ...prev,
      about: { ...prev.about, text },
    }));
  };

  const updateDifferentiator = (
    index: number,
    patch: Partial<DifferentiatorItem>
  ) => {
    onChangeCatalog((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        differentiators: prev.about.differentiators.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const addDifferentiator = () => {
    onChangeCatalog((prev) => {
      if (prev.about.differentiators.length >= MAX_DIFFERENTIATORS) return prev;
      return {
        ...prev,
        about: {
          ...prev.about,
          differentiators: [
            ...prev.about.differentiators,
            {
              id: `diff-${Date.now()}`,
              title: '',
              description: '',
            },
          ],
        },
      };
    });
  };

  const removeDifferentiator = (index: number) => {
    onChangeCatalog((prev) => {
      if (prev.about.differentiators.length <= MIN_DIFFERENTIATORS) return prev;
      return {
        ...prev,
        about: {
          ...prev.about,
          differentiators: prev.about.differentiators.filter(
            (_, idx) => idx !== index
          ),
        },
      };
    });
  };

  const updateSpecialist = <K extends keyof CatalogData['specialist']>(
    key: K,
    value: CatalogData['specialist'][K]
  ) => {
    onChangeCatalog((prev) => ({
      ...prev,
      specialist: { ...prev.specialist, [key]: value },
    }));
  };

  const updateContact = <K extends keyof CatalogData['contact']>(
    key: K,
    value: CatalogData['contact'][K]
  ) => {
    onChangeCatalog((prev) => ({
      ...prev,
      contact: { ...prev.contact, [key]: value },
    }));
  };

  const toggleDeliveryMode = (mode: DeliveryMode) => {
    const current = catalog.contact.deliveryModes;
    const exists = current.includes(mode);
    const next = exists
      ? current.filter((m) => m !== mode)
      : [...current, mode];
    updateContact('deliveryModes', next);
  };

  const addProduct = () => {
    onChangeCatalog((prev) => {
      if (prev.products.length >= MAX_PRODUCTS) return prev;
      const newProduct: CatalogProduct = {
        id: `item-${Date.now()}`,
        name: isServices
          ? 'Nuevo servicio'
          : isShowcase
          ? 'Nueva solución'
          : 'Nuevo producto',
        category: 'General',
        price: isServices ? 0 : 100,
        description: isServices
          ? 'Atención personalizada enfocada en tus objetivos.'
          : 'Descripción breve del elemento disponible.',
        imageUrl: '',
        available: true,
        badge: '',
        duration: '45 min',
      };
      return {
        ...prev,
        products: [newProduct, ...prev.products],
      };
    });
  };

  const updateProduct = (id: string, patch: Partial<CatalogProduct>) => {
    onChangeCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removeProduct = (id: string) => {
    onChangeCatalog((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  };

  const maxDescLength = isCatalog ? 90 : 140;
  const isAtProductLimit = catalog.products.length >= MAX_PRODUCTS;
  const isAtDiffLimit =
    catalog.about.differentiators.length >= MAX_DIFFERENTIATORS;
  const itemLabelPlural = isServices
    ? 'Servicios'
    : isShowcase
    ? 'Soluciones'
    : 'Productos';

  return (
    <aside className="w-full lg:w-[460px] xl:w-[490px] shrink-0 bg-white border-r border-slate-200 flex flex-col lg:h-[calc(100vh-4rem)]">
      {/* 4-Tab Bar */}
      <nav
        className="flex items-center border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1 shrink-0 overflow-x-auto studio-scroll"
        aria-label="Secciones del editor"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 py-2.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable Editor Content */}
      <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-6">
        {activeTab === 'identity' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Identidad del negocio
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Define el nombre, logotipo y apariencia visual de tu página.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="brand-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Nombre del negocio
              </label>
              <input
                id="brand-name"
                type="text"
                value={catalog.brand.name}
                onChange={(e) => updateBrand('name', e.target.value)}
                placeholder="Ej. Café Bruma"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="brand-tagline"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Eslogan
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {catalog.brand.tagline.length}/120
                </span>
              </div>
              <textarea
                id="brand-tagline"
                rows={2}
                maxLength={120}
                value={catalog.brand.tagline}
                onChange={(e) =>
                  updateBrand('tagline', e.target.value.slice(0, 120))
                }
                placeholder="Describe tu propuesta de valor en una frase breve"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 resize-none"
              />
            </div>

            <ImageField
              label="Logo del negocio"
              value={catalog.brand.logoUrl}
              onChange={(val) => updateBrand('logoUrl', val)}
              helperText="Formato cuadrado recomendado. Si está vacío se mostrará un monograma con la inicial."
              aspect="square"
            />

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Color principal
                </span>
                <span className="text-xs font-mono text-slate-500 uppercase tabular-nums">
                  {normalizedPrimary}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {COLOR_PALETTES.map((palette) => {
                  const selected =
                    normalizedPrimary === palette.hex.toUpperCase();
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => updateBrand('primaryColor', palette.hex)}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: palette.hex }}
                      >
                        {selected && <Check className="w-2.5 h-2.5 text-white" />}
                      </span>
                      <span className="text-[11px] font-medium text-slate-700 truncate">
                        {palette.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <label
                  htmlFor="primary-color-picker"
                  className={`relative inline-flex items-center gap-2 px-3 py-1.5 border rounded-lg cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-slate-900/20 ${
                    isCustomPrimaryActive
                      ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 text-slate-900'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    id="primary-color-picker"
                    type="color"
                    value={normalizedPrimary}
                    onInput={(e) =>
                      updateBrand(
                        'primaryColor',
                        e.currentTarget.value.toUpperCase()
                      )
                    }
                    onChange={(e) =>
                      updateBrand(
                        'primaryColor',
                        e.currentTarget.value.toUpperCase()
                      )
                    }
                    className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Selector de color libre"
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-black/20 shrink-0 pointer-events-none"
                    style={{ backgroundColor: normalizedPrimary }}
                  />
                  <span className="text-xs font-semibold whitespace-nowrap pointer-events-none">
                    Color libre
                  </span>
                  {isCustomPrimaryActive && (
                    <Check className="w-3.5 h-3.5 text-slate-900 shrink-0 pointer-events-none" />
                  )}
                </label>

                <input
                  ref={primaryHexInputRef}
                  type="text"
                  value={primaryHexInput}
                  onChange={(e) => handlePrimaryHexChange(e.target.value)}
                  onBlur={handlePrimaryHexBlur}
                  maxLength={12}
                  placeholder="#1E40AF"
                  aria-label="Código hexadecimal de color principal"
                  className="w-28 px-2.5 py-1.5 text-xs font-mono uppercase tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <span className="block text-xs font-semibold text-slate-700">
                Tema de la página
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    catalog.brand.theme === 'light'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  Claro (Light)
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    catalog.brand.theme === 'dark'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  Oscuro (Dark)
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('custom')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    catalog.brand.theme === 'custom'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5 shrink-0" />
                  Personalizado
                </button>
              </div>

              {catalog.brand.theme === 'custom' && (
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700">
                      Fondo personalizado
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 uppercase tabular-nums">
                      {normalizedBg}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {BACKGROUND_PRESETS.map((preset) => {
                      const selected =
                        normalizedBg === preset.hex.toUpperCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChangeCatalog((prev) => ({
                              ...prev,
                              brand: {
                                ...prev.brand,
                                theme: 'custom',
                                backgroundColor: preset.hex,
                              },
                            }))
                          }
                          className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            selected
                              ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: preset.hex }}
                          >
                            {selected && (
                              <Check className="w-2.5 h-2.5 text-slate-900" />
                            )}
                          </span>
                          <span className="text-[11px] font-medium text-slate-700 truncate">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label
                      htmlFor="bg-color-picker"
                      className="relative inline-flex items-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg bg-white cursor-pointer hover:bg-slate-50 focus-within:ring-2 focus-within:ring-slate-900/20"
                    >
                      <input
                        id="bg-color-picker"
                        type="color"
                        value={normalizedBg}
                        onInput={(e) => {
                          const nextBg = e.currentTarget.value.toUpperCase();
                          onChangeCatalog((prev) => ({
                            ...prev,
                            brand: {
                              ...prev.brand,
                              theme: 'custom',
                              backgroundColor: nextBg,
                            },
                          }));
                        }}
                        onChange={(e) => {
                          const nextBg = e.currentTarget.value.toUpperCase();
                          onChangeCatalog((prev) => ({
                            ...prev,
                            brand: {
                              ...prev.brand,
                              theme: 'custom',
                              backgroundColor: nextBg,
                            },
                          }));
                        }}
                        className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer"
                        aria-label="Selector de color de fondo"
                      />
                      <span
                        className="w-5 h-5 rounded-md border border-slate-300 shrink-0 pointer-events-none"
                        style={{ backgroundColor: normalizedBg }}
                      />
                      <span className="text-xs font-medium text-slate-700 whitespace-nowrap pointer-events-none">
                        Color libre
                      </span>
                    </label>

                    <input
                      ref={bgHexInputRef}
                      type="text"
                      value={bgHexInput}
                      onChange={(e) => handleBgHexChange(e.target.value)}
                      onBlur={handleBgHexBlur}
                      maxLength={12}
                      placeholder="#FDF8F6"
                      aria-label="Código hexadecimal de fondo personalizado"
                      className="w-28 px-2.5 py-1.5 text-xs font-mono uppercase tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-slate-400" />
                  Tipografía
                </span>
                <span className="text-[11px] font-medium text-slate-500 truncate">
                  {selectedFont}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {FONT_OPTIONS.map((fontOpt) => {
                  const isSelected = selectedFont === fontOpt.id;
                  return (
                    <button
                      key={fontOpt.id}
                      type="button"
                      onClick={() => updateBrand('fontFamily', fontOpt.id)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 text-slate-900'
                          : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ fontFamily: getFontStack(fontOpt.id) }}
                      >
                        {fontOpt.label}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'hero' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {isShowcase
                  ? 'Portada y Nosotros'
                  : isServices
                  ? 'Portada y Especialista'
                  : 'Portada principal'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isShowcase
                  ? 'Configura la portada, presentación de la empresa y entre 1 y 6 diferenciadores clave.'
                  : isServices
                  ? 'Configura la portada, perfil profesional del especialista y ubicación del estudio.'
                  : 'Configura el encabezado destacado que verán tus clientes al abrir el enlace.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="hero-headline"
                className="block text-xs font-semibold text-slate-700"
              >
                Título principal
              </label>
              <textarea
                id="hero-headline"
                rows={2}
                value={catalog.hero.headline}
                onChange={(e) => updateHero('headline', e.target.value)}
                placeholder="Ej. Tueste fresco directo a tu mesa"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 resize-none"
              />
            </div>

            <ImageField
              label={isServices ? 'Foto de portada' : 'Imagen de portada'}
              value={catalog.hero.bannerUrl}
              onChange={(val) => updateHero('bannerUrl', val)}
              fallbackUrl={DEFAULT_HERO_BANNER}
              helperText="Si queda vacía, se aplicará automáticamente la imagen de portada predeterminada."
              aspect="wide"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="hero-cta"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Texto del botón principal
                </label>
                <input
                  id="hero-cta"
                  type="text"
                  value={catalog.hero.ctaText}
                  onChange={(e) => updateHero('ctaText', e.target.value)}
                  placeholder="Ej. Explorar servicios"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hero-badge"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Aviso rápido (opcional)
                </label>
                <input
                  id="hero-badge"
                  type="text"
                  value={catalog.hero.badgeText}
                  onChange={(e) => updateHero('badgeText', e.target.value)}
                  placeholder="Ej. Citas disponibles esta semana"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>
            </div>

            {/* Template 2: Sobre nosotros + 3 Diferenciadores */}
            {isShowcase && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="space-y-1.5">
                  <label
                    htmlFor="about-us-text"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Sobre nosotros
                  </label>
                  <textarea
                    id="about-us-text"
                    rows={3}
                    value={catalog.about.text}
                    onChange={(e) => updateAboutText(e.target.value)}
                    placeholder="Cuenta brevemente la historia, experiencia o especialidad de tu empresa."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 resize-none"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 tabular-nums">
                      <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                      Diferenciadores clave ({catalog.about.differentiators.length} / {MAX_DIFFERENTIATORS})
                    </span>
                  </div>

                  <div className="space-y-3">
                    {catalog.about.differentiators.map((diff, index) => (
                      <div
                        key={diff.id || index}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="block text-[11px] font-semibold text-slate-500 tabular-nums">
                            Diferenciador {index + 1}
                          </span>
                          {catalog.about.differentiators.length >
                            MIN_DIFFERENTIATORS && (
                            <button
                              type="button"
                              onClick={() => removeDifferentiator(index)}
                              aria-label={`Eliminar diferenciador ${index + 1}`}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={diff.title}
                          onChange={(e) =>
                            updateDifferentiator(index, {
                              title: e.target.value,
                            })
                          }
                          placeholder="Título corto"
                          className="w-full px-3 py-1.5 text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                        />
                        <textarea
                          rows={2}
                          value={diff.description}
                          onChange={(e) =>
                            updateDifferentiator(index, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Descripción breve"
                          className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 resize-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={addDifferentiator}
                      disabled={isAtDiffLimit}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        isAtDiffLimit
                          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar diferenciador
                    </button>
                    {isAtDiffLimit && (
                      <p className="text-[11px] font-medium text-amber-700 text-center">
                        Máximo {MAX_DIFFERENTIATORS} diferenciadores alcanzado
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Template 3: Sobre el especialista / estudio + Dirección + Maps */}
            {isServices && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="space-y-1.5">
                  <label
                    htmlFor="specialist-about"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Sobre el especialista / estudio
                  </label>
                  <textarea
                    id="specialist-about"
                    rows={3}
                    value={catalog.specialist.about}
                    onChange={(e) => updateSpecialist('about', e.target.value)}
                    placeholder="Describe la trayectoria, enfoque de atención y experiencia del consultorio o salón."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="specialist-credentials"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Cédula profesional o certificaciones (opcional)
                  </label>
                  <input
                    id="specialist-credentials"
                    type="text"
                    value={catalog.specialist.credentials}
                    onChange={(e) =>
                      updateSpecialist('credentials', e.target.value)
                    }
                    placeholder="Ej. Céd. Prof. 8492014 · Especialidad en..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="specialist-address"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Dirección del consultorio / salón
                  </label>
                  <textarea
                    id="specialist-address"
                    rows={2}
                    value={catalog.contact.address}
                    onChange={(e) => updateContact('address', e.target.value)}
                    placeholder="Calle, número, colonia y referencias"
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="specialist-maps"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    Enlace de Google Maps (botón destacado)
                  </label>
                  <input
                    id="specialist-maps"
                    type="url"
                    value={catalog.contact.mapsUrl}
                    onChange={(e) => updateContact('mapsUrl', e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {isServices
                      ? 'Servicios disponibles'
                      : isShowcase
                      ? 'Productos y soluciones'
                      : 'Productos del catálogo'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {itemLabelPlural} ({catalog.products.length} / {MAX_PRODUCTS}) ·{' '}
                    {catalog.products.filter((p) => p.available).length}{' '}
                    {isServices ? 'activos' : 'disponibles'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addProduct}
                  disabled={isAtProductLimit}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isAtProductLimit
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'text-white bg-slate-900 hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isServices ? 'Agregar servicio' : 'Agregar producto'}
                </button>
              </div>
              {isAtProductLimit && (
                <p className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                  Límite máximo de {MAX_PRODUCTS} elementos alcanzado. Elimina uno para agregar otro.
                </p>
              )}
            </div>

            {catalog.products.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-xl p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  {isServices
                    ? 'Aún no has agregado servicios'
                    : 'Tu catálogo aún no tiene elementos'}
                </p>
                <p className="text-xs text-slate-500">
                  {isServices
                    ? 'Agrega tu primer servicio para permitir citas por WhatsApp.'
                    : 'Agrega tu primer elemento para mostrarlo en tu página.'}
                </p>
                <button
                  type="button"
                  onClick={addProduct}
                  className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isServices ? 'Agregar primer servicio' : 'Agregar primero'}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
                {catalog.products.map((product, idx) => (
                  <div key={product.id} className="p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        {isServices ? `Servicio ${idx + 1}` : `Producto ${idx + 1}`}
                      </span>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.available}
                          onClick={() =>
                            updateProduct(product.id, {
                              available: !product.available,
                            })
                          }
                          className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              product.available ? 'bg-emerald-600' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                product.available ? 'translate-x-4.5' : 'translate-x-1'
                              }`}
                            />
                          </span>
                          <span
                            className={
                              product.available
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                            }
                          >
                            {isServices
                              ? product.available
                                ? 'Activo'
                                : 'Pausado'
                              : product.available
                              ? 'Disponible'
                              : 'Agotado'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => removeProduct(product.id)}
                          aria-label={`Eliminar ${product.name}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {isServices ? 'Nombre del servicio' : 'Nombre'}
                        </label>
                        <input
                          type="text"
                          value={product.name}
                          onChange={(e) =>
                            updateProduct(product.id, { name: e.target.value })
                          }
                          placeholder={
                            isServices
                              ? 'Ej. Limpieza facial profunda'
                              : 'Nombre del producto'
                          }
                          className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Categoría
                        </label>
                        <input
                          type="text"
                          value={product.category}
                          onChange={(e) =>
                            updateProduct(product.id, { category: e.target.value })
                          }
                          placeholder="Ej. General"
                          className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                        />
                      </div>

                      {isCatalog && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Precio
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={product.price}
                            onChange={(e) =>
                              updateProduct(product.id, {
                                price: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full px-3 py-1.5 text-sm tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                          />
                        </div>
                      )}

                      {isShowcase && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Etiqueta destacada (opcional)
                          </label>
                          <input
                            type="text"
                            value={product.badge || ''}
                            onChange={(e) =>
                              updateProduct(product.id, { badge: e.target.value })
                            }
                            placeholder="Ej. Sobre pedido, Nuevo"
                            className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                          />
                        </div>
                      )}

                      {isServices && (
                        <>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-600">
                              Duración estimada
                            </label>
                            <input
                              type="text"
                              value={product.duration || ''}
                              onChange={(e) =>
                                updateProduct(product.id, {
                                  duration: e.target.value,
                                })
                              }
                              placeholder="Ej. 45 min"
                              className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                            />
                          </div>

                          <div className="space-y-1 sm:col-span-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="block text-[11px] font-semibold text-slate-600">
                                Precio numérico opcional
                              </label>
                              <span className="text-[11px] text-slate-400">
                                0 o vacío = &quot;Previa valoración&quot;
                              </span>
                            </div>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={product.price || ''}
                              onChange={(e) =>
                                updateProduct(product.id, {
                                  price: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              placeholder="0 (Previa valoración)"
                              className="w-full px-3 py-1.5 text-sm tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Descripción corta
                        </label>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {product.description.length}/{maxDescLength}
                        </span>
                      </div>
                      <textarea
                        rows={2}
                        maxLength={maxDescLength}
                        value={product.description}
                        onChange={(e) =>
                          updateProduct(product.id, {
                            description: e.target.value.slice(0, maxDescLength),
                          })
                        }
                        placeholder="Describe ingredientes, alcance o detalle clave"
                        className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 resize-none"
                      />
                    </div>

                    <ImageField
                      label={
                        isServices ? 'Imagen del servicio (opcional)' : 'Imagen del producto'
                      }
                      value={product.imageUrl}
                      onChange={(val) =>
                        updateProduct(product.id, { imageUrl: val })
                      }
                      aspect="square"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Contacto y ubicación
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configura tu número de WhatsApp receptor, horarios y redes sociales.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-wa"
                className="block text-xs font-semibold text-slate-700"
              >
                Número de WhatsApp (código de país + número)
              </label>
              <input
                id="contact-wa"
                type="tel"
                value={catalog.contact.whatsapp}
                onChange={(e) => updateContact('whatsapp', e.target.value)}
                placeholder="Ej. 5215512345678"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              />
              <p className="text-[11px] text-slate-500">
                Solo dígitos con código de país (sin signos + ni espacios). Ej: 521... para México, 34... para España, 549... para Argentina.
              </p>
            </div>

            {isCatalog && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="block text-xs font-semibold text-slate-700">
                  Modalidades de entrega
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      catalog.contact.deliveryModes.includes('pickup')
                        ? 'border-slate-900 bg-slate-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={catalog.contact.deliveryModes.includes('pickup')}
                      onChange={() => toggleDeliveryMode('pickup')}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    Recoger en local
                  </label>

                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      catalog.contact.deliveryModes.includes('delivery')
                        ? 'border-slate-900 bg-slate-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={catalog.contact.deliveryModes.includes('delivery')}
                      onChange={() => toggleDeliveryMode('delivery')}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    Envío a domicilio
                  </label>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="contact-address"
                className="block text-xs font-semibold text-slate-700"
              >
                Dirección o zona de cobertura
              </label>
              <textarea
                id="contact-address"
                rows={2}
                value={catalog.contact.address}
                onChange={(e) => updateContact('address', e.target.value)}
                placeholder="Ej. Av. Reforma 220 · Entregas en zona centro"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-maps"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                Enlace de Google Maps
              </label>
              <input
                id="contact-maps"
                type="url"
                value={catalog.contact.mapsUrl}
                onChange={(e) => updateContact('mapsUrl', e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-hours"
                className="block text-xs font-semibold text-slate-700"
              >
                Horarios de atención
              </label>
              <input
                id="contact-hours"
                type="text"
                value={catalog.contact.hours}
                onChange={(e) => updateContact('hours', e.target.value)}
                placeholder="Lun a Sáb 09:00 – 19:00"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-bank-transfer"
                className="block text-xs font-semibold text-slate-700"
              >
                Datos para transferencia (CLABE / Banco, opcional)
              </label>
              <textarea
                id="contact-bank-transfer"
                rows={2}
                value={catalog.contact.bankTransfer || ''}
                onChange={(e) => updateContact('bankTransfer', e.target.value)}
                placeholder="Ej. Banco BBVA · CLABE: 0123 4567 8901 2345 67 · Titular: ..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 resize-none"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <label
                htmlFor="contact-custom-domain"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                Dominio propio (opcional)
              </label>
              <input
                id="contact-custom-domain"
                type="text"
                value={catalog.contact.customDomain || ''}
                onChange={(e) => updateContact('customDomain', e.target.value)}
                placeholder="ej. tunegocio.com"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                El dominio se compra a tu nombre en tu proveedor habitual y puede conectarse al publicar.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <span className="block text-xs font-semibold text-slate-700">
                Redes sociales (opcional)
              </span>

              <div className="space-y-1">
                <label
                  htmlFor="contact-ig"
                  className="block text-[11px] font-medium text-slate-500"
                >
                  Instagram
                </label>
                <input
                  id="contact-ig"
                  type="url"
                  value={catalog.contact.instagram}
                  onChange={(e) => updateContact('instagram', e.target.value)}
                  placeholder="https://instagram.com/tunegocio"
                  className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="contact-fb"
                  className="block text-[11px] font-medium text-slate-500"
                >
                  Facebook
                </label>
                <input
                  id="contact-fb"
                  type="url"
                  value={catalog.contact.facebook}
                  onChange={(e) => updateContact('facebook', e.target.value)}
                  placeholder="https://facebook.com/tunegocio"
                  className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="contact-tt"
                  className="block text-[11px] font-medium text-slate-500"
                >
                  TikTok
                </label>
                <input
                  id="contact-tt"
                  type="url"
                  value={catalog.contact.tiktok}
                  onChange={(e) => updateContact('tiktok', e.target.value)}
                  placeholder="https://tiktok.com/@tunegocio"
                  className="w-full px-3 py-1.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
