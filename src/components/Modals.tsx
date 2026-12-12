import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { normalizeCatalogData } from '../data/defaultCatalog';
import {
  getPaymentLinkForPlan,
  getPlanDisplayName,
  SINGLE_PAYMENT_URL,
  SUBSCRIPTION_PLANS,
} from '../data/plans';
import {
  BillingCycle,
  CatalogData,
  SubscriptionPlanId,
  UserSession,
} from '../types/catalog';
import { createPublishedLink } from '../utils/shareLink';
import { requestMercadoPagoCheckout } from '../utils/subscriptionClient';
import { useFirebaseAuth } from './FirebaseProvider';

interface JsonModalProps {
  catalog: CatalogData;
  onClose: () => void;
  onImportJson: (data: CatalogData) => void;
  onResetDefault: () => void;
}

export function JsonModal({
  catalog,
  onClose,
  onImportJson,
  onResetDefault,
}: JsonModalProps) {
  const [mode, setMode] = useState<'export' | 'import'>('export');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');

  const formattedJson = useMemo(
    () => JSON.stringify(catalog, null, 2),
    [catalog]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalogo-whatsapp.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const validateAndApply = (raw: string) => {
    setImportError('');
    try {
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.brand ||
        !parsed.hero ||
        !Array.isArray(parsed.products) ||
        !parsed.contact
      ) {
        setImportError(
          'El JSON no coincide con la estructura requerida (brand, hero, products, contact).'
        );
        return;
      }
      onImportJson(normalizeCatalogData(parsed as Partial<CatalogData>));
      onClose();
    } catch {
      setImportError('JSON inválido. Revisa la sintaxis e intenta de nuevo.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result);
        validateAndApply(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        role="dialog"
        aria-modal="true"
        aria-label="Exportar o importar JSON"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setMode('export')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'export'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => setMode('import')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'import'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Importar JSON
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll flex-1 space-y-4">
          {mode === 'export' ? (
            <>
              <p className="text-xs text-slate-600">
                Objeto JSON centralizado en tiempo real. Puedes copiarlo, descargarlo o respaldarlo para volver a editarlo más adelante.
              </p>
              <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[380px] studio-scroll leading-relaxed">
                {formattedJson}
              </pre>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600">
                  Pega un JSON exportado previamente o carga un archivo <code className="font-mono">.json</code>.
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Cargar archivo .json
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <textarea
                rows={12}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{ "templateId": "catalogo-whatsapp-v1", ... }'
                className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
              />

              {importError && (
                <p className="text-xs font-medium text-rose-600">{importError}</p>
              )}
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar ejemplo
          </button>

          <div className="flex items-center gap-2">
            {mode === 'export' ? (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar JSON
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar .json
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => validateAndApply(importText)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Aplicar JSON
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface PublishModalProps {
  catalog: CatalogData;
  hasActiveSubscription: boolean;
  onToggleTestSubscription: (active: boolean) => void;
  onClose: () => void;
  onOpenStandaloneView: () => void;
  onDownloadZip: () => void;
}

export function PublishModal({
  catalog,
  hasActiveSubscription,
  onToggleTestSubscription,
  onClose,
  onOpenStandaloneView,
  onDownloadZip,
}: PublishModalProps) {
  const [copied, setCopied] = useState(false);

  const linkInfo = useMemo(() => createPublishedLink(catalog), [catalog]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(linkInfo.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Página publicada y actualizada"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Página publicada y actualizada
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900 leading-relaxed">
              <strong className="font-semibold">
                ¡Tu página quedó publicada y actualizada!
              </strong>{' '}
              Ya puedes copiar y compartir tu enlace directo con tus clientes.
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Enlace directo de tu página
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={linkInfo.url}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar
                  </>
                )}
              </button>
            </div>
          </div>

          {catalog.contact.customDomain?.trim() && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
              <strong>Dominio propio indicado:</strong>{' '}
              <span className="font-mono">{catalog.contact.customDomain.trim()}</span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                El dominio se conserva a tu nombre en tu proveedor habitual y puede conectarse al publicar.
              </span>
            </div>
          )}

          {linkInfo.isLocalSnapshot ? (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
              Tus imágenes cargadas en Base64 superan el límite práctico de una URL compartible. Este enlace funciona localmente en este navegador; para publicarlo en tu dominio propio usa <strong>Descargar HTML (.zip)</strong> y súbelo gratis a Netlify o Vercel.
            </p>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed">
              Este enlace codifica todo tu catálogo en la URL para abrirse directamente como página de tienda, o puedes descargar el paquete autocontenido en <code className="font-mono">.zip</code> para subirlo a Netlify o Vercel.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStandaloneView();
              }}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir vista publicada
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onDownloadZip();
              }}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar HTML (.zip)
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Control de prueba (desarrollo)
          </span>
          <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-500 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasActiveSubscription}
              onChange={(e) => onToggleTestSubscription(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-0 cursor-pointer"
            />
            Simular suscripción activa
          </label>
        </div>
      </div>
    </div>
  );
}

interface LoginModalProps {
  currentPlan: SubscriptionPlanId;
  onClose: () => void;
  onLogin: (session: UserSession) => void;
}

export function LoginModal({
  currentPlan,
  onClose,
  onLogin,
}: LoginModalProps) {
  const { loginWithGoogle } = useFirebaseAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setError('');
    setIsLoading(true);
    try {
      const user = await loginWithGoogle();
      onLogin({
        uid: user.uid,
        email: user.email || 'usuario@vitrinawa.com',
        displayName: user.displayName || undefined,
        photoUrl: user.photoURL || undefined,
        plan: currentPlan,
      });
      onClose();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Cerraste la ventana de Google antes de completar el acceso.');
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Tu navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e intenta de nuevo.'
        );
      } else {
        setError(
          'No se pudo iniciar sesión con Google. Intenta nuevamente en unos segundos.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Iniciar sesión con Google"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Iniciar sesión
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Guarda tu borrador en la nube y administra tu plan de VitrinaWA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 leading-relaxed">
            Accede con tu cuenta de Google para sincronizar tu catálogo y productos de forma segura en cualquier dispositivo.
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            {isLoading ? 'Conectando con Google...' : 'Continuar con Google'}
          </button>

          <p className="text-[11px] text-slate-400 text-center">
            Diseñar y previsualizar tu página sigue siendo libre sin necesidad de suscripción previa.
          </p>
        </div>
      </div>
    </div>
  );
}

interface SubscriptionModalProps {
  mode: 'browse' | 'publish-gate';
  session: UserSession | null;
  currentPlan: SubscriptionPlanId;
  hasActiveSubscription: boolean;
  onToggleTestSubscription: (active: boolean) => void;
  onClose: () => void;
  onChoosePlanForCheckout: (planId: SubscriptionPlanId) => void;
  onPublishNow?: () => void;
  onOpenLogin: () => void;
  onGoToLandingPlans?: () => void;
}

export function SubscriptionModal({
  mode,
  session,
  currentPlan,
  hasActiveSubscription,
  onToggleTestSubscription,
  onClose,
  onChoosePlanForCheckout,
  onPublishNow,
  onOpenLogin,
  onGoToLandingPlans,
}: SubscriptionModalProps) {
  const activePlan = session ? session.plan : currentPlan;
  const isPublishGate = mode === 'publish-gate';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-modal="true"
        aria-label={
          isPublishGate
            ? 'Suscripción requerida para publicar'
            : 'Planes y Suscripción'
        }
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                isPublishGate
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-900 text-white'
              }`}
            >
              {isPublishGate ? (
                <Lock className="w-4 h-4" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                {isPublishGate
                  ? 'Suscripción requerida para publicar'
                  : 'Planes y Suscripción'}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Oferta de lanzamiento: primeros 20 negocios · Precio congelado de por vida
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto studio-scroll space-y-5">
          {isPublishGate ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3.5 space-y-1">
              <p className="text-xs sm:text-sm font-semibold text-rose-950">
                Diseñar y previsualizar tu página en vivo (Móvil y Escritorio) es 100% libre.
              </p>
              <p className="text-xs text-rose-800 leading-relaxed">
                Tu borrador está guardado localmente en este navegador. Selecciona un plan para ir al pago y activar tu suscripción antes de publicar.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                {session ? (
                  <span>
                    Sesión iniciada como{' '}
                    <strong className="text-slate-900">{session.email}</strong>{' '}
                    · Plan:{' '}
                    <strong className="text-slate-900">
                      {getPlanDisplayName(activePlan)}
                    </strong>
                  </span>
                ) : (
                  <span>
                    Modo libre (borrador guardado en este navegador) · Estado:{' '}
                    <strong className="text-slate-900">
                      {hasActiveSubscription
                        ? 'Suscripción activa'
                        : 'Sin suscripción activa'}
                    </strong>
                  </span>
                )}
              </div>

              {!session && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Iniciar sesión
                </button>
              )}
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-amber-900">
              Oferta de lanzamiento: solo para los primeros 20 negocios (o vigencia de 30 días)
            </span>
            <span className="font-medium text-amber-800">
              Precio congelado de por vida mientras mantengas tu plan activo
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isCurrentActive =
                hasActiveSubscription && activePlan === plan.id;

              return (
                <div
                  key={plan.id}
                  onClick={() => onChoosePlanForCheckout(plan.id)}
                  className={`rounded-2xl p-5 flex flex-col justify-between gap-5 border-2 transition-all cursor-pointer ${
                    plan.isFeatured
                      ? 'bg-slate-900 text-white border-rose-500 shadow-lg hover:border-rose-400'
                      : 'bg-slate-50/70 text-slate-900 border-slate-200 hover:border-slate-400 hover:bg-white'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`block text-[11px] font-bold uppercase tracking-wider ${
                            plan.isFeatured ? 'text-rose-400' : 'text-slate-500'
                          }`}
                        >
                          {plan.badge || plan.subtitle}
                        </span>
                        <h4 className="font-display text-lg font-bold mt-0.5">
                          {plan.name}
                        </h4>
                      </div>
                      {isCurrentActive && (
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                            plan.isFeatured
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          Activo
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      {plan.regularPrice && (
                        <div className="text-xs text-slate-400 line-through tabular-nums">
                          {plan.regularPrice}
                        </div>
                      )}
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-2xl font-extrabold tabular-nums">
                          {plan.price}
                        </span>
                        {plan.billingLabel && (
                          <span
                            className={`text-xs ${
                              plan.isFeatured
                                ? 'text-slate-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {plan.billingLabel}
                          </span>
                        )}
                      </div>
                      {plan.annualNote && (
                        <p className="text-xs text-slate-300 tabular-nums">
                          {plan.annualNote}
                        </p>
                      )}
                      {plan.highlightNote && (
                        <p
                          className={`text-xs pt-0.5 ${
                            plan.isFeatured
                              ? 'text-rose-200 font-medium'
                              : 'text-slate-600'
                          }`}
                        >
                          {plan.highlightNote}
                        </p>
                      )}
                    </div>

                    <ul
                      className={`space-y-2 pt-3 border-t text-xs ${
                        plan.isFeatured
                          ? 'border-white/15 text-slate-200'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              plan.isFeatured
                                ? 'text-rose-400'
                                : 'text-emerald-600'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChoosePlanForCheckout(plan.id);
                    }}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      plan.isFeatured
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {plan.ctaLabel}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {onGoToLandingPlans ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToLandingPlans();
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
              >
                Ver comparativa de planes en Inicio
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Al seleccionar un plan irás primero a la ventana de Pago / Checkout.
              </span>
            )}

            {hasActiveSubscription && isPublishGate && onPublishNow && (
              <button
                type="button"
                onClick={onPublishNow}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer ml-auto"
              >
                <CheckCircle2 className="w-4 h-4" />
                Suscripción activa · Publicar página ahora
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Discrete dev/test toggle for simulating active subscription */}
        <div className="px-5 sm:px-6 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Modo desarrollo / pruebas locales
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={hasActiveSubscription}
            onClick={() => onToggleTestSubscription(!hasActiveSubscription)}
            className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>Simular suscripción activa</span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                hasActiveSubscription ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                  hasActiveSubscription ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface CheckoutModalProps {
  selectedPlan: SubscriptionPlanId;
  billingCycle: BillingCycle;
  accountId: string;
  session: UserSession | null;
  hasActiveSubscription: boolean;
  onChangeBillingCycle: (cycle: BillingCycle) => void;
  onPreparePayment: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle
  ) => void;
  onRefreshSubscriptionStatus: () => Promise<boolean>;
  onBackToPlans: () => void;
  onClose: () => void;
  onSimulatePaymentConfirmed: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle
  ) => void;
}

export function CheckoutModal({
  selectedPlan,
  billingCycle,
  accountId,
  session,
  hasActiveSubscription,
  onChangeBillingCycle,
  onPreparePayment,
  onRefreshSubscriptionStatus,
  onBackToPlans,
  onClose,
  onSimulatePaymentConfirmed,
}: CheckoutModalProps) {
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [generatedPayment, setGeneratedPayment] = useState<{
    url: string;
    source: 'mercadopago_api' | 'single_payment_url';
    error?: string;
  } | null>(null);
  const [statusNote, setStatusNote] = useState('');

  const chosenPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) ||
    SUBSCRIPTION_PLANS[1];

  const effectiveCycle: BillingCycle =
    chosenPlan.id === 'hosted'
      ? billingCycle === 'annual'
        ? 'annual'
        : 'monthly'
      : 'one_time';

  const displayPrice =
    chosenPlan.id === 'hosted' && effectiveCycle === 'annual'
      ? chosenPlan.annualPrice || '$1,490 MXN'
      : chosenPlan.price;

  const displayRegularPrice =
    chosenPlan.id === 'hosted' && effectiveCycle === 'annual'
      ? chosenPlan.annualRegularPrice
      : chosenPlan.regularPrice;

  const displayBillingLabel =
    chosenPlan.id === 'hosted'
      ? effectiveCycle === 'annual'
        ? '/ año'
        : '/ mes'
      : chosenPlan.billingLabel;

  const configuredDestinationUrl =
    getPaymentLinkForPlan(chosenPlan.id, effectiveCycle) || SINGLE_PAYMENT_URL;

  const handleGoToPay = async () => {
    if (isGeneratingLink) return;
    onPreparePayment(chosenPlan.id, effectiveCycle);
    setStatusNote('');
    setIsGeneratingLink(true);
    try {
      const result = await requestMercadoPagoCheckout({
        planId: chosenPlan.id,
        billingCycle: effectiveCycle,
        userId: accountId,
        email: session?.email,
      });
      setGeneratedPayment({
        url: result.paymentUrl,
        source: result.source,
        error: result.error,
      });
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (isRefreshingStatus) return;
    setIsRefreshingStatus(true);
    setStatusNote('');
    try {
      const isNowActive = await onRefreshSubscriptionStatus();
      if (isNowActive) {
        onClose();
      } else {
        setStatusNote(
          'Aún no recibimos la confirmación del webhook de Mercado Pago para esta cuenta. Si acabas de pagar, espera unos segundos y vuelve a verificar.'
        );
      }
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-modal="true"
        aria-label="Checkout / Suscripción"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                Checkout / Suscripción
              </h3>
              <p className="text-xs text-slate-500 truncate">
                Plan seleccionado: {chosenPlan.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto studio-scroll space-y-5">
          <button
            type="button"
            onClick={onBackToPlans}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Cambiar de plan
          </button>

          {/* Plan & Price Summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Resumen del plan · Lanzamiento
                </span>
                <h4 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {chosenPlan.name}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Referencia:{' '}
                  <span className="font-mono text-slate-700">{accountId}</span>
                </p>
              </div>

              <div className="text-right shrink-0">
                {displayRegularPrice && (
                  <div className="text-xs text-slate-400 line-through tabular-nums">
                    {displayRegularPrice}
                  </div>
                )}
                <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {displayPrice}
                </div>
                {displayBillingLabel && (
                  <div className="text-xs font-medium text-slate-500">
                    {displayBillingLabel}
                  </div>
                )}
              </div>
            </div>

            {chosenPlan.id === 'hosted' && (
              <div className="grid grid-cols-2 gap-2 p-1 bg-white border border-slate-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    onChangeBillingCycle('monthly');
                    setGeneratedPayment(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveCycle === 'monthly'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mensual · $149 MXN/mes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeBillingCycle('annual');
                    setGeneratedPayment(null);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveCycle === 'annual'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Anual · $1,490 MXN/año
                </button>
              </div>
            )}

            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-medium text-amber-900 leading-relaxed">
              Promoción de lanzamiento para los primeros 20 negocios (o 30 días) con precio mensual congelado de por vida mientras mantengas tu plan activo.
            </div>

            <ul className="space-y-2 border-t border-slate-200 pt-3">
              {chosenPlan.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2 text-xs text-slate-700"
                >
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Tu diseño y borrador actual están guardados en este navegador. La publicación permanece{' '}
                <strong className="text-slate-900">bloqueada</strong> hasta confirmar el pago.
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">
                Destino configurado para el cobro:
              </span>{' '}
              <span className="font-mono text-[11px] break-all text-slate-800">
                {generatedPayment?.url || configuredDestinationUrl}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoToPay}
              disabled={isGeneratingLink}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {isGeneratingLink ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CreditCard className="w-4 h-4" />
              )}
              Ir a pagar ({displayPrice})
              <ArrowRight className="w-4 h-4" />
            </button>

            {generatedPayment && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-3 text-xs text-slate-800">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">
                    {generatedPayment.source === 'mercadopago_api'
                      ? 'Enlace de Mercado Pago listo con tu plan seleccionado'
                      : 'Enlace único de cobro listo (borrador y plan guardados)'}
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {generatedPayment.error
                      ? `${generatedPayment.error} Se preparó el enlace configurado de respaldo.`
                      : 'Al abrir el enlace y completar el cobro, el webhook activará tu suscripción automáticamente.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={generatedPayment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir pasarela de pago
                  </a>

                  <button
                    type="button"
                    onClick={handleCheckPaymentStatus}
                    disabled={isRefreshingStatus}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {isRefreshingStatus ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    Verificar estado de pago
                  </button>
                </div>

                {statusNote && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {statusNote}
                  </p>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <p className="text-[11px] text-slate-400 text-center">
                Prueba en desarrollo (sin cobro real)
              </p>
              <button
                type="button"
                onClick={() =>
                  onSimulatePaymentConfirmed(chosenPlan.id, effectiveCycle)
                }
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {hasActiveSubscription
                  ? 'Suscripción ya activa · Volver al editor'
                  : 'Simular pago confirmado'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
