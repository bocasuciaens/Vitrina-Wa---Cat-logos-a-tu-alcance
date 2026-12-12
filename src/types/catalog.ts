export type TemplateId =
  | 'catalogo-whatsapp-v1'
  | 'escaparate-empresarial-v1'
  | 'servicios-citas-v1';

export type StoreTheme = 'light' | 'dark' | 'custom';
export type StoreFontFamily =
  | 'Inter'
  | 'Plus Jakarta Sans'
  | 'Poppins'
  | 'Montserrat'
  | 'DM Sans'
  | 'Roboto'
  | 'Playfair Display'
  | 'Lora'
  | 'Space Grotesk'
  | 'Merriweather';
export type DeliveryMode = 'pickup' | 'delivery';
export type PreviewDevice = 'mobile' | 'desktop';
export type EditorTab = 'identity' | 'hero' | 'catalog' | 'contact';
export type AppointmentShift = 'Mañana' | 'Tarde';

export interface BrandConfig {
  name: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  theme: StoreTheme;
  backgroundColor: string;
  fontFamily: StoreFontFamily;
}

export interface HeroConfig {
  headline: string;
  bannerUrl: string;
  ctaText: string;
  badgeText: string;
}

export interface DifferentiatorItem {
  id: string;
  title: string;
  description: string;
}

export interface AboutConfig {
  text: string;
  differentiators: DifferentiatorItem[];
}

export interface SpecialistConfig {
  about: string;
  credentials: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  available: boolean;
  badge?: string;
  duration?: string;
}

export interface ContactConfig {
  whatsapp: string;
  deliveryModes: DeliveryMode[];
  address: string;
  mapsUrl: string;
  hours: string;
  bankTransfer: string;
  customDomain: string;
  instagram: string;
  facebook: string;
  tiktok: string;
}

export interface CatalogData {
  templateId: TemplateId;
  plan: string;
  brand: BrandConfig;
  hero: HeroConfig;
  about: AboutConfig;
  specialist: SpecialistConfig;
  products: CatalogProduct[];
  contact: ContactConfig;
}

export interface ColorPaletteOption {
  id: string;
  name: string;
  hex: string;
}

export interface CartItem {
  product: CatalogProduct;
  quantity: number;
}

export type SubscriptionPlanId = 'trial' | 'zip' | 'hosted' | 'turnkey';
export type BillingCycle = 'one_time' | 'monthly' | 'annual';

export interface UserSession {
  uid?: string;
  email: string;
  displayName?: string;
  photoUrl?: string;
  plan: SubscriptionPlanId;
}

