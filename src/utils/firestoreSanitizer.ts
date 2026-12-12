import { DEFAULT_ABOUT_CONFIG, MAX_DIFFERENTIATORS, MAX_PRODUCTS } from '../data/defaultCatalog';
import { normalizePlanId } from '../data/plans';
import type {
  BillingCycle,
  CatalogData,
  CatalogProduct,
  DeliveryMode,
  SubscriptionPlanId,
  TemplateId,
} from '../types/catalog';

// Volumetric bounds mirrored verbatim from firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  HEX_PATTERN: /^#[0-9A-Fa-f]{6}$/,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 120,
  URL_MAX: 1000,
  BRAND_NAME_MAX: 120,
  TAGLINE_MAX: 300,
  FONT_FAMILY_MAX: 60,
  HERO_HEADLINE_MAX: 200,
  HERO_CTA_MAX: 80,
  HERO_BADGE_MAX: 160,
  ABOUT_TEXT_MAX: 1000,
  DIFF_ID_MAX: 64,
  DIFF_TITLE_MAX: 120,
  DIFF_DESC_MAX: 400,
  SPECIALIST_ABOUT_MAX: 1000,
  SPECIALIST_CRED_MAX: 300,
  WHATSAPP_MAX: 40,
  ADDRESS_MAX: 300,
  HOURS_MAX: 200,
  BANK_TRANSFER_MAX: 500,
  CUSTOM_DOMAIN_MAX: 253,
  SOCIAL_MAX: 300,
  PRODUCT_NAME_MAX: 160,
  PRODUCT_CATEGORY_MAX: 80,
  PRODUCT_PRICE_MAX: 10000000,
  PRODUCT_DESC_MAX: 600,
  PRODUCT_BADGE_MAX: 60,
  PRODUCT_DURATION_MAX: 60,
  MAX_DIFFS: MAX_DIFFERENTIATORS,
  MAX_PRODUCTS,
} as const;

export function clampText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function sanitizeFirestoreId(raw: unknown, fallbackPrefix = 'item'): string {
  const cleaned =
    typeof raw === 'string'
      ? raw.replace(/[^a-zA-Z0-9_\-]/g, '-').replace(/-+/g, '-').slice(0, BLUEPRINT_LIMITS.ID_MAX)
      : '';
  if (cleaned && BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (BLUEPRINT_LIMITS.HEX_PATTERN.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const shortMatch = /^#([0-9A-Fa-f]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function sanitizeCloudUrl(raw: unknown, maxLength = BLUEPRINT_LIMITS.URL_MAX): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  // Never store inline base64 data blobs inside Firestore documents
  if (trimmed.startsWith('data:')) {
    return '';
  }
  return trimmed.slice(0, maxLength);
}

export function sanitizePlan(raw: unknown): SubscriptionPlanId {
  return normalizePlanId(typeof raw === 'string' ? raw : 'trial');
}

export function sanitizeBillingCycle(raw: unknown): BillingCycle {
  if (raw === 'annual' || raw === 'one_time' || raw === 'monthly') {
    return raw;
  }
  return 'monthly';
}

export function sanitizeTemplateId(raw: unknown): TemplateId {
  if (
    raw === 'escaparate-empresarial-v1' ||
    raw === 'servicios-citas-v1'
  ) {
    return raw;
  }
  return 'catalogo-whatsapp-v1';
}

export interface SanitizedUserProfilePayload {
  userId: string;
  email: string;
  displayName: string;
  photoUrl: string;
  selectedPlan: SubscriptionPlanId;
  billingCycle: BillingCycle;
}

export function sanitizeUserProfileForFirestore(params: {
  userId: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  selectedPlan: SubscriptionPlanId;
  billingCycle: BillingCycle;
}): SanitizedUserProfilePayload {
  return {
    userId: sanitizeFirestoreId(params.userId, 'usr'),
    email: clampText(params.email || '', BLUEPRINT_LIMITS.EMAIL_MAX),
    displayName: clampText(params.displayName || '', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
    photoUrl: sanitizeCloudUrl(params.photoURL || '', BLUEPRINT_LIMITS.URL_MAX),
    selectedPlan: sanitizePlan(params.selectedPlan),
    billingCycle: sanitizeBillingCycle(params.billingCycle),
  };
}

export interface SanitizedStorefrontPayload {
  storeId: string;
  ownerId: string;
  templateId: TemplateId;
  plan: SubscriptionPlanId;
  brand: CatalogData['brand'];
  hero: CatalogData['hero'];
  about: CatalogData['about'];
  specialist: CatalogData['specialist'];
  contact: CatalogData['contact'];
}

export interface SanitizedProductPayload extends CatalogProduct {
  storeId: string;
  ownerId: string;
  sortOrder: number;
}

export function sanitizeCatalogForFirestore(
  uid: string,
  catalog: CatalogData
): {
  storefront: SanitizedStorefrontPayload;
  products: SanitizedProductPayload[];
} {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const validTheme =
    catalog.brand.theme === 'dark' || catalog.brand.theme === 'custom'
      ? catalog.brand.theme
      : 'light';

  const differentiators = (
    Array.isArray(catalog.about?.differentiators) &&
    catalog.about.differentiators.length > 0
      ? catalog.about.differentiators
      : DEFAULT_ABOUT_CONFIG.differentiators
  )
    .slice(0, BLUEPRINT_LIMITS.MAX_DIFFS)
    .map((diff, idx) => ({
      id: sanitizeFirestoreId(diff.id || `diff-${idx + 1}`, `diff-${idx + 1}`).slice(
        0,
        BLUEPRINT_LIMITS.DIFF_ID_MAX
      ),
      title: clampText(diff.title, BLUEPRINT_LIMITS.DIFF_TITLE_MAX),
      description: clampText(diff.description, BLUEPRINT_LIMITS.DIFF_DESC_MAX),
    }));

  const deliveryModes: DeliveryMode[] = Array.isArray(catalog.contact?.deliveryModes)
    ? Array.from(
        new Set(
          catalog.contact.deliveryModes.filter(
            (m): m is DeliveryMode => m === 'pickup' || m === 'delivery'
          )
        )
      ).slice(0, 2)
    : ['pickup', 'delivery'];

  const storefront: SanitizedStorefrontPayload = {
    storeId: safeUid,
    ownerId: safeUid,
    templateId: sanitizeTemplateId(catalog.templateId),
    plan: sanitizePlan(catalog.plan),
    brand: {
      name: clampText(catalog.brand?.name, BLUEPRINT_LIMITS.BRAND_NAME_MAX),
      tagline: clampText(catalog.brand?.tagline, BLUEPRINT_LIMITS.TAGLINE_MAX),
      logoUrl: sanitizeCloudUrl(catalog.brand?.logoUrl, BLUEPRINT_LIMITS.URL_MAX),
      primaryColor: sanitizeHexColor(catalog.brand?.primaryColor, '#E11D48'),
      theme: validTheme,
      backgroundColor: sanitizeHexColor(
        catalog.brand?.backgroundColor,
        validTheme === 'dark' ? '#0F172A' : '#FFFFFF'
      ),
      fontFamily: (clampText(
        catalog.brand?.fontFamily || 'Plus Jakarta Sans',
        BLUEPRINT_LIMITS.FONT_FAMILY_MAX
      ) || 'Plus Jakarta Sans') as CatalogData['brand']['fontFamily'],
    },
    hero: {
      headline: clampText(catalog.hero?.headline, BLUEPRINT_LIMITS.HERO_HEADLINE_MAX),
      bannerUrl: sanitizeCloudUrl(catalog.hero?.bannerUrl, BLUEPRINT_LIMITS.URL_MAX),
      ctaText: clampText(catalog.hero?.ctaText, BLUEPRINT_LIMITS.HERO_CTA_MAX),
      badgeText: clampText(catalog.hero?.badgeText, BLUEPRINT_LIMITS.HERO_BADGE_MAX),
    },
    about: {
      text: clampText(catalog.about?.text, BLUEPRINT_LIMITS.ABOUT_TEXT_MAX),
      differentiators,
    },
    specialist: {
      about: clampText(catalog.specialist?.about, BLUEPRINT_LIMITS.SPECIALIST_ABOUT_MAX),
      credentials: clampText(
        catalog.specialist?.credentials,
        BLUEPRINT_LIMITS.SPECIALIST_CRED_MAX
      ),
    },
    contact: {
      whatsapp: clampText(catalog.contact?.whatsapp, BLUEPRINT_LIMITS.WHATSAPP_MAX),
      deliveryModes,
      address: clampText(catalog.contact?.address, BLUEPRINT_LIMITS.ADDRESS_MAX),
      mapsUrl: sanitizeCloudUrl(catalog.contact?.mapsUrl, BLUEPRINT_LIMITS.URL_MAX),
      hours: clampText(catalog.contact?.hours, BLUEPRINT_LIMITS.HOURS_MAX),
      bankTransfer: clampText(
        catalog.contact?.bankTransfer,
        BLUEPRINT_LIMITS.BANK_TRANSFER_MAX
      ),
      customDomain: clampText(
        catalog.contact?.customDomain,
        BLUEPRINT_LIMITS.CUSTOM_DOMAIN_MAX
      ),
      instagram: clampText(catalog.contact?.instagram, BLUEPRINT_LIMITS.SOCIAL_MAX),
      facebook: clampText(catalog.contact?.facebook, BLUEPRINT_LIMITS.SOCIAL_MAX),
      tiktok: clampText(catalog.contact?.tiktok, BLUEPRINT_LIMITS.SOCIAL_MAX),
    },
  };

  const seenIds = new Set<string>();
  const products: SanitizedProductPayload[] = (
    Array.isArray(catalog.products) ? catalog.products : []
  )
    .slice(0, BLUEPRINT_LIMITS.MAX_PRODUCTS)
    .map((p, index) => {
      let id = sanitizeFirestoreId(p.id, `prod-${index + 1}`);
      if (seenIds.has(id)) {
        id = `${id.slice(0, 110)}-${index + 1}`;
      }
      seenIds.add(id);

      const rawPrice = Number(p.price);
      const safePrice =
        Number.isFinite(rawPrice) && rawPrice >= 0
          ? Math.min(rawPrice, BLUEPRINT_LIMITS.PRODUCT_PRICE_MAX)
          : 0;

      return {
        id,
        storeId: safeUid,
        ownerId: safeUid,
        name: clampText(p.name, BLUEPRINT_LIMITS.PRODUCT_NAME_MAX),
        category: clampText(p.category || 'General', BLUEPRINT_LIMITS.PRODUCT_CATEGORY_MAX),
        price: safePrice,
        description: clampText(p.description, BLUEPRINT_LIMITS.PRODUCT_DESC_MAX),
        imageUrl: sanitizeCloudUrl(p.imageUrl, BLUEPRINT_LIMITS.URL_MAX),
        available: p.available !== false,
        badge: clampText(p.badge || '', BLUEPRINT_LIMITS.PRODUCT_BADGE_MAX),
        duration: clampText(p.duration || '', BLUEPRINT_LIMITS.PRODUCT_DURATION_MAX),
        sortOrder: index,
      };
    });

  return { storefront, products };
}
