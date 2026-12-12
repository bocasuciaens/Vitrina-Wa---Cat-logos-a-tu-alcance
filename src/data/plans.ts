import { SubscriptionPlanId } from '../types/catalog';

export interface SubscriptionPlanMeta {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  subtitle: string;
  regularPrice?: string;
  price: string;
  billingLabel: string;
  annualNote?: string;
  highlightNote?: string;
  features: string[];
  ctaLabel: string;
  isFeatured?: boolean;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanMeta[] = [
  {
    id: 'zip',
    name: 'Código Propio',
    subtitle: 'Pago único',
    regularPrice: '$590 MXN',
    price: '$390 MXN',
    billingLabel: '(Pago único)',
    highlightNote: 'Precio especial de lanzamiento',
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
    billingLabel: '/ mes',
    annualNote: 'o $1,490 MXN al año',
    highlightNote:
      'Precio congelado de por vida mientras mantengas tu plan activo',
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
    billingLabel: '',
    highlightNote: 'Cupo limitado por lanzamiento',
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
