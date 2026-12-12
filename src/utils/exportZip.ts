import JSZip from 'jszip';
import { DEFAULT_HERO_BANNER, normalizeCatalogData } from '../data/defaultCatalog';
import { CatalogData } from '../types/catalog';
import {
  computeSurfacePalette,
  getContrastTextColor,
  hexToRgba,
  normalizeHex,
} from './color';
import {
  getFontStack,
  getGoogleFontUrl,
  normalizeFontFamily,
} from './fonts';
import { resolveAssetUrlToDataUrl } from './image';

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'mi-catalogo'
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function serializeJsonSafely(data: CatalogData): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export async function generateStandaloneHtml(catalog: CatalogData): Promise<string> {
  const normalized = normalizeCatalogData(catalog);

  const resolvedBrandLogo = normalized.brand.logoUrl
    ? await resolveAssetUrlToDataUrl(normalized.brand.logoUrl)
    : '';
  const resolvedHeroBanner = await resolveAssetUrlToDataUrl(
    normalized.hero.bannerUrl || DEFAULT_HERO_BANNER
  );

  const resolvedProducts = await Promise.all(
    normalized.products.map(async (product) => ({
      ...product,
      imageUrl: product.imageUrl ? await resolveAssetUrlToDataUrl(product.imageUrl) : '',
    }))
  );

  const inlinedCatalog: CatalogData = {
    ...normalized,
    brand: {
      ...normalized.brand,
      logoUrl: resolvedBrandLogo,
      primaryColor: normalizeHex(normalized.brand.primaryColor),
    },
    hero: {
      ...normalized.hero,
      bannerUrl: resolvedHeroBanner,
    },
    products: resolvedProducts,
  };

  const primary = inlinedCatalog.brand.primaryColor;
  const primaryContrast = getContrastTextColor(primary);
  const selectedFont = normalizeFontFamily(inlinedCatalog.brand.fontFamily);
  const selectedFontStack = getFontStack(selectedFont);
  const selectedFontUrl = getGoogleFontUrl(selectedFont);
  const palette = computeSurfacePalette(
    inlinedCatalog.brand.theme,
    inlinedCatalog.brand.backgroundColor
  );
  const isDark = !palette.isLightBg;
  const primarySoft = hexToRgba(primary, isDark ? 0.2 : 0.12);
  const isCatalog = inlinedCatalog.templateId === 'catalogo-whatsapp-v1';
  const diffCount = inlinedCatalog.about.differentiators.length;
  const diffColumns =
    diffCount === 1
      ? '1fr'
      : diffCount === 2
      ? 'repeat(2, minmax(0, 1fr))'
      : 'repeat(3, minmax(0, 1fr))';
  const title = escapeHtml(inlinedCatalog.brand.name || 'Catálogo en línea');
  const description = escapeHtml(
    inlinedCatalog.brand.tagline || 'Página de negocio con contacto directo por WhatsApp.'
  );

  return `<!doctype html>
<html lang="es" class="${isDark ? 'dark' : ''}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${selectedFontUrl}" rel="stylesheet" />
  <style>
    :root {
      --primary: ${primary};
      --primary-contrast: ${primaryContrast};
      --primary-soft: ${primarySoft};
      --font-main: ${selectedFontStack};
      --bg: ${palette.canvasBg};
      --surface: ${palette.surfaceBg};
      --surface-alt: ${palette.surfaceAltBg};
      --input-bg: ${palette.inputBg};
      --text: ${palette.textColor};
      --text-muted: ${palette.mutedTextColor};
      --border: ${palette.borderColor};
      --shadow: ${palette.shadow};
    }

    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: var(--font-main);
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
      padding-bottom: 40px;
    }
    h1, h2, h3, .font-display, button, input, textarea {
      font-family: var(--font-main);
    }
    .tabular { font-variant-numeric: tabular-nums; }
    .container {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 20px;
    }

    /* Header */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: ${palette.headerBg};
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      height: 64px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .brand-logo {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid var(--border);
    }
    .brand-monogram {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--primary);
      color: var(--primary-contrast);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 16px;
      flex-shrink: 0;
    }
    .brand-name {
      font-weight: 700;
      font-size: 17px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 13px;
      color: var(--text-muted);
      flex-shrink: 0;
    }
    .nav-links a {
      color: inherit;
      text-decoration: none;
      font-weight: 600;
      white-space: nowrap;
    }
    .nav-links a:hover { color: var(--text); }
    .header-cart-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .header-cart-btn:hover { opacity: 0.9; }
    .header-cart-badge {
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .header-cart-badge.has-items {
      background: var(--primary);
      color: var(--primary-contrast);
    }

    /* Hero */
    .hero { padding: 28px 0 16px; }
    .hero-card {
      position: relative;
      border-radius: 20px;
      overflow: hidden;
      min-height: 340px;
      display: flex;
      align-items: flex-end;
      background: #0F172A;
      border: 1px solid var(--border);
    }
    .hero-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.48) 50%, rgba(0,0,0,0.85) 100%);
    }
    .hero-content {
      position: relative;
      z-index: 2;
      padding: 32px;
      max-width: 680px;
      color: #FFFFFF;
    }
    .hero-notice {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: rgba(255,255,255,0.9);
      margin-bottom: 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(255,255,255,0.28);
    }
    .hero-title {
      margin: 0 0 10px;
      font-size: clamp(1.75rem, 3.5vw, 2.75rem);
      line-height: 1.12;
      font-weight: 800;
      letter-spacing: -0.02em;
      text-wrap: balance;
    }
    .hero-tagline {
      margin: 0 0 22px;
      font-size: 15px;
      color: rgba(255,255,255,0.86);
      max-width: 56ch;
    }
    .btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: var(--primary);
      color: var(--primary-contrast);
      border: none;
      border-radius: 10px;
      padding: 11px 20px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: transform 0.16s ease, opacity 0.16s ease;
    }
    .btn-primary:hover { opacity: 0.92; transform: translateY(-1px); }

    /* Intro Sections (Showcase About / Specialist) */
    .intro-section { padding: 16px 0 8px; }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 24px;
    }
    .diff-grid {
      display: grid;
      grid-template-columns: ${diffColumns};
      gap: 16px;
      margin-top: 16px;
    }
    .specialist-grid {
      display: grid;
      grid-template-columns: 1.4fr 1fr;
      gap: 24px;
      align-items: start;
    }
    .specialist-loc {
      border-left: 1px solid var(--border);
      padding-left: 24px;
    }

    /* Catalog Section */
    .catalog-section { padding: 28px 0 40px; }
    .catalog-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
    }
    .section-title {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.015em;
    }
    .category-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 4px;
      background: var(--surface-alt);
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    .cat-btn {
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 13px;
      font-weight: 600;
      padding: 7px 14px;
      border-radius: 7px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .cat-btn.active {
      background: var(--primary);
      color: var(--primary-contrast);
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
    }
    @media (max-width: 900px) {
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .diff-grid { grid-template-columns: ${diffCount === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))'}; }
      .specialist-grid { grid-template-columns: 1fr; }
      .specialist-loc { border-left: none; padding-left: 0; border-top: 1px solid var(--border); padding-top: 18px; }
    }
    @media (max-width: 600px) {
      .grid, .diff-grid { grid-template-columns: 1fr; }
      .hero-content { padding: 22px; }
      #nav-catalog-link { display: none; }
      .nav-links { gap: 12px; }
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow);
    }
    .card-media {
      aspect-ratio: 4 / 3;
      width: 100%;
      background: var(--surface-alt);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .card-fallback {
      color: var(--text-muted);
      font-size: 13px;
      font-weight: 600;
      padding: 16px;
      text-align: center;
    }
    .card-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .card-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 4px;
    }
    .card-badge { color: var(--primary); }
    .card-title {
      margin: 0 0 6px;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.3;
    }
    .card-desc {
      margin: 0 0 16px;
      font-size: 13px;
      color: var(--text-muted);
      flex: 1;
    }
    .card-foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
    }
    .card-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      background: var(--surface-alt);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
    }
    .btn-secondary:hover { opacity: 0.85; }
    .card-price {
      font-size: 16px;
      font-weight: 700;
    }
    .add-btn {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      border: none;
      background: var(--primary);
      color: var(--primary-contrast);
      font-size: 20px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .qty-stepper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 3px;
    }
    .qty-btn {
      width: 30px;
      height: 30px;
      border: none;
      border-radius: 7px;
      background: var(--surface);
      color: var(--text);
      font-weight: 700;
      cursor: pointer;
    }
    .qty-btn.plus {
      background: var(--primary);
      color: var(--primary-contrast);
    }
    .qty-val {
      min-width: 22px;
      text-align: center;
      font-size: 14px;
      font-weight: 700;
    }

    /* Footer / Contact */
    .contact-footer {
      border-top: 1px solid var(--border);
      padding: 32px 0;
      color: var(--text-muted);
      font-size: 14px;
    }
    .contact-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 24px;
    }
    .contact-heading {
      margin: 0 0 8px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
    }
    .contact-link {
      color: var(--primary);
      text-decoration: none;
      font-weight: 600;
      display: inline-block;
      margin-top: 6px;
    }
    .social-row {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 8px;
    }
    .social-row a {
      color: var(--text);
      text-decoration: none;
      font-weight: 500;
      border-bottom: 1px solid var(--border);
      padding-bottom: 2px;
    }

    /* Modal / Slide-over Drawer */
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(2, 6, 23, 0.58);
      backdrop-filter: blur(2px);
      display: none;
      align-items: stretch;
      justify-content: flex-end;
      padding: 0;
    }
    .drawer-backdrop.center {
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .drawer-backdrop.open { display: flex; }
    .drawer {
      width: 100%;
      max-width: 440px;
      height: 100%;
      max-height: 100vh;
      overflow-y: auto;
      background: var(--surface);
      color: var(--text);
      border-left: 1px solid var(--border);
      padding: 22px;
      box-shadow: -16px 0 48px rgba(0,0,0,0.28);
      display: flex;
      flex-direction: column;
    }
    .drawer-backdrop.center .drawer {
      max-width: 500px;
      height: auto;
      max-height: 88vh;
      border: 1px solid var(--border);
      border-radius: 20px;
      box-shadow: 0 24px 54px rgba(0,0,0,0.35);
    }
    .remove-item-btn {
      border: none;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      padding: 4px 6px;
      font-size: 16px;
      line-height: 1;
      border-radius: 6px;
    }
    .remove-item-btn:hover { color: #e11d48; }
    .drawer-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }
    .drawer-title {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
    }
    .close-btn {
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text);
      width: 34px;
      height: 34px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 18px;
      flex-shrink: 0;
    }
    .cart-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 18px;
    }
    .cart-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }
    .form-field { margin-bottom: 14px; }
    .form-label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 6px;
    }
    .form-input {
      width: 100%;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--input-bg);
      color: var(--text);
      font-size: 14px;
      font-family: inherit;
    }
    .delivery-options {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 8px;
    }
    .delivery-opt {
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--text);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
    .delivery-opt.active {
      border-color: var(--primary);
      background: var(--primary-soft);
      color: var(--primary);
    }
    .wa-submit {
      width: 100%;
      margin-top: 8px;
      padding: 13px 18px;
      font-size: 15px;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <div class="brand">
        <div id="brand-logo-slot"></div>
        <span class="brand-name" id="brand-name">${title}</span>
      </div>
      <nav class="nav-links">
        <a href="#catalogo" id="nav-catalog-link">Catálogo</a>
        <a href="#contacto">Contacto</a>
        ${
          isCatalog
            ? `<button type="button" class="header-cart-btn" id="open-cart-btn" aria-label="Abrir carrito">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span class="header-cart-badge tabular" id="cart-count">0</span>
        </button>`
            : ''
        }
      </nav>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <div class="hero-card">
        <img id="hero-banner" class="hero-bg" alt="${title}" />
        <div class="hero-scrim"></div>
        <div class="hero-content">
          <div id="hero-badge" class="hero-notice" style="display:none"></div>
          <h1 id="hero-headline" class="hero-title"></h1>
          <p id="hero-tagline" class="hero-tagline"></p>
          <a id="hero-cta" href="#catalogo" class="btn-primary"></a>
        </div>
      </div>
    </section>

    <section id="intro-section" class="intro-section" style="display:none"></section>

    <section id="catalogo" class="catalog-section">
      <div class="catalog-head">
        <h2 class="section-title" id="catalog-section-title">Catálogo</h2>
        <div id="category-bar" class="category-bar"></div>
      </div>
      <div id="product-grid" class="grid"></div>
    </section>
  </main>

  <footer id="contacto" class="contact-footer">
    <div class="container contact-grid" id="contact-grid"></div>
  </footer>

  <!-- Template 1 Slide-over Cart Drawer -->
  <div id="drawer-backdrop" class="drawer-backdrop" aria-hidden="true">
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Resumen de pedido">
      <div class="drawer-head">
        <h3 class="drawer-title">Tu pedido</h3>
        <button type="button" class="close-btn" id="close-cart-btn" aria-label="Cerrar">&times;</button>
      </div>
      <div id="cart-empty-state" style="display:none;text-align:center;padding:40px 16px;">
        <p style="margin:0 0 6px;font-weight:700;font-size:15px;">Tu carrito está vacío</p>
        <p style="margin:0 0 18px;font-size:13px;color:var(--text-muted);">Agrega productos o platillos con el botón + para armar tu pedido.</p>
        <button type="button" class="btn-primary" id="empty-explore-btn" style="font-size:13px;padding:9px 16px;">Explorar catálogo</button>
      </div>
      <div id="cart-filled-content">
        <div id="cart-items-list" class="cart-list"></div>
        <div class="form-field">
          <label class="form-label" for="customer-name">Tu nombre</label>
          <input class="form-input" id="customer-name" type="text" placeholder="Ej. Mariana López" />
        </div>
        <div class="form-field" id="delivery-field">
          <span class="form-label">Método de entrega</span>
          <div class="delivery-options" id="delivery-options"></div>
        </div>
        <div class="form-field" id="delivery-address-field" style="display:none">
          <label class="form-label" for="delivery-address">Dirección de entrega (opcional)</label>
          <input class="form-input" id="delivery-address" type="text" placeholder="Calle, número, colonia y referencias" />
        </div>
        <div class="form-field">
          <label class="form-label" for="order-notes">Notas o comentarios (opcional)</label>
          <textarea class="form-input" id="order-notes" rows="2" style="resize:none" placeholder="Ej. Sin cebolla, salsa aparte, tocar el timbre"></textarea>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 10px;">
          <span style="color:var(--text-muted);font-weight:600;">Total</span>
          <strong class="tabular" id="drawer-subtotal" style="font-size:20px;">$0</strong>
        </div>
        <a id="wa-send-btn" class="btn-primary wa-submit" target="_blank" rel="noopener noreferrer">
          Enviar pedido por WhatsApp
        </a>
        <p style="margin:8px 0 0;font-size:12px;color:var(--text-muted);text-align:center;line-height:1.45;">
          Se abrirá WhatsApp con tu mensaje listo; pulsa Enviar dentro de WhatsApp para completarlo.
        </p>
      </div>
    </div>
  </div>

  <!-- Template 3 Appointment Modal -->
  <div id="booking-backdrop" class="drawer-backdrop center" aria-hidden="true">
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Agendar cita">
      <div class="drawer-head">
        <div>
          <h3 class="drawer-title">Agendar cita</h3>
          <div id="booking-service-meta" style="font-size:13px;color:var(--text-muted);margin-top:4px;"></div>
        </div>
        <button type="button" class="close-btn" id="close-booking-btn" aria-label="Cerrar">&times;</button>
      </div>
      <div class="form-field">
        <label class="form-label" for="booking-name">Tu nombre completo</label>
        <input class="form-input" id="booking-name" type="text" placeholder="Ej. Valeria Mendoza" />
      </div>
      <div class="form-field">
        <label class="form-label" for="booking-date">Fecha preferida</label>
        <input class="form-input" id="booking-date" type="date" />
      </div>
      <div class="form-field">
        <span class="form-label">Turno preferido</span>
        <div class="delivery-options" id="booking-shift-options">
          <button type="button" class="delivery-opt active" data-shift="Mañana">Mañana</button>
          <button type="button" class="delivery-opt" data-shift="Tarde">Tarde</button>
        </div>
      </div>
      <a id="wa-booking-btn" class="btn-primary wa-submit" target="_blank" rel="noopener noreferrer">
        Solicitar cita por WhatsApp
      </a>
    </div>
  </div>

  <script id="catalog-data" type="application/json">${serializeJsonSafely(inlinedCatalog)}</script>
  <script>
    (function () {
      var data = JSON.parse(document.getElementById('catalog-data').textContent);
      var templateId = data.templateId || 'catalogo-whatsapp-v1';
      var isCatalog = templateId === 'catalogo-whatsapp-v1';
      var isShowcase = templateId === 'escaparate-empresarial-v1';
      var isServices = templateId === 'servicios-citas-v1';

      var availableProducts = (data.products || []).filter(function (p) { return p.available; });
      var activeCategory = 'Todos';
      var cart = {};
      var deliveryMode = (data.contact && data.contact.deliveryModes && data.contact.deliveryModes[0]) || 'pickup';
      var selectedService = null;
      var bookingShift = 'Mañana';

      function escapeText(str) {
        var d = document.createElement('div');
        d.textContent = str || '';
        return d.innerHTML;
      }

      function fmt(n) {
        var val = typeof n === 'number' && isFinite(n) ? n : 0;
        return '$' + new Intl.NumberFormat('es-MX', {
          minimumFractionDigits: val % 1 === 0 ? 0 : 2,
          maximumFractionDigits: 2
        }).format(val);
      }

      // Navigation & Section Labels
      document.getElementById('nav-catalog-link').textContent = isServices ? 'Servicios' : (isShowcase ? 'Soluciones' : 'Catálogo');
      document.getElementById('catalog-section-title').textContent = isServices ? 'Servicios' : (isShowcase ? 'Productos y soluciones' : 'Catálogo');

      // Brand
      var logoSlot = document.getElementById('brand-logo-slot');
      if (data.brand.logoUrl) {
        var img = document.createElement('img');
        img.src = data.brand.logoUrl;
        img.alt = data.brand.name || 'Logo';
        img.className = 'brand-logo';
        logoSlot.appendChild(img);
      } else {
        var mono = document.createElement('div');
        mono.className = 'brand-monogram';
        mono.textContent = (data.brand.name || 'C').trim().charAt(0).toUpperCase();
        logoSlot.appendChild(mono);
      }
      document.getElementById('brand-name').textContent = data.brand.name || 'Mi Negocio';

      // Hero
      document.getElementById('hero-banner').src = data.hero.bannerUrl || '';
      var badge = document.getElementById('hero-badge');
      if (data.hero.badgeText) {
        badge.textContent = data.hero.badgeText;
        badge.style.display = 'inline-block';
      }
      document.getElementById('hero-headline').textContent = data.hero.headline || data.brand.name;
      document.getElementById('hero-tagline').textContent = data.brand.tagline || '';
      document.getElementById('hero-cta').textContent = data.hero.ctaText || (isServices ? 'Ver servicios' : (isShowcase ? 'Ver soluciones' : 'Ver catálogo'));

      // Intro section for Showcase or Services
      function renderIntro() {
        var intro = document.getElementById('intro-section');
        if (isShowcase) {
          var about = data.about || {};
          var diffs = about.differentiators || [];
          var html = '';
          if (about.text) {
            html += '<div class="panel"><h2 style="margin:0 0 8px;font-size:19px;">Sobre nosotros</h2><p style="margin:0;color:var(--text-muted);font-size:14px;max-width:70ch;">' + escapeText(about.text) + '</p></div>';
          }
          if (diffs.length) {
            html += '<div class="diff-grid">';
            diffs.forEach(function (d, i) {
              html += '<div class="panel" style="padding:20px;">' +
                '<div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:6px;">0' + (i + 1) + '.</div>' +
                '<h3 style="margin:0 0 6px;font-size:16px;">' + escapeText(d.title || ('Diferenciador ' + (i + 1))) + '</h3>' +
                '<p style="margin:0;color:var(--text-muted);font-size:13px;">' + escapeText(d.description || '') + '</p>' +
                '</div>';
            });
            html += '</div>';
          }
          if (html) {
            intro.innerHTML = html;
            intro.style.display = 'block';
          }
        } else if (isServices) {
          var sp = data.specialist || {};
          var c = data.contact || {};
          var spHtml = '<div class="panel"><div class="specialist-grid"><div>' +
            '<h2 style="margin:0 0 10px;font-size:19px;">Sobre el especialista / estudio</h2>' +
            (sp.about ? '<p style="margin:0 0 10px;color:var(--text-muted);font-size:14px;">' + escapeText(sp.about) + '</p>' : '') +
            (sp.credentials ? '<p style="margin:0;font-size:13px;font-weight:600;color:var(--primary);">' + escapeText(sp.credentials) + '</p>' : '') +
            '</div>';
          if (c.address || c.mapsUrl) {
            spHtml += '<div class="specialist-loc">' +
              '<h3 style="margin:0 0 6px;font-size:14px;">Ubicación del consultorio / salón</h3>' +
              (c.address ? '<p style="margin:0 0 14px;color:var(--text-muted);font-size:13px;">' + escapeText(c.address) + '</p>' : '') +
              (c.mapsUrl ? '<a class="btn-primary" href="' + encodeURI(c.mapsUrl) + '" target="_blank" rel="noopener noreferrer" style="font-size:13px;padding:9px 16px;">Cómo llegar en Google Maps</a>' : '') +
              '</div>';
          }
          spHtml += '</div></div>';
          intro.innerHTML = spHtml;
          intro.style.display = 'block';
        }
      }

      // Categories
      function renderCategories() {
        var cats = ['Todos'];
        availableProducts.forEach(function (p) {
          var c = (p.category || 'General').trim();
          if (cats.indexOf(c) === -1) cats.push(c);
        });
        var bar = document.getElementById('category-bar');
        bar.innerHTML = '';
        if (cats.length <= 1) {
          bar.style.display = 'none';
          return;
        }
        bar.style.display = 'flex';
        cats.forEach(function (cat) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cat-btn' + (cat === activeCategory ? ' active' : '');
          btn.textContent = cat;
          btn.onclick = function () {
            activeCategory = cat;
            renderCategories();
            renderProducts();
          };
          bar.appendChild(btn);
        });
      }

      // Products / Solutions / Services
      function renderProducts() {
        var grid = document.getElementById('product-grid');
        grid.innerHTML = '';
        var filtered = availableProducts.filter(function (p) {
          return activeCategory === 'Todos' || (p.category || 'General').trim() === activeCategory;
        });

        if (filtered.length === 0) {
          var empty = document.createElement('p');
          empty.style.color = 'var(--text-muted)';
          empty.textContent = isServices ? 'No hay servicios activos en esta categoría.' : 'No hay productos disponibles en esta categoría.';
          grid.appendChild(empty);
          return;
        }

        var phone = ((data.contact && data.contact.whatsapp) || '').replace(/\\D/g, '');

        filtered.forEach(function (p) {
          var card = document.createElement('article');
          card.className = 'card';

          if (!isServices || p.imageUrl) {
            var media = document.createElement('div');
            media.className = 'card-media';
            if (p.imageUrl) {
              var pImg = document.createElement('img');
              pImg.src = p.imageUrl;
              pImg.alt = p.name;
              pImg.onerror = function () {
                media.innerHTML = '<div class="card-fallback">' + escapeText(p.name || 'Producto') + '</div>';
              };
              media.appendChild(pImg);
            } else {
              media.innerHTML = '<div class="card-fallback">' + escapeText(p.name || 'Producto') + '</div>';
            }
            card.appendChild(media);
          }

          var body = document.createElement('div');
          body.className = 'card-body';

          var metaEl = document.createElement('div');
          metaEl.className = 'card-meta';
          var metaHtml = '<span>' + escapeText(p.category || 'General') + '</span>';
          if (isShowcase && p.badge) {
            metaHtml += '<span>·</span><span class="card-badge">' + escapeText(p.badge) + '</span>';
          }
          if (isServices && p.duration) {
            metaHtml += '<span>·</span><span>' + escapeText(p.duration) + '</span>';
          }
          metaEl.innerHTML = metaHtml;
          body.appendChild(metaEl);

          var titleEl = document.createElement('h3');
          titleEl.className = 'card-title';
          titleEl.textContent = p.name;
          body.appendChild(titleEl);

          var descEl = document.createElement('p');
          descEl.className = 'card-desc';
          descEl.textContent = p.description || '';
          body.appendChild(descEl);

          var foot = document.createElement('div');
          foot.className = 'card-foot';

          if (isCatalog) {
            var priceEl = document.createElement('span');
            priceEl.className = 'card-price tabular';
            priceEl.textContent = fmt(p.price);
            foot.appendChild(priceEl);

            var catActions = document.createElement('div');
            catActions.className = 'card-actions';

            var qty = cart[p.id] || 0;
            if (qty === 0) {
              var addBtn = document.createElement('button');
              addBtn.type = 'button';
              addBtn.className = 'add-btn';
              addBtn.textContent = '+';
              addBtn.setAttribute('aria-label', 'Agregar ' + p.name);
              addBtn.onclick = function () { updateQty(p.id, 1); };
              catActions.appendChild(addBtn);
            } else {
              var stepper = document.createElement('div');
              stepper.className = 'qty-stepper';
              var minus = document.createElement('button');
              minus.type = 'button'; minus.className = 'qty-btn'; minus.textContent = '−';
              minus.onclick = function () { updateQty(p.id, -1); };
              var val = document.createElement('span');
              val.className = 'qty-val tabular'; val.textContent = String(qty);
              var plus = document.createElement('button');
              plus.type = 'button'; plus.className = 'qty-btn plus'; plus.textContent = '+';
              plus.onclick = function () { updateQty(p.id, 1); };
              stepper.appendChild(minus); stepper.appendChild(val); stepper.appendChild(plus);
              catActions.appendChild(stepper);
            }
            foot.appendChild(catActions);
          } else if (isShowcase) {
            var quoteLink = document.createElement('a');
            quoteLink.className = 'btn-primary';
            quoteLink.style.width = '100%';
            quoteLink.style.fontSize = '13px';
            quoteLink.style.padding = '10px 14px';
            quoteLink.target = '_blank';
            quoteLink.rel = 'noopener noreferrer';
            quoteLink.textContent = 'Solicitar cotización';
            var qMsg = 'Hola ' + (data.brand.name || 'equipo') + ', me interesa cotizar: ' + p.name;
            quoteLink.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(qMsg);
            foot.appendChild(quoteLink);
          } else if (isServices) {
            var sPrice = document.createElement('span');
            sPrice.className = 'card-price tabular';
            sPrice.style.fontSize = '15px';
            sPrice.textContent = p.price > 0 ? fmt(p.price) : 'Previa valoración';
            foot.appendChild(sPrice);

            var srvActions = document.createElement('div');
            srvActions.className = 'card-actions';

            var bookBtn = document.createElement('button');
            bookBtn.type = 'button';
            bookBtn.className = 'btn-primary';
            bookBtn.style.fontSize = '13px';
            bookBtn.style.padding = '9px 14px';
            bookBtn.textContent = 'Agendar cita';
            bookBtn.onclick = function () { openBookingModal(p); };
            srvActions.appendChild(bookBtn);

            foot.appendChild(srvActions);
          }

          body.appendChild(foot);
          card.appendChild(body);
          grid.appendChild(card);
        });
      }

      // Contact footer
      function renderContact() {
        var grid = document.getElementById('contact-grid');
        var c = data.contact || {};
        var html = '';
        if (c.address || c.mapsUrl) {
          html += '<div><h4 class="contact-heading">Ubicación y cobertura</h4>';
          if (c.address) html += '<div>' + escapeText(c.address) + '</div>';
          if (c.mapsUrl) html += '<a class="contact-link" href="' + encodeURI(c.mapsUrl) + '" target="_blank" rel="noopener noreferrer">Ver en Google Maps</a>';
          html += '</div>';
        }
        if (c.hours) {
          html += '<div><h4 class="contact-heading">Horarios</h4><div>' + escapeText(c.hours) + '</div></div>';
        }
        if (c.bankTransfer && c.bankTransfer.trim()) {
          html += '<div><h4 class="contact-heading">Datos para transferencia</h4><div style="white-space:pre-line;">' + escapeText(c.bankTransfer) + '</div></div>';
        }
        var socials = [];
        if (c.instagram) socials.push('<a href="' + encodeURI(c.instagram) + '" target="_blank" rel="noopener noreferrer">Instagram</a>');
        if (c.facebook) socials.push('<a href="' + encodeURI(c.facebook) + '" target="_blank" rel="noopener noreferrer">Facebook</a>');
        if (c.tiktok) socials.push('<a href="' + encodeURI(c.tiktok) + '" target="_blank" rel="noopener noreferrer">TikTok</a>');
        if (socials.length) {
          html += '<div><h4 class="contact-heading">Redes sociales</h4><div class="social-row">' + socials.join('') + '</div></div>';
        }
        grid.innerHTML = html;
      }

      // Cart logic (Template 1 only)
      function updateQty(id, delta) {
        var next = (cart[id] || 0) + delta;
        if (next <= 0) delete cart[id];
        else cart[id] = next;
        renderProducts();
        renderCart();
      }

      function getCartEntries() {
        var list = [];
        availableProducts.forEach(function (p) {
          if (cart[p.id] > 0) list.push({ product: p, quantity: cart[p.id] });
        });
        return list;
      }

      function renderCart() {
        if (!isCatalog) return;
        var entries = getCartEntries();
        var totalQty = 0;
        var subtotal = 0;
        entries.forEach(function (e) {
          totalQty += e.quantity;
          subtotal += e.product.price * e.quantity;
        });

        var countEl = document.getElementById('cart-count');
        if (countEl) {
          countEl.textContent = String(totalQty);
          if (totalQty > 0) countEl.classList.add('has-items');
          else countEl.classList.remove('has-items');
        }

        var emptyEl = document.getElementById('cart-empty-state');
        var filledEl = document.getElementById('cart-filled-content');
        if (totalQty === 0) {
          emptyEl.style.display = 'block';
          filledEl.style.display = 'none';
          return;
        }
        emptyEl.style.display = 'none';
        filledEl.style.display = 'block';
        document.getElementById('drawer-subtotal').textContent = fmt(subtotal);

        var listEl = document.getElementById('cart-items-list');
        listEl.innerHTML = '';
        entries.forEach(function (e) {
          var row = document.createElement('div');
          row.className = 'cart-row';
          var info = document.createElement('div');
          info.innerHTML = '<div style="font-weight:600;font-size:14px;">' + escapeText(e.product.name) + '</div>' +
            '<div class="tabular" style="font-size:13px;color:var(--text-muted);">' + fmt(e.product.price) + ' c/u · ' + fmt(e.product.price * e.quantity) + '</div>';
          var right = document.createElement('div');
          right.style.display = 'flex';
          right.style.alignItems = 'center';
          right.style.gap = '6px';
          var stepper = document.createElement('div');
          stepper.className = 'qty-stepper';
          var m = document.createElement('button');
          m.type = 'button'; m.className = 'qty-btn'; m.textContent = '−';
          m.onclick = function () { updateQty(e.product.id, -1); };
          var q = document.createElement('span');
          q.className = 'qty-val tabular'; q.textContent = String(e.quantity);
          var pl = document.createElement('button');
          pl.type = 'button'; pl.className = 'qty-btn plus'; pl.textContent = '+';
          pl.onclick = function () { updateQty(e.product.id, 1); };
          stepper.appendChild(m); stepper.appendChild(q); stepper.appendChild(pl);
          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'remove-item-btn';
          rm.setAttribute('aria-label', 'Quitar ' + e.product.name);
          rm.innerHTML = '&times;';
          rm.onclick = function () { updateQty(e.product.id, -e.quantity); };
          right.appendChild(stepper);
          right.appendChild(rm);
          row.appendChild(info);
          row.appendChild(right);
          listEl.appendChild(row);
        });

        updateWhatsAppLink(entries, subtotal);
      }

      function renderDeliveryModes() {
        if (!isCatalog) return;
        var modes = (data.contact && data.contact.deliveryModes) || [];
        var field = document.getElementById('delivery-field');
        var container = document.getElementById('delivery-options');
        if (modes.length === 0) {
          field.style.display = 'none';
          return;
        }
        field.style.display = 'block';
        if (modes.indexOf(deliveryMode) === -1) deliveryMode = modes[0];
        container.innerHTML = '';
        modes.forEach(function (m) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'delivery-opt' + (m === deliveryMode ? ' active' : '');
          btn.textContent = m === 'delivery' ? 'Envío a domicilio' : 'Recoger en local';
          btn.onclick = function () {
            deliveryMode = m;
            renderDeliveryModes();
            renderCart();
          };
          container.appendChild(btn);
        });
        document.getElementById('delivery-address-field').style.display = deliveryMode === 'delivery' ? 'block' : 'none';
      }

      function updateWhatsAppLink(entries, total) {
        var phone = ((data.contact && data.contact.whatsapp) || '').replace(/\\D/g, '');
        var customerName = (document.getElementById('customer-name').value || '').trim();
        var customerAddress = (document.getElementById('delivery-address').value || '').trim();
        var orderNotes = (document.getElementById('order-notes').value || '').trim();
        var modes = (data.contact && data.contact.deliveryModes) || [];
        var deliveryLabel = deliveryMode === 'delivery' ? 'Envío a domicilio' : 'Recoger en local';

        var lines = ['Hola *' + ((data.brand.name || '').trim() || 'Tienda') + '*, quiero hacer el siguiente pedido:', ''];
        entries.forEach(function (e) {
          var lineTotal = e.product.price * e.quantity;
          var priceDetail = e.quantity > 1 ? (fmt(e.product.price) + ' c/u') : fmt(e.product.price);
          lines.push('• ' + e.quantity + 'x ' + e.product.name + ' (' + priceDetail + ') — ' + fmt(lineTotal));
        });
        lines.push('');
        lines.push('*Total: ' + fmt(total) + '*');
        if (modes.length > 0 && deliveryMode) {
          lines.push('*Entrega:* ' + deliveryLabel);
          if (deliveryMode === 'delivery' && customerAddress) {
            lines.push('*Dirección:* ' + customerAddress);
          }
        }
        if (customerName) {
          lines.push('*Nombre:* ' + customerName);
        }
        if (orderNotes) {
          lines.push('*Notas:* ' + orderNotes);
        }
        lines.push('');
        lines.push('(Revisa tu pedido y pulsa Enviar para mandarlo al negocio).');

        document.getElementById('wa-send-btn').href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\\n'));
      }

      function openDrawer() {
        var backdrop = document.getElementById('drawer-backdrop');
        backdrop.classList.add('open');
        backdrop.setAttribute('aria-hidden', 'false');
      }
      function closeDrawer() {
        var backdrop = document.getElementById('drawer-backdrop');
        backdrop.classList.remove('open');
        backdrop.setAttribute('aria-hidden', 'true');
      }

      // Booking Modal logic (Template 3)
      function openBookingModal(service) {
        selectedService = service;
        var priceText = service.price > 0 ? fmt(service.price) : 'Previa valoración';
        document.getElementById('booking-service-meta').textContent =
          service.name + ' · ' + (service.duration || 'Por confirmar') + ' · ' + priceText;
        var dateInput = document.getElementById('booking-date');
        if (!dateInput.value) {
          var d = new Date();
          dateInput.value = d.toISOString().slice(0, 10);
        }
        updateBookingLink();
        var backdrop = document.getElementById('booking-backdrop');
        backdrop.classList.add('open');
        backdrop.setAttribute('aria-hidden', 'false');
      }
      function closeBookingModal() {
        var backdrop = document.getElementById('booking-backdrop');
        backdrop.classList.remove('open');
        backdrop.setAttribute('aria-hidden', 'true');
      }
      function updateBookingLink() {
        if (!selectedService) return;
        var phone = ((data.contact && data.contact.whatsapp) || '').replace(/\\D/g, '');
        var name = (document.getElementById('booking-name').value || '').trim() || 'Por confirmar';
        var dateVal = document.getElementById('booking-date').value || 'Por confirmar';
        var priceText = selectedService.price > 0 ? fmt(selectedService.price) : 'Previa valoración';
        var lines = [
          'Hola *' + (data.brand.name || 'Consultorio') + '*, me gustaría agendar una cita:',
          '',
          '• *Servicio:* ' + selectedService.name,
          '• *Duración estimada:* ' + (selectedService.duration || 'Por confirmar'),
          '• *Costo:* ' + priceText,
          '• *Nombre:* ' + name,
          '• *Fecha preferida:* ' + dateVal,
          '• *Turno preferido:* ' + bookingShift
        ];
        document.getElementById('wa-booking-btn').href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\\n'));
      }

      var openCartBtn = document.getElementById('open-cart-btn');
      if (openCartBtn) openCartBtn.onclick = openDrawer;
      var emptyExploreBtn = document.getElementById('empty-explore-btn');
      if (emptyExploreBtn) {
        emptyExploreBtn.onclick = function () {
          closeDrawer();
          var sec = document.getElementById('catalogo');
          if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        };
      }
      document.getElementById('close-cart-btn').onclick = closeDrawer;
      document.getElementById('drawer-backdrop').onclick = function (e) { if (e.target === this) closeDrawer(); };
      document.getElementById('customer-name').addEventListener('input', renderCart);
      document.getElementById('delivery-address').addEventListener('input', renderCart);
      document.getElementById('order-notes').addEventListener('input', renderCart);

      document.getElementById('close-booking-btn').onclick = closeBookingModal;
      document.getElementById('booking-backdrop').onclick = function (e) { if (e.target === this) closeBookingModal(); };
      document.getElementById('booking-name').addEventListener('input', updateBookingLink);
      document.getElementById('booking-date').addEventListener('change', updateBookingLink);
      var shiftButtons = document.querySelectorAll('#booking-shift-options .delivery-opt');
      shiftButtons.forEach(function (btn) {
        btn.onclick = function () {
          bookingShift = btn.getAttribute('data-shift');
          shiftButtons.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          updateBookingLink();
        };
      });

      renderIntro();
      renderCategories();
      renderProducts();
      renderContact();
      renderDeliveryModes();
      renderCart();
    })();
  </script>
</body>
</html>`;
}

export function generateInstructionsTxt(businessName: string): string {
  const safeName = businessName || 'Tu Negocio';
  return `INSTRUCCIONES DE PUBLICACIÓN — ${safeName}
============================================================

Este paquete contiene tu página web lista para usarse y recibir mensajes directos por WhatsApp.

ARCHIVOS INCLUIDOS
------------------
- index.html: Página web completa y autocontenida (estilos, datos, filtros y conexión directa con WhatsApp).
- INSTRUCCIONES.txt: Esta guía rápida.

1. ABRIR EN TU COMPUTADORA (PRUEBA LOCAL)
-----------------------------------------
Haz doble clic sobre el archivo "index.html" para abrirlo en cualquier navegador (Chrome, Safari, Edge o Firefox). No requiere servidor ni conexión especial.

2. SUBIR GRATIS A NETLIFY (RECOMENDADO EN 30 SEGUNDOS)
------------------------------------------------------
1. Descomprime este archivo .zip en una carpeta de tu computadora.
2. Entra a https://app.netlify.com/drop
3. Arrastra la carpeta descomprimida (la que contiene index.html) dentro del recuadro en Netlify.
4. En segundos recibirás tu enlace público (https://tu-catalogo.netlify.app) listo para compartir en Instagram, TikTok o WhatsApp.

3. SUBIR GRATIS A VERCEL
------------------------
Opción web:
1. Crea un proyecto o sube la carpeta a un repositorio en GitHub.
2. Entra a https://vercel.com/new, importa tu repositorio y haz clic en "Deploy" (sin configuración adicional).

Opción rápida por terminal (Vercel CLI):
1. Abre la terminal dentro de la carpeta descomprimida.
2. Ejecuta: npx vercel --prod
3. Sigue los pasos en pantalla y obtendrás tu URL pública al instante.

¿NECESITAS EDITAR CONTENIDO O PLANTILLA?
----------------------------------------
Vuelve a la plataforma, realiza tus cambios en el editor (o importa tu JSON respaldado) y descarga nuevamente el archivo .zip.
`;
}

export async function downloadCatalogZip(catalog: CatalogData): Promise<void> {
  const zip = new JSZip();
  const htmlContent = await generateStandaloneHtml(catalog);
  const instructions = generateInstructionsTxt(catalog.brand.name);

  zip.file('index.html', htmlContent);
  zip.file('INSTRUCCIONES.txt', instructions);

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `catalogo-${slugify(catalog.brand.name)}.zip`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
