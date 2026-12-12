import type { BillingCycle, SubscriptionPlanId } from '../types/catalog';

export interface SubscriptionPlanMeta {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  subtitle: string;
  regularPrice?: string;
  price: string;
  numericPrice: number;
  billingLabel: string;
  annualPrice?: string;
  annualNumericPrice?: number;
  annualRegularPrice?: string;
  annualNote?: string;
  highlightNote?: string;
  features: string[];
  ctaLabel: string;
  isFeatured?: boolean;
}

/**
 * Enlace único configurable de cobro para MiVitrinaWa.
 * Si configuras MP_ACCESS_TOKEN en tu servidor o Vercel, la app generará
 * automáticamente una preferencia de Mercado Pago con el monto exacto del plan elegido.
 * Si no hay token configurado, se utilizará este enlace único o PAYMENT_LINKS.
 */
export const SINGLE_PAYMENT_URL =
  import.meta.env.VITE_SINGLE_PAYMENT_URL?.trim() ||
  'https://link.mercadopago.com.mx/vitrinawa';

/**
 * Mapa opcional de enlaces por plan/ciclo (usa SINGLE_PAYMENT_URL por defecto
 * para trabajar con un solo enlace de cobro, o personaliza URLs distintas si lo prefieres).
 */
export const PAYMENT_LINKS: Record<
  'zip' | 'hosted_monthly' | 'hosted_annual' | 'turnkey',
  string
> = {
  zip: SINGLE_PAYMENT_URL,
  hosted_monthly: SINGLE_PAYMENT_URL,
  hosted_annual: SINGLE_PAYMENT_URL,
  turnkey: SINGLE_PAYMENT_URL,
};

export function getPaymentLinkForPlan(
  planId: SubscriptionPlanId,
  billingCycle: BillingCycle = 'monthly'
): string {
  if (planId === 'zip') return PAYMENT_LINKS.zip;
  if (planId === 'turnkey') return PAYMENT_LINKS.turnkey;
  if (planId === 'hosted') {
    return billingCycle === 'annual'
      ? PAYMENT_LINKS.hosted_annual
      : PAYMENT_LINKS.hosted_monthly;
  }
  return SINGLE_PAYMENT_URL;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanMeta[] = [
  {
    id: 'zip',
    name: 'Código Propio',
    subtitle: 'Pago único',
    regularPrice: '$590 MXN',
    price: '$390 MXN',
    numericPrice: 390,
    billingLabel: '(Pago único)',
    highlightNote: 'Precio especial de lanzamiento · Primeros 20 negocios o 30 días',
    features: [
      'Descarga tu archivo .zip listo para subir',
      'Sin mensualidades ni comisiones',
      'Botones de WhatsApp y datos de pago incluidos',
      'Guía rápida de publicación gratuita',
    ],
    ctaLabel: 'Elegir Código Propio',
  },
  {
    id: 'hosted',
    name: 'Todo Incluido',
    badge: 'Más popular',
    subtitle: 'Alojamiento y edición',
    regularPrice: '$249 MXN/mes',
    price: '$149 MXN',
    numericPrice: 149,
    billingLabel: '/ mes',
    annualRegularPrice: '$2,988 MXN/año',
    annualPrice: '$1,490 MXN',
    annualNumericPrice: 1490,
    annualNote: 'o $1,490 MXN al año',
    highlightNote:
      'Oferta de lanzamiento (primeros 20 negocios o 30 días): precio mensual congelado de por vida mientras mantengas tu plan activo',
    features: [
      'Enlace público activo al instante con SSL',
      'Edita productos, precios y fotos cuando quieras',
      'Soporte directo por WhatsApp',
      'Sin contratos forzosos',
    ],
    ctaLabel: 'Asegurar mi lugar',
    isFeatured: true,
  },
  {
    id: 'turnkey',
    name: 'Llave en Mano',
    subtitle: 'Nosotros la armamos por ti',
    regularPrice: '$1,290 MXN',
    price: '$790 MXN',
    numericPrice: 790,
    billingLabel: '(Pago único)',
    highlightNote: 'Cupo limitado por lanzamiento · Primeros 20 negocios o 30 días',
    features: [
      'Ideal si no tienes tiempo de configurar nada',
      'Subimos tu logo, fotos y catálogo completo en 24h',
      'Configuramos tus botones de WhatsApp y cobro',
      'Incluye primer mes de alojamiento gratis',
    ],
    ctaLabel: 'Solicitar servicio',
  },
];

export function normalizePlanId(plan?: string): SubscriptionPlanId {
  if (
    plan === 'zip' ||
    plan === 'hosted' ||
    plan === 'turnkey' ||
    plan === 'trial'
  ) {
    return plan;
  }
  return 'trial';
}

export function getPlanDisplayName(plan?: string): string {
  switch (normalizePlanId(plan)) {
    case 'zip':
      return 'Código Propio';
    case 'hosted':
      return 'Todo Incluido';
    case 'turnkey':
      return 'Llave en Mano';
    case 'trial':
    default:
      return 'Sin plan / Prueba';
  }
}
