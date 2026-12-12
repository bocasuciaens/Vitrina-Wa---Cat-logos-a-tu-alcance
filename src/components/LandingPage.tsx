import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Globe,
  LayoutTemplate,
  MessageCircle,
  PackageCheck,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_HERO_BANNER } from '../data/defaultCatalog';
import { SubscriptionPlanId, TemplateId, UserSession } from '../types/catalog';
import { SessionControls } from './SessionControls';

interface LandingPageProps {
  session: UserSession | null;
  onOpenEditor: (templateId?: TemplateId, plan?: string) => void;
  onSelectPlan: (planId: SubscriptionPlanId) => void;
  onOpenSubscription: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const TEMPLATE_CARDS: Array<{
  id: TemplateId;
  title: string;
  subtitle: string;
  features: string[];
  icon: typeof Store;
  cta: string;
}> = [
  {
    id: 'catalogo-whatsapp-v1',
    title: 'Catálogo con Pedido a WhatsApp',
    subtitle:
      'Para comida, tiendas y venta directa con precios visibles y carrito de compras.',
    features: [
      'Filtros automáticos por categoría',
      'Carrito flotante con cálculo de subtotal',
      'Selección de envío a domicilio o recoger',
      'Pedido resumido directo a tu WhatsApp',
    ],
    icon: Store,
    cta: 'Usar Catálogo con Precios',
  },
  {
    id: 'escaparate-empresarial-v1',
    title: 'Escaparate Empresarial',
    subtitle:
      'Para empresas y fabricantes sin mostrar precios, enfocado en exhibición y cotizaciones.',
    features: [
      'Sección Sobre nosotros y 3 diferenciadores',
      'Fichas con etiqueta destacada opcional',
      'Sin precios ni carrito de compras',
      'Botón "Solicitar cotización" por producto',
    ],
    icon: PackageCheck,
    cta: 'Usar Escaparate Empresarial',
  },
  {
    id: 'servicios-citas-v1',
    title: 'Servicios y Citas',
    subtitle:
      'Para consultorios y salones con duración de servicio y pre-agenda de cita.',
    features: [
      'Perfil del especialista o estudio y cédula',
      'Botón destacado de ubicación en Google Maps',
      'Duración estimada y costo o "Previa valoración"',
      'Modal de cita con fecha y turno (Mañana/Tarde)',
    ],
    icon: Calendar,
    cta: 'Usar Servicios y Citas',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01.',
    title: 'Elige plantilla',
    description:
      'Selecciona entre Catálogo con precios, Escaparate sin precios o Servicios y citas según el giro de tu negocio.',
    icon: LayoutTemplate,
  },
  {
    number: '02.',
    title: 'Personaliza en vivo',
    description:
      'Edita colores, tema claro u oscuro, fotos, productos y WhatsApp mientras observas los cambios al instante.',
    icon: SlidersHorizontal,
  },
  {
    number: '03.',
    title: 'Publica tu enlace o descarga tu código',
    description:
      'Comparte tu catálogo publicado o descarga un archivo .zip listo para subir gratis a Netlify o Vercel.',
    icon: Globe,
  },
];

const FAQ_ITEMS = [
  {
    question: '¿Cómo llegan los pedidos o citas a mi WhatsApp?',
    answer:
      'Cuando tu cliente confirma su carrito, solicita una cotización o agenda una cita, la página construye automáticamente un mensaje ordenado con todos los datos y abre el chat directo a tu número de WhatsApp configurado.',
  },
  {
    question: '¿Necesito saber programar o pagar comisiones por venta?',
    answer:
      'No. Editas todo desde formularios visuales en tiempo real y no cobramos ninguna comisión por pedido, cotización ni cita realizada.',
  },
  {
    question: '¿Puedo modificar mis precios, fotos o productos después?',
    answer:
      'Sí. Puedes exportar tu archivo JSON en cualquier momento como respaldo, volver a importarlo en el editor para actualizar precios o disponibilidad, y regenerar tu paquete HTML o enlace.',
  },
  {
    question: '¿Puedo usar mi propio dominio (.com o .com.mx)?',
    answer:
      'Sí. En la modalidad alojada Todo Incluido puedes conectar tu propio dominio (.com, .com.mx u otro). El dominio se adquiere y conserva siempre a tu nombre en tu proveedor habitual, y cuentas con apoyo opcional para configurarlo.',
  },
  {
    question: '¿Qué incluye el paquete HTML (.zip) que descargo?',
    answer:
      'Incluye un archivo index.html autocontenido con tus estilos, imágenes, datos y lógica interactiva ya integrados, además de un archivo INSTRUCCIONES.txt para publicarlo en minutos en Netlify o Vercel.',
  },
];

export function LandingPage({
  session,
  onOpenEditor,
  onSelectPlan,
  onOpenSubscription,
  onOpenLogin,
  onLogout,
}: LandingPageProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <a
            href="#inicio"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              VitrinaWA
            </span>
          </a>

          <nav
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Navegación principal"
          >
            <a
              href="#plantillas"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Plantillas
            </a>
            <a
              href="#como-funciona"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cómo funciona
            </a>
            <a
              href="#planes"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planes
            </a>
            <a
              href="#preguntas"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Preguntas frecuentes
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <SessionControls
              session={session}
              onOpenSubscription={onOpenSubscription}
              onOpenLogin={onOpenLogin}
              onLogout={onLogout}
            />

            <button
              type="button"
              onClick={() => onOpenEditor()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Editor
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="inicio" className="flex-1">
        {/* 1. Hero Section */}
        <section className="px-4 sm:px-6 lg:px-10 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-display text-[clamp(2.15rem,4vw,3.4rem)] font-extrabold tracking-tight leading-[1.08] text-slate-900 [text-wrap:balance]">
                Crea tu página web conectada a WhatsApp en minutos
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Edita en vivo tu logotipo, colores, productos o servicios sin programar. Recibe pedidos, cotizaciones o solicitudes de cita directamente en tu chat de WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenEditor()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Crear mi página gratis
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#plantillas"
                  className="inline-flex items-center justify-center px-4 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Ver plantillas
                </a>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>Sin comisiones por venta</span>
                <span aria-hidden="true">·</span>
                <span>Vista previa móvil y escritorio</span>
                <span aria-hidden="true">·</span>
                <span>Exportación JSON y HTML (.zip)</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src={DEFAULT_HERO_BANNER}
                    alt="Ejemplo de página de catálogo creada con VitrinaWA"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-white/80">
                        Vista previa en tiempo real
                      </p>
                      <p className="font-display text-lg sm:text-xl font-bold mt-0.5">
                        Café Bruma · Pedidos por WhatsApp
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold whitespace-nowrap shrink-0">
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp listo
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Sección "Elige tu plantilla" */}
        <section
          id="plantillas"
          className="px-4 sm:px-6 lg:px-10 py-16 border-t border-slate-200 bg-white"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Elige tu plantilla
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Tres estructuras diseñadas para distintos tipos de negocio. Abre el editor directamente con la que mejor se adapte a tu forma de vender.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TEMPLATE_CARDS.map((tpl) => {
                const Icon = tpl.icon;
                return (
                  <article
                    key={tpl.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 flex flex-col justify-between gap-6 transition-colors hover:border-slate-300"
                  >
                    <div className="space-y-4">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-900">
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {tpl.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {tpl.subtitle}
                        </p>
                      </div>

                      <ul className="space-y-2.5 pt-2 border-t border-slate-200/80">
                        {tpl.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700"
                          >
                            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenEditor(tpl.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {tpl.cta}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Sección "¿Cómo funciona?" */}
        <section
          id="como-funciona"
          className="px-4 sm:px-6 lg:px-10 py-16 border-t border-slate-200 bg-slate-50"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                ¿Cómo funciona?
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                De la idea a tu página conectada a WhatsApp en tres pasos simples.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
                        {step.number}
                      </span>
                      <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        {step.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Sección "Planes flexibles" */}
        <section
          id="planes"
          className="px-4 sm:px-6 lg:px-10 py-16 border-t border-slate-200 bg-white"
        >
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Planes flexibles
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Probar el editor, personalizar tu diseño y previsualizar tu página es completamente gratis. Elige cómo quieres publicarla cuando estés listo.
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-800 shrink-0">
                Oferta de lanzamiento: solo para los primeros 20 negocios (o vigencia de 30 días)
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {/* Tarjeta 1: Código Propio */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500">
                      Pago único
                    </span>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      Código Propio
                    </h3>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-400 line-through tabular-nums">
                      $590 MXN
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                        $390 MXN
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        (Pago único)
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">
                      Precio especial de lanzamiento
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-slate-200">
                    {[
                      'Descarga tu archivo .zip listo para subir',
                      'Sin mensualidades ni comisiones',
                      'Botones de WhatsApp y links de pago incluidos',
                      'Guía rápida de publicación gratuita',
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan('zip')}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
                >
                  Elegir Código Propio
                </button>
              </div>

              {/* Tarjeta 2: Todo Incluido (Más popular) */}
              <div className="rounded-2xl border-2 border-rose-600 bg-slate-900 text-white p-7 flex flex-col justify-between gap-6 shadow-xl">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="block text-xs font-bold uppercase tracking-wider text-rose-400">
                      Más popular
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      Todo Incluido
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-400 line-through tabular-nums">
                      $249 MXN/mes
                    </div>
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-3xl font-extrabold text-white tabular-nums">
                          $149 MXN
                        </span>
                        <span className="text-xs font-medium text-slate-300">
                          / mes
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                        o $1,490 MXN al año
                      </p>
                    </div>
                    <p className="rounded-lg bg-rose-500/15 border border-rose-400/35 px-3 py-2 text-xs font-semibold text-rose-200 leading-snug">
                      Precio congelado de por vida mientras mantengas tu plan activo
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-white/15">
                    {[
                      'Enlace público activo al instante con SSL',
                      'Edita productos, precios y fotos cuando quieras',
                      'Soporte directo por WhatsApp',
                      'Sin contratos forzosos',
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-200"
                      >
                        <Check className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan('hosted')}
                  className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  Asegurar mi lugar
                </button>
              </div>

              {/* Tarjeta 3: Llave en Mano */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500">
                      Nosotros la armamos por ti
                    </span>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      Llave en Mano
                    </h3>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-400 line-through tabular-nums">
                      $1,290 MXN
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                        $790 MXN
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">
                      Cupo limitado por lanzamiento
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-slate-200">
                    {[
                      'Ideal si no tienes tiempo de configurar nada',
                      'Subimos tu logo, fotos y catálogo completo en 24h',
                      'Configuramos tus botones de WhatsApp y cobro',
                      'Incluye primer mes de alojamiento gratis',
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan('turnkey')}
                  className="w-full py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
                >
                  Solicitar servicio
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Sección de Preguntas Frecuentes (FAQ) */}
        <section
          id="preguntas"
          className="px-4 sm:px-6 lg:px-10 py-16 border-t border-slate-200 bg-slate-50"
        >
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Preguntas frecuentes
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Respuestas rápidas sobre la creación, edición y conexión con WhatsApp.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFaqIndex(isOpen ? null : idx)
                      }
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="font-display text-sm sm:text-base font-semibold text-slate-900">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-10 py-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-display font-bold text-slate-900 text-sm">
            <Store className="w-4 h-4" />
            VitrinaWA
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#plantillas" className="hover:text-slate-900">
              Plantillas
            </a>
            <a href="#como-funciona" className="hover:text-slate-900">
              Cómo funciona
            </a>
            <a href="#planes" className="hover:text-slate-900">
              Planes
            </a>
            <button
              type="button"
              onClick={() => onOpenEditor()}
              className="font-semibold text-slate-900 hover:underline cursor-pointer"
            >
              Ir al editor
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
