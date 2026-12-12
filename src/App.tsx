import { ArrowLeft, Eye, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditorPanel } from './components/EditorPanel';
import { LandingPage } from './components/LandingPage';
import {
  CheckoutModal,
  JsonModal,
  LoginModal,
  PublishModal,
  SubscriptionModal,
} from './components/Modals';
import { StorefrontPreview } from './components/StorefrontPreview';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_CATALOG_DATA,
  normalizeCatalogData,
} from './data/defaultCatalog';
import { normalizePlanId } from './data/plans';
import {
  CatalogData,
  EditorTab,
  PreviewDevice,
  SubscriptionPlanId,
  TemplateId,
  UserSession,
} from './types/catalog';
import { downloadCatalogZip } from './utils/exportZip';
import { loadPublishedCatalogFromHash } from './utils/shareLink';

const STORAGE_KEY = 'vitrinawa_catalog_draft_v1';
const SESSION_STORAGE_KEY = 'vitrinawa_session_v1';

function getInitialSession(): UserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string' && parsed.email.trim()) {
      return {
        email: parsed.email.trim(),
        plan: normalizePlanId(parsed.plan),
      };
    }
  } catch {
    // Ignore storage parse error
  }
  return null;
}

function getInitialCatalog(): CatalogData {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          parsed.brand &&
          parsed.hero &&
          Array.isArray(parsed.products)
        ) {
          return normalizeCatalogData(parsed as Partial<CatalogData>);
        }
      }
    } catch {
      // Fallback to default
    }
  }
  return DEFAULT_CATALOG_DATA;
}

export default function App() {
  const [catalog, setCatalog] = useState<CatalogData>(getInitialCatalog);
  const [viewMode, setViewMode] = useState<'landing' | 'editor'>('editor');
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [activeTab, setActiveTab] = useState<EditorTab>('identity');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>('hosted');
  const [subscriptionModalMode, setSubscriptionModalMode] = useState<
    'browse' | 'publish-gate'
  >('browse');
  const [hasActiveSubscription, setHasActiveSubscription] =
    useState<boolean>(false);
  const [session, setSession] = useState<UserSession | null>(getInitialSession);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isStandaloneMode, setIsStandaloneMode] = useState<boolean>(false);

  const persistDraftNow = (data: CatalogData) => {
    if (hasActiveSubscription && isStandaloneMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota exceeded errors
    }
  };

  // Persist or clear user session in localStorage
  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [session]);

  // Ensure published views never remain open without an active subscription
  useEffect(() => {
    if (!hasActiveSubscription) {
      setIsStandaloneMode(false);
      setIsPublishModalOpen(false);
    }
  }, [hasActiveSubscription]);

  // Persist draft in localStorage when editing (debounced to keep color dragging smooth)
  useEffect(() => {
    if (hasActiveSubscription && isStandaloneMode) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
      } catch {
        // Ignore quota exceeded errors
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [catalog, hasActiveSubscription, isStandaloneMode]);

  // Listen to hash changes for shared catalog links only when subscription is active
  useEffect(() => {
    const onHashChange = () => {
      if (!hasActiveSubscription) {
        setIsStandaloneMode(false);
        return;
      }
      const shared = loadPublishedCatalogFromHash(window.location.hash);
      if (shared) {
        setCatalog(normalizeCatalogData(shared));
        setIsStandaloneMode(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [hasActiveSubscription]);

  const handleOpenEditor = (templateId?: TemplateId, plan?: string) => {
    if (templateId || plan) {
      setCatalog((prev) => ({
        ...prev,
        ...(templateId ? { templateId } : {}),
        ...(plan ? { plan } : {}),
      }));
      if (plan) {
        const normalizedPlan = normalizePlanId(plan);
        setSession((prev) =>
          prev ? { ...prev, plan: normalizedPlan } : prev
        );
      }
    }
    setViewMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = (nextSession: UserSession) => {
    setSession(nextSession);
    setCatalog((prev) => ({
      ...prev,
      plan: nextSession.plan,
    }));
    if (nextSession.plan !== 'trial') {
      setHasActiveSubscription(true);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setHasActiveSubscription(false);
  };

  const handleChoosePlanForCheckout = (planId: SubscriptionPlanId) => {
    persistDraftNow(catalog);
    setSelectedPlan(planId);
    setCatalog((prev) => ({
      ...prev,
      plan: planId,
    }));
    setSession((prev) => (prev ? { ...prev, plan: planId } : prev));
    setIsSubscriptionModalOpen(false);
    setIsCheckoutModalOpen(true);
  };

  const handleSimulatePaymentConfirmed = (planId: SubscriptionPlanId) => {
    setSelectedPlan(planId);
    setCatalog((prev) => ({
      ...prev,
      plan: planId,
    }));
    setSession((prev) => (prev ? { ...prev, plan: planId } : prev));
    setHasActiveSubscription(true);
  };

  const handleToggleTestSubscription = (active: boolean) => {
    setHasActiveSubscription(active);
    if (!active) {
      setIsStandaloneMode(false);
      if (isPublishModalOpen) {
        setIsPublishModalOpen(false);
        setSubscriptionModalMode('publish-gate');
        setIsSubscriptionModalOpen(true);
      }
    }
  };

  const handleOpenSubscriptionBrowse = () => {
    persistDraftNow(catalog);
    setSubscriptionModalMode('browse');
    setIsSubscriptionModalOpen(true);
  };

  const handlePublish = () => {
    persistDraftNow(catalog);
    if (!hasActiveSubscription) {
      setIsPublishModalOpen(false);
      setIsStandaloneMode(false);
      setSubscriptionModalMode('publish-gate');
      setIsSubscriptionModalOpen(true);
      return;
    }
    setIsPublishModalOpen(true);
  };

  const handleChangeTemplate = (templateId: TemplateId) => {
    setCatalog((prev) => ({
      ...prev,
      templateId,
    }));
  };

  const handleDownloadZip = async () => {
    if (isExportingZip) return;
    setIsExportingZip(true);
    try {
      await downloadCatalogZip(catalog);
    } finally {
      setIsExportingZip(false);
    }
  };

  const exitStandaloneMode = () => {
    setIsStandaloneMode(false);
    setViewMode('editor');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  if (hasActiveSubscription && isStandaloneMode) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between gap-4 text-xs">
          <span className="font-medium text-slate-200 truncate">
            Vista previa publicada — {catalog.brand.name || 'Catálogo'}
          </span>
          <button
            type="button"
            onClick={exitStandaloneMode}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al editor
          </button>
        </div>
        <div className="flex-1">
          <StorefrontPreview catalog={catalog} device="desktop" standalone />
        </div>
      </div>
    );
  }

  const activePlanId = session
    ? session.plan
    : normalizePlanId(catalog.plan);

  const sharedAuthModals = (
    <>
      {isLoginModalOpen && (
        <LoginModal
          currentPlan="trial"
          onClose={() => setIsLoginModalOpen(false)}
          onLogin={handleLogin}
        />
      )}

      {isSubscriptionModalOpen && (
        <SubscriptionModal
          mode={subscriptionModalMode}
          session={session}
          currentPlan={activePlanId}
          hasActiveSubscription={hasActiveSubscription}
          onToggleTestSubscription={handleToggleTestSubscription}
          onClose={() => setIsSubscriptionModalOpen(false)}
          onChoosePlanForCheckout={handleChoosePlanForCheckout}
          onPublishNow={() => {
            if (!hasActiveSubscription) return;
            persistDraftNow(catalog);
            setIsSubscriptionModalOpen(false);
            handlePublish();
          }}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onGoToLandingPlans={() => {
            setViewMode('landing');
            window.setTimeout(() => {
              const el = document.getElementById('planes');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
        />
      )}

      {isCheckoutModalOpen && (
        <CheckoutModal
          selectedPlan={selectedPlan}
          session={session}
          hasActiveSubscription={hasActiveSubscription}
          onBackToPlans={() => {
            setIsCheckoutModalOpen(false);
            setIsSubscriptionModalOpen(true);
          }}
          onClose={() => setIsCheckoutModalOpen(false)}
          onSimulatePaymentConfirmed={handleSimulatePaymentConfirmed}
          onPublishAfterPayment={() => {
            if (!hasActiveSubscription) return;
            setIsCheckoutModalOpen(false);
            handlePublish();
          }}
        />
      )}
    </>
  );

  if (viewMode === 'landing') {
    return (
      <>
        <LandingPage
          session={session}
          onOpenEditor={handleOpenEditor}
          onSelectPlan={handleChoosePlanForCheckout}
          onOpenSubscription={handleOpenSubscriptionBrowse}
          onOpenLogin={() => setIsLoginModalOpen(true)}
          onLogout={handleLogout}
        />
        {sharedAuthModals}
      </>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        session={session}
        onGoHome={() => {
          setViewMode('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSubscription={handleOpenSubscriptionBrowse}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
        templateId={catalog.templateId}
        onChangeTemplate={handleChangeTemplate}
        previewDevice={previewDevice}
        onChangeDevice={setPreviewDevice}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onDownloadZip={handleDownloadZip}
        isExportingZip={isExportingZip}
        onOpenPublishModal={handlePublish}
      />

      {/* Mobile View Switcher (Editor vs Live Preview) */}
      <div className="lg:hidden border-b border-slate-200 bg-white px-4 py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="grid grid-cols-2 w-full p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mobilePane === 'editor'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Editor
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mobilePane === 'preview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Vista previa
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
        <div
          className={`${
            mobilePane === 'editor' ? 'block' : 'hidden'
          } lg:block lg:h-full`}
        >
          <EditorPanel
            catalog={catalog}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            onChangeCatalog={setCatalog}
          />
        </div>

        <div
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 lg:h-full`}
        >
          <StorefrontPreview catalog={catalog} device={previewDevice} />
        </div>
      </div>

      {isJsonModalOpen && (
        <JsonModal
          catalog={catalog}
          onClose={() => setIsJsonModalOpen(false)}
          onImportJson={(next) => setCatalog(normalizeCatalogData(next))}
          onResetDefault={() => setCatalog(DEFAULT_CATALOG_DATA)}
        />
      )}

      {hasActiveSubscription && isPublishModalOpen && (
        <PublishModal
          catalog={catalog}
          hasActiveSubscription={hasActiveSubscription}
          onToggleTestSubscription={handleToggleTestSubscription}
          onClose={() => setIsPublishModalOpen(false)}
          onOpenStandaloneView={() => {
            if (!hasActiveSubscription) return;
            setIsStandaloneMode(true);
          }}
          onDownloadZip={handleDownloadZip}
        />
      )}

      {sharedAuthModals}
    </div>
  );
}
