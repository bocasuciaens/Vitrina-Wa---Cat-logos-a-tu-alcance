import {
  Award,
  Calendar,
  Clock,
  ExternalLink,
  Landmark,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_HERO_BANNER } from '../data/defaultCatalog';
import {
  AppointmentShift,
  CartItem,
  CatalogData,
  CatalogProduct,
  DeliveryMode,
  PreviewDevice,
} from '../types/catalog';
import {
  computeSurfacePalette,
  getContrastTextColor,
  hexToRgba,
  normalizeHex,
} from '../utils/color';
import {
  getFontStack,
  getGoogleFontUrl,
  normalizeFontFamily,
} from '../utils/fonts';
import {
  buildWhatsAppAppointmentUrl,
  buildWhatsAppOrderUrl,
  buildWhatsAppQuoteUrl,
  formatCurrency,
  sanitizeWhatsAppNumber,
} from '../utils/whatsapp';

interface StorefrontPreviewProps {
  catalog: CatalogData;
  device: PreviewDevice;
  standalone?: boolean;
}

function getTodayDateIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function StorefrontPreview({
  catalog,
  device,
  standalone = false,
}: StorefrontPreviewProps) {
  const isCatalog = catalog.templateId === 'catalogo-whatsapp-v1';
  const isShowcase = catalog.templateId === 'escaparate-empresarial-v1';
  const isServices = catalog.templateId === 'servicios-citas-v1';

  const palette = computeSurfacePalette(
    catalog.brand.theme,
    catalog.brand.backgroundColor
  );
  const isDark = !palette.isLightBg;
  const primary = normalizeHex(catalog.brand.primaryColor);
  const primaryContrast = getContrastTextColor(primary);
  const primarySoft = hexToRgba(primary, isDark ? 0.2 : 0.11);

  const [activeCategory, setActiveCategory] = useState<string>('Todos');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(
    {}
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryMode>(
    catalog.contact.deliveryModes[0] || 'pickup'
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Booking Modal state (Servicios y Citas)
  const [bookingService, setBookingService] = useState<CatalogProduct | null>(
    null
  );
  const [bookingName, setBookingName] = useState('');
  const [bookingDate, setBookingDate] = useState<string>(getTodayDateIso);
  const [bookingShift, setBookingShift] = useState<AppointmentShift>('Mañana');

  const catalogSectionRef = useRef<HTMLElement | null>(null);
  const contactSectionRef = useRef<HTMLElement | null>(null);

  const availableProducts = useMemo(
    () => catalog.products.filter((p) => p.available),
    [catalog.products]
  );

  const categories = useMemo(() => {
    const unique = new Set<string>();
    availableProducts.forEach((p) => {
      const cat = p.category.trim() || 'General';
      unique.add(cat);
    });
    return ['Todos', ...Array.from(unique)];
  }, [availableProducts]);

  useEffect(() => {
    if (!categories.includes(activeCategory)) {
      setActiveCategory('Todos');
    }
  }, [categories, activeCategory]);

  useEffect(() => {
    if (
      catalog.contact.deliveryModes.length > 0 &&
      !catalog.contact.deliveryModes.includes(selectedDelivery)
    ) {
      setSelectedDelivery(catalog.contact.deliveryModes[0]);
    }
  }, [catalog.contact.deliveryModes, selectedDelivery]);

  useEffect(() => {
    setBrokenImages({});
  }, [catalog.products, catalog.hero.bannerUrl, catalog.brand.logoUrl]);

  const selectedFont = normalizeFontFamily(catalog.brand.fontFamily);
  const selectedFontStack = getFontStack(selectedFont);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const linkId = 'vitrinawa-preview-font';
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    const href = getGoogleFontUrl(selectedFont);
    if (link.href !== href) {
      link.href = href;
    }
  }, [selectedFont]);

  // Close drawers when switching template
  useEffect(() => {
    setIsCartOpen(false);
    setBookingService(null);
  }, [catalog.templateId]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'Todos') return availableProducts;
    return availableProducts.filter(
      (p) => (p.category.trim() || 'General') === activeCategory
    );
  }, [availableProducts, activeCategory]);

  const cartItems: CartItem[] = useMemo(() => {
    return availableProducts
      .filter((p) => (cartQuantities[p.id] || 0) > 0)
      .map((product) => ({
        product,
        quantity: cartQuantities[product.id],
      }));
  }, [availableProducts, cartQuantities]);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const subtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [cartItems]
  );

  const updateQty = (productId: string, delta: number) => {
    setCartQuantities((prev) => {
      const next = (prev[productId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const whatsappDigits = sanitizeWhatsAppNumber(catalog.contact.whatsapp);
  const waOrderUrl = buildWhatsAppOrderUrl({
    whatsapp: catalog.contact.whatsapp,
    businessName: catalog.brand.name,
    customerName,
    deliveryMode: selectedDelivery,
    hasDeliveryModes: catalog.contact.deliveryModes.length > 0,
    deliveryAddress,
    notes: orderNotes,
    items: cartItems,
    total: subtotal,
  });

  const waBookingUrl = bookingService
    ? buildWhatsAppAppointmentUrl({
        whatsapp: catalog.contact.whatsapp,
        businessName: catalog.brand.name,
        serviceName: bookingService.name,
        duration: bookingService.duration,
        price: bookingService.price,
        customerName: bookingName,
        preferredDate: bookingDate,
        shift: bookingShift,
      })
    : '#';

  const isMobilePreview = !standalone && device === 'mobile';

  const theme = {
    canvas: 'bg-[var(--sp-bg)] text-[var(--sp-text)]',
    header: 'bg-[var(--sp-header)] border-[var(--sp-border)] text-[var(--sp-text)]',
    surface: 'bg-[var(--sp-surface)] border-[var(--sp-border)]',
    surfaceAlt: 'bg-[var(--sp-surface-alt)]',
    mutedText: 'text-[var(--sp-muted)]',
    divider: 'border-[var(--sp-border)]',
    input:
      'bg-[var(--sp-input)] border-[var(--sp-border)] text-[var(--sp-text)] placeholder:text-[var(--sp-muted)]',
  };

  const surfaceCssVars = {
    '--sp-bg': palette.canvasBg,
    '--sp-header': palette.headerBg,
    '--sp-surface': palette.surfaceBg,
    '--sp-surface-alt': palette.surfaceAltBg,
    '--sp-input': palette.inputBg,
    '--sp-text': palette.textColor,
    '--sp-muted': palette.mutedTextColor,
    '--sp-border': palette.borderColor,
    '--font-display': selectedFontStack,
    '--font-sans': selectedFontStack,
    fontFamily: selectedFontStack,
  } as CSSProperties;

  const heroImage = catalog.hero.bannerUrl || DEFAULT_HERO_BANNER;
  const businessTitle = catalog.brand.name.trim() || 'Tu Negocio';

  const navSectionLabel = isServices
    ? 'Servicios'
    : isShowcase
    ? 'Soluciones'
    : 'Catálogo';

  const diffCount = catalog.about.differentiators.length;
  const diffGridClass = isMobilePreview
    ? 'grid-cols-1'
    : diffCount === 1
    ? 'grid-cols-1'
    : diffCount === 2
    ? 'grid-cols-1 md:grid-cols-2'
    : 'grid-cols-1 md:grid-cols-3';

  const content = (
    <div
      style={surfaceCssVars}
      className={`relative min-h-full flex flex-col transition-colors duration-200 ${theme.canvas}`}
    >
      {/* Storefront Header */}
      <header
        className={`sticky top-0 z-20 backdrop-blur-md border-b px-5 h-16 flex items-center justify-between gap-4 ${theme.header}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {catalog.brand.logoUrl && !brokenImages['brand-logo'] ? (
            <img
              src={catalog.brand.logoUrl}
              alt={businessTitle}
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenImages((prev) => ({ ...prev, 'brand-logo': true }))
              }
              className="w-9 h-9 rounded-lg object-cover border border-black/10 shrink-0"
            />
          ) : (
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-bold text-sm shrink-0"
              style={{ backgroundColor: primary, color: primaryContrast }}
            >
              {businessTitle.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="font-display font-bold text-base tracking-tight truncate">
            {businessTitle}
          </span>
        </div>

        <nav className="flex items-center gap-3.5 sm:gap-5 shrink-0">
          <button
            type="button"
            onClick={() =>
              catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
            }
            className={`text-xs font-semibold hover:opacity-100 transition-opacity whitespace-nowrap cursor-pointer ${theme.mutedText}`}
          >
            {navSectionLabel}
          </button>
          <button
            type="button"
            onClick={() =>
              contactSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
            }
            className={`text-xs font-semibold hover:opacity-100 transition-opacity whitespace-nowrap cursor-pointer ${theme.mutedText}`}
          >
            Contacto
          </button>
          {isCatalog && (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Abrir carrito (${totalItems} artículos)`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.surfaceAlt} ${theme.divider}`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-md inline-flex items-center justify-center text-[11px] font-bold tabular-nums ${
                  totalItems === 0 ? theme.mutedText : ''
                }`}
                style={
                  totalItems > 0
                    ? { backgroundColor: primary, color: primaryContrast }
                    : undefined
                }
              >
                {totalItems}
              </span>
            </button>
          )}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-14 space-y-9">
        {/* Hero Section */}
        <section>
          <div
            className={`relative rounded-2xl overflow-hidden border ${theme.divider} ${
              isMobilePreview ? 'min-h-[290px]' : 'min-h-[340px]'
            } flex items-end bg-slate-900`}
          >
            {heroImage && !brokenImages['hero-banner'] && (
              <img
                src={heroImage}
                alt={businessTitle}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, 'hero-banner': true }))
                }
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />

            <div className="relative z-10 p-6 sm:p-8 max-w-2xl text-white">
              {catalog.hero.badgeText.trim() && (
                <p className="inline-block text-xs font-semibold tracking-wide text-white/90 pb-1.5 mb-2.5 border-b border-white/30">
                  {catalog.hero.badgeText}
                </p>
              )}

              <h1
                className={`font-display font-extrabold tracking-tight leading-[1.12] [text-wrap:balance] ${
                  isMobilePreview ? 'text-2xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                {catalog.hero.headline.trim() || businessTitle}
              </h1>

              {catalog.brand.tagline.trim() && (
                <p className="mt-2.5 text-sm text-white/85 leading-relaxed max-w-xl">
                  {catalog.brand.tagline}
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  catalogSectionRef.current?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
                className="mt-5 inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: primary, color: primaryContrast }}
              >
                {catalog.hero.ctaText.trim() ||
                  (isServices
                    ? 'Ver servicios'
                    : isShowcase
                    ? 'Ver soluciones'
                    : 'Ver catálogo')}
              </button>
            </div>
          </div>
        </section>

        {/* Template 2: Sobre Nosotros + 3 Diferenciadores */}
        {isShowcase && (
          <section className="space-y-5">
            {catalog.about.text.trim() && (
              <div className={`rounded-2xl border p-6 sm:p-7 ${theme.surface}`}>
                <h2 className="font-display text-lg font-bold tracking-tight">
                  Sobre nosotros
                </h2>
                <p
                  className={`mt-2.5 text-sm leading-relaxed max-w-3xl ${theme.mutedText}`}
                >
                  {catalog.about.text}
                </p>
              </div>
            )}

            <div className={`grid gap-4 ${diffGridClass}`}>
              {catalog.about.differentiators.map((diff, index) => (
                <div
                  key={diff.id || index}
                  className={`rounded-2xl border p-5 space-y-2 ${theme.surface}`}
                >
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: primary }}
                  >
                    0{index + 1}.
                  </span>
                  <h3 className="font-display text-base font-bold leading-snug">
                    {diff.title.trim() || `Diferenciador ${index + 1}`}
                  </h3>
                  {diff.description.trim() && (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      {diff.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Template 3: Sobre el Especialista / Estudio + Dirección + Maps */}
        {isServices && (
          <section className={`rounded-2xl border p-6 sm:p-7 ${theme.surface}`}>
            <div
              className={`grid gap-6 ${
                isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
              } items-start`}
            >
              <div className={isMobilePreview ? '' : 'md:col-span-7 space-y-3'}>
                <h2 className="font-display text-lg font-bold tracking-tight">
                  Sobre el especialista / estudio
                </h2>
                {catalog.specialist.about.trim() && (
                  <p className={`text-sm leading-relaxed ${theme.mutedText}`}>
                    {catalog.specialist.about}
                  </p>
                )}
                {catalog.specialist.credentials.trim() && (
                  <div className="pt-1 flex items-start gap-2 text-xs font-semibold">
                    <Award
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: primary }}
                    />
                    <span>{catalog.specialist.credentials}</span>
                  </div>
                )}
              </div>

              {(catalog.contact.address.trim() ||
                catalog.contact.mapsUrl.trim()) && (
                <div
                  className={`${
                    isMobilePreview
                      ? 'pt-4 border-t'
                      : 'md:col-span-5 md:pl-6 md:border-l'
                  } ${theme.divider} space-y-3`}
                >
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="w-4 h-4 shrink-0 mt-0.5"
                      style={{ color: primary }}
                    />
                    <div className="space-y-1">
                      <h3 className="font-display text-xs font-bold">
                        Ubicación del consultorio / salón
                      </h3>
                      {catalog.contact.address.trim() && (
                        <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                          {catalog.contact.address}
                        </p>
                      )}
                    </div>
                  </div>

                  {catalog.contact.mapsUrl.trim() && (
                    <a
                      href={catalog.contact.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                      style={{
                        backgroundColor: primary,
                        color: primaryContrast,
                      }}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Cómo llegar en Google Maps
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Catalog / Showcase / Services Grid + Automatic Category Filters */}
        <section ref={catalogSectionRef} className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight">
                {isServices
                  ? 'Servicios'
                  : isShowcase
                  ? 'Productos y soluciones'
                  : 'Catálogo'}
              </h2>
              <p className={`text-xs mt-0.5 tabular-nums ${theme.mutedText}`}>
                {availableProducts.length}{' '}
                {isServices
                  ? availableProducts.length === 1
                    ? 'servicio activo'
                    : 'servicios activos'
                  : availableProducts.length === 1
                  ? 'producto disponible'
                  : 'productos disponibles'}
              </p>
            </div>

            {categories.length > 1 && (
              <div
                className={`inline-flex items-center gap-1 p-1 rounded-xl border overflow-x-auto max-w-full ${theme.surfaceAlt} ${theme.divider}`}
                role="tablist"
                aria-label="Filtrar por categoría"
              >
                {categories.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive ? '' : `${theme.mutedText} hover:opacity-80`
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: primary, color: primaryContrast }
                          : undefined
                      }
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div
              className={`rounded-2xl border p-8 text-center space-y-1.5 ${theme.surface}`}
            >
              <p className="text-sm font-semibold">
                {isServices
                  ? 'No hay servicios activos en esta categoría'
                  : 'No hay productos disponibles en este momento'}
              </p>
              <p className={`text-xs ${theme.mutedText}`}>
                Activa elementos desde la pestaña correspondiente del editor para mostrarlos aquí.
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-5 ${
                isMobilePreview
                  ? 'grid-cols-1'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {filteredProducts.map((product) => {
                const qty = cartQuantities[product.id] || 0;
                const showFallback =
                  !product.imageUrl || brokenImages[product.id];
                const quoteUrl = buildWhatsAppQuoteUrl({
                  whatsapp: catalog.contact.whatsapp,
                  businessName: catalog.brand.name,
                  productName: product.name,
                });

                return (
                  <article
                    key={product.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${theme.surface}`}
                  >
                    {/* Media */}
                    {(!isServices || product.imageUrl) && (
                      <div
                        className={`aspect-[4/3] w-full overflow-hidden flex items-center justify-center ${theme.surfaceAlt}`}
                      >
                        {!showFallback ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [product.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
                            <ShoppingBag
                              className={`w-7 h-7 opacity-35 ${theme.mutedText}`}
                            />
                            <span
                              className={`text-xs font-medium ${theme.mutedText}`}
                            >
                              {product.name || 'Producto'}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-4 flex flex-col flex-1">
                      {/* Metadata line (zero-pill discipline) */}
                      <div className="flex items-center flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className={theme.mutedText}>
                          {product.category.trim() || 'General'}
                        </span>
                        {isShowcase && product.badge?.trim() && (
                          <>
                            <span aria-hidden="true" className={theme.mutedText}>
                              ·
                            </span>
                            <span style={{ color: primary }}>
                              {product.badge.trim()}
                            </span>
                          </>
                        )}
                        {isServices && product.duration?.trim() && (
                          <>
                            <span aria-hidden="true" className={theme.mutedText}>
                              ·
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 ${theme.mutedText}`}
                            >
                              <Clock className="w-3 h-3" />
                              {product.duration.trim()}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-base leading-snug mt-1">
                        {product.name || 'Elemento sin nombre'}
                      </h3>

                      {product.description.trim() && (
                        <p
                          className={`text-xs mt-1.5 leading-relaxed flex-1 ${theme.mutedText}`}
                        >
                          {product.description}
                        </p>
                      )}

                      {/* Card Footer per Template */}
                      {isCatalog && (
                        <div
                          className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 flex-wrap ${theme.divider}`}
                        >
                          <span className="font-display text-base font-bold tabular-nums">
                            {formatCurrency(product.price)}
                          </span>

                          <div className="flex items-center gap-2 shrink-0">
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => updateQty(product.id, 1)}
                                aria-label={`Agregar ${product.name} al carrito`}
                                className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
                                style={{
                                  backgroundColor: primary,
                                  color: primaryContrast,
                                }}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            ) : (
                              <div
                                className={`inline-flex items-center gap-1 p-1 rounded-xl border ${theme.surfaceAlt} ${theme.divider}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => updateQty(product.id, -1)}
                                  aria-label={`Quitar uno de ${product.name}`}
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${theme.surface}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[24px] text-center text-xs font-bold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(product.id, 1)}
                                  aria-label={`Sumar uno de ${product.name}`}
                                  className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
                                  style={{
                                    backgroundColor: primary,
                                    color: primaryContrast,
                                  }}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {isShowcase && (
                        <div
                          className={`mt-4 pt-3 border-t ${theme.divider}`}
                        >
                          {whatsappDigits ? (
                            <a
                              href={quoteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                              style={{
                                backgroundColor: primary,
                                color: primaryContrast,
                              }}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              Solicitar cotización
                            </a>
                          ) : (
                            <span
                              className={`block text-center text-[11px] font-medium ${theme.mutedText}`}
                            >
                              Configura WhatsApp en Contacto para cotizar
                            </span>
                          )}
                        </div>
                      )}

                      {isServices && (
                        <div
                          className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 flex-wrap ${theme.divider}`}
                        >
                          <span className="font-display text-sm font-bold tabular-nums">
                            {product.price > 0
                              ? formatCurrency(product.price)
                              : 'Previa valoración'}
                          </span>

                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setBookingService(product)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                              style={{
                                backgroundColor: primary,
                                color: primaryContrast,
                              }}
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              Agendar cita
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Contact & Business Info Footer */}
        <footer
          ref={contactSectionRef}
          className={`pt-8 border-t ${theme.divider} grid gap-6 ${
            isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          {(catalog.contact.address.trim() ||
            catalog.contact.mapsUrl.trim()) && (
            <div className="space-y-1.5">
              <h4 className="font-display text-xs font-bold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: primary }} />
                Ubicación y cobertura
              </h4>
              {catalog.contact.address.trim() && (
                <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                  {catalog.contact.address}
                </p>
              )}
              {catalog.contact.mapsUrl.trim() && (
                <a
                  href={catalog.contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                  style={{ color: primary }}
                >
                  Ver en Google Maps
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {catalog.contact.hours.trim() && (
            <div className="space-y-1.5">
              <h4 className="font-display text-xs font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" style={{ color: primary }} />
                Horarios
              </h4>
              <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                {catalog.contact.hours}
              </p>
              {isCatalog && catalog.contact.deliveryModes.length > 0 && (
                <p className={`text-xs ${theme.mutedText}`}>
                  {catalog.contact.deliveryModes
                    .map((m) =>
                      m === 'delivery' ? 'Envío a domicilio' : 'Recoger en local'
                    )
                    .join(' · ')}
                </p>
              )}
            </div>
          )}

          {catalog.contact.bankTransfer?.trim() && (
            <div className="space-y-1.5">
              <h4 className="font-display text-xs font-bold flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" style={{ color: primary }} />
                Datos para transferencia
              </h4>
              <p
                className={`text-xs leading-relaxed whitespace-pre-line ${theme.mutedText}`}
              >
                {catalog.contact.bankTransfer}
              </p>
            </div>
          )}

          {(catalog.contact.instagram.trim() ||
            catalog.contact.facebook.trim() ||
            catalog.contact.tiktok.trim()) && (
            <div className="space-y-2">
              <h4 className="font-display text-xs font-bold">Redes sociales</h4>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                {catalog.contact.instagram.trim() && (
                  <a
                    href={catalog.contact.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                    style={{ color: primary }}
                  >
                    Instagram
                  </a>
                )}
                {catalog.contact.facebook.trim() && (
                  <a
                    href={catalog.contact.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                    style={{ color: primary }}
                  >
                    Facebook
                  </a>
                )}
                {catalog.contact.tiktok.trim() && (
                  <a
                    href={catalog.contact.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                    style={{ color: primary }}
                  >
                    TikTok
                  </a>
                )}
              </div>
            </div>
          )}
        </footer>
      </main>

      {/* Template 1 Only: Slide-over Cart Drawer */}
      {isCatalog && isCartOpen && (
        <div
          className={`${
            standalone ? 'fixed inset-0' : 'sticky bottom-0 inset-0'
          } z-40 bg-black/60 backdrop-blur-[2px] flex items-stretch justify-end`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCartOpen(false);
          }}
        >
          <div
            className={`w-full max-w-md ${
              standalone ? 'h-full' : 'min-h-[460px] max-h-[88vh]'
            } border-l p-5 shadow-2xl overflow-y-auto studio-scroll flex flex-col gap-4 ${theme.surface}`}
            role="dialog"
            aria-modal="true"
            aria-label="Resumen de pedido"
          >
            <div
              className={`flex items-center justify-between pb-3 border-b ${theme.divider}`}
            >
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" style={{ color: primary }} />
                <h3 className="font-display text-base font-bold">Tu pedido</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Cerrar resumen de pedido"
                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${theme.surfaceAlt}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 space-y-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${theme.surfaceAlt}`}
                >
                  <ShoppingBag className={`w-5 h-5 ${theme.mutedText}`} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold">Tu carrito está vacío</p>
                  <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                    Agrega productos o platillos con el botón + para armar tu pedido y enviarlo por WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    catalogSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                    });
                  }}
                  className="mt-1 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: primary, color: primaryContrast }}
                >
                  Explorar catálogo
                </button>
              </div>
            ) : (
              <>
                <div className={`divide-y ${theme.divider}`}>
                  {cartItems.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {product.name}
                        </div>
                        <div className={`text-xs tabular-nums ${theme.mutedText}`}>
                          {formatCurrency(product.price)} c/u ·{' '}
                          {formatCurrency(product.price * quantity)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div
                          className={`inline-flex items-center gap-1 p-0.5 rounded-lg border ${theme.surfaceAlt} ${theme.divider}`}
                        >
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, -1)}
                            className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${theme.surface}`}
                            aria-label="Restar"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="min-w-[20px] text-center text-xs font-bold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, 1)}
                            className="w-6 h-6 rounded flex items-center justify-center cursor-pointer"
                            style={{
                              backgroundColor: primary,
                              color: primaryContrast,
                            }}
                            aria-label="Sumar"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, -quantity)}
                          aria-label={`Quitar ${product.name}`}
                          className={`p-1 hover:text-rose-500 transition-colors cursor-pointer ${theme.mutedText}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="preview-customer-name"
                    className="block text-xs font-semibold"
                  >
                    Nombre del cliente
                  </label>
                  <input
                    id="preview-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Mariana López"
                    className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none ${theme.input}`}
                  />
                </div>

                {catalog.contact.deliveryModes.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold">
                      Método de entrega
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {catalog.contact.deliveryModes.map((mode) => {
                        const active = selectedDelivery === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSelectedDelivery(mode)}
                            className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                              active ? '' : `${theme.surfaceAlt} ${theme.divider}`
                            }`}
                            style={
                              active
                                ? {
                                    borderColor: primary,
                                    backgroundColor: primarySoft,
                                    color: primary,
                                  }
                                : undefined
                            }
                          >
                            {mode === 'delivery'
                              ? 'Envío a domicilio'
                              : 'Recoger en local'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedDelivery === 'delivery' &&
                  catalog.contact.deliveryModes.includes('delivery') && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="preview-delivery-addr"
                        className="block text-xs font-semibold"
                      >
                        Dirección de entrega (opcional)
                      </label>
                      <input
                        id="preview-delivery-addr"
                        type="text"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Calle, número y referencias"
                        className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none ${theme.input}`}
                      />
                    </div>
                  )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="preview-order-notes"
                    className="block text-xs font-semibold"
                  >
                    Notas o comentarios (opcional)
                  </label>
                  <textarea
                    id="preview-order-notes"
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Ej. Sin cebolla, salsa aparte, tocar el timbre"
                    className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none resize-none ${theme.input}`}
                  />
                </div>

                <div
                  className={`pt-3 mt-auto border-t flex items-center justify-between ${theme.divider}`}
                >
                  <span className={`text-xs font-semibold ${theme.mutedText}`}>
                    Total
                  </span>
                  <span className="font-display text-lg font-extrabold tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                {!whatsappDigits ? (
                  <div
                    className={`rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs ${
                      isDark ? 'text-amber-300' : 'text-amber-800'
                    }`}
                  >
                    Configura un número de WhatsApp válido en la pestaña{' '}
                    <strong>Contacto</strong> para habilitar el envío directo.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <a
                      href={waOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
                      style={{ backgroundColor: primary, color: primaryContrast }}
                    >
                      Enviar pedido por WhatsApp
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <p
                      className={`text-[11px] text-center leading-relaxed ${theme.mutedText}`}
                    >
                      Se abrirá WhatsApp con tu mensaje listo; pulsa Enviar dentro de WhatsApp para completarlo.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Template 3 Only: Appointment Booking Modal */}
      {isServices && bookingService && (
        <div
          className={`${
            standalone ? 'fixed' : 'sticky bottom-0'
          } inset-0 z-40 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookingService(null);
          }}
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl max-h-[86vh] overflow-y-auto studio-scroll space-y-4 ${theme.surface}`}
            role="dialog"
            aria-modal="true"
            aria-label="Agendar cita"
          >
            <div
              className={`flex items-start justify-between gap-3 pb-3 border-b ${theme.divider}`}
            >
              <div>
                <h3 className="font-display text-base font-bold">
                  Agendar cita
                </h3>
                <p className={`text-xs mt-0.5 ${theme.mutedText}`}>
                  {bookingService.name} ·{' '}
                  {bookingService.duration?.trim() || 'Duración por confirmar'} ·{' '}
                  {bookingService.price > 0
                    ? formatCurrency(bookingService.price)
                    : 'Previa valoración'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingService(null)}
                aria-label="Cerrar modal de cita"
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${theme.surfaceAlt}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="booking-customer-name"
                className="block text-xs font-semibold"
              >
                Tu nombre completo
              </label>
              <input
                id="booking-customer-name"
                type="text"
                value={bookingName}
                onChange={(e) => setBookingName(e.target.value)}
                placeholder="Ej. Valeria Mendoza"
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none ${theme.input}`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="booking-date"
                className="block text-xs font-semibold"
              >
                Fecha preferida
              </label>
              <input
                id="booking-date"
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className={`w-full px-3 py-2 text-sm rounded-xl border focus:outline-none ${theme.input}`}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold">
                Turno preferido
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['Mañana', 'Tarde'] as AppointmentShift[]).map((shift) => {
                  const active = bookingShift === shift;
                  return (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setBookingShift(shift)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        active ? '' : `${theme.surfaceAlt} ${theme.divider}`
                      }`}
                      style={
                        active
                          ? {
                              borderColor: primary,
                              backgroundColor: primarySoft,
                              color: primary,
                            }
                          : undefined
                      }
                    >
                      {shift}
                    </button>
                  );
                })}
              </div>
            </div>

            {!whatsappDigits ? (
              <div
                className={`rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs ${
                  isDark ? 'text-amber-300' : 'text-amber-800'
                }`}
              >
                Configura un número de WhatsApp válido en la pestaña{' '}
                <strong>Contacto</strong> para enviar la solicitud de cita.
              </div>
            ) : (
              <a
                href={waBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ backgroundColor: primary, color: primaryContrast }}
              >
                Solicitar cita por WhatsApp
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (standalone) {
    return content;
  }

  return (
    <div className="flex-1 bg-slate-100/90 overflow-y-auto studio-scroll p-4 sm:p-6 lg:p-8 flex justify-center items-start">
      <div
        className={`transition-all duration-200 border border-slate-200 shadow-lg bg-white overflow-hidden ${
          device === 'mobile'
            ? 'w-[390px] max-w-full rounded-[28px] h-[760px] max-h-[calc(100vh-8rem)] overflow-y-auto studio-scroll'
            : 'w-full max-w-[1040px] rounded-2xl min-h-[680px]'
        }`}
      >
        {content}
      </div>
    </div>
  );
}
