import { AppointmentShift, CartItem, DeliveryMode } from '../types/catalog';

export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function normalizeExternalUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `$${formatted}`;
}

export function buildWhatsAppOrderUrl(params: {
  whatsapp: string;
  businessName: string;
  customerName: string;
  deliveryMode?: DeliveryMode;
  hasDeliveryModes?: boolean;
  deliveryAddress?: string;
  notes?: string;
  items: CartItem[];
  total: number;
}): string {
  const phone = sanitizeWhatsAppNumber(params.whatsapp);
  const deliveryLabel =
    params.deliveryMode === 'delivery'
      ? 'Envío a domicilio'
      : 'Recoger en local';

  const lines: string[] = [
    `Hola *${params.businessName.trim() || 'Tienda'}*, quiero hacer el siguiente pedido:`,
    '',
  ];

  params.items.forEach((item) => {
    const lineTotal = item.product.price * item.quantity;
    const priceDetail =
      item.quantity > 1
        ? `${formatCurrency(item.product.price)} c/u`
        : formatCurrency(item.product.price);
    lines.push(
      `• ${item.quantity}x ${item.product.name} (${priceDetail}) — ${formatCurrency(lineTotal)}`
    );
  });

  lines.push('');
  lines.push(`*Total: ${formatCurrency(params.total)}*`);

  if (params.hasDeliveryModes && params.deliveryMode) {
    lines.push(`*Entrega:* ${deliveryLabel}`);
    if (params.deliveryMode === 'delivery' && params.deliveryAddress?.trim()) {
      lines.push(`*Dirección:* ${params.deliveryAddress.trim()}`);
    }
  }

  if (params.customerName.trim()) {
    lines.push(`*Nombre:* ${params.customerName.trim()}`);
  }

  if (params.notes?.trim()) {
    lines.push(`*Notas:* ${params.notes.trim()}`);
  }

  lines.push('');
  lines.push('(Revisa tu pedido y pulsa Enviar para mandarlo al negocio).');

  const encodedText = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${phone}?text=${encodedText}`;
}

export function buildWhatsAppQuoteUrl(params: {
  whatsapp: string;
  businessName: string;
  productName: string;
}): string {
  const phone = sanitizeWhatsAppNumber(params.whatsapp);
  const text = `Hola ${params.businessName || 'equipo'}, me interesa cotizar: ${params.productName}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppAppointmentUrl(params: {
  whatsapp: string;
  businessName: string;
  serviceName: string;
  duration?: string;
  price?: number;
  customerName: string;
  preferredDate: string;
  shift: AppointmentShift;
}): string {
  const phone = sanitizeWhatsAppNumber(params.whatsapp);
  const priceLabel =
    params.price && params.price > 0
      ? formatCurrency(params.price)
      : 'Previa valoración';

  const lines: string[] = [
    `Hola *${params.businessName || 'Consultorio'}*, me gustaría agendar una cita:`,
    '',
    `• *Servicio:* ${params.serviceName}`,
    `• *Duración estimada:* ${params.duration?.trim() || 'Por confirmar'}`,
    `• *Costo:* ${priceLabel}`,
    `• *Nombre:* ${params.customerName.trim() || 'Por confirmar'}`,
    `• *Fecha preferida:* ${params.preferredDate || 'Por confirmar'}`,
    `• *Turno preferido:* ${params.shift}`,
  ];

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
