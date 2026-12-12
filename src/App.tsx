import { ArrowLeft, Eye, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditorPanel } from './components/EditorPanel';
import { LandingPage } from './components/LandingPage';
import { JsonModal, PublishModal } from './components/Modals';
import { StorefrontPreview } from './components/StorefrontPreview';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_CATALOG_DATA,
  normalizeCatalogData,
} from './data/defaultCatalog';
import {
  CatalogData,
  EditorTab,
  PreviewDevice,
  TemplateId,
} from './types/catalog';
import { downloadCatalogZip } from './utils/exportZip';
import { loadPublishedCatalogFromHash } from './utils/shareLink';

const STORAGE_KEY = 'vitrinawa_catalog_draft_v1';

function getInitialCatalog(): CatalogData {
  if (typeof window !== 'undefined') {
    const fromHash = loadPublishedCatalogFromHash(window.location.hash);
    if (fromHash) return normalizeCatalogData(fromHash);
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
  const [viewMode, setViewMode] = useState<'landing' | 'editor'>('landing');
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [activeTab, setActiveTab] = useState<EditorTab>('identity');
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isStandaloneMode, setIsStandaloneMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(loadPublishedCatalogFromHash(window.location.hash));
  });

  // Persist draft in localStorage when editing (debounced to keep color dragging smooth)
  useEffect(() => {
    if (isStandaloneMode) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
      } catch {
        // Ignore quota exceeded errors
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [catalog, isStandaloneMode]);

  // Listen to hash changes for shared catalog links
  useEffect(() => {
    const onHashChange = () => {
      const shared = loadPublishedCatalogFromHash(window.location.hash);
      if (shared) {
        setCatalog(normalizeCatalogData(shared));
        setIsStandaloneMode(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleOpenEditor = (templateId?: TemplateId, plan?: string) => {
    if (templateId || plan) {
      setCatalog((prev) => ({
        ...prev,
        ...(templateId ? { templateId } : {}),
        ...(plan ? { plan } : {}),
      }));
    }
    setViewMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  if (isStandaloneMode) {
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

  if (viewMode === 'landing') {
    return <LandingPage onOpenEditor={handleOpenEditor} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        onGoHome={() => {
          setViewMode('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        templateId={catalog.templateId}
        onChangeTemplate={handleChangeTemplate}
        previewDevice={previewDevice}
        onChangeDevice={setPreviewDevice}
        onOpenJsonModal={() => setIsJsonModalOpen(true)}
        onDownloadZip={handleDownloadZip}
        isExportingZip={isExportingZip}
        onOpenPublishModal={() => setIsPublishModalOpen(true)}
      />

      {/* Mobile View Switcher (Editor vs Live Preview) */}
      <div className="lg:hidden border-b border-slate-200 bg-white px-4 py-2 flex items-center justify-between gap-2">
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
      <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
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

      {isPublishModalOpen && (
        <PublishModal
          catalog={catalog}
          onClose={() => setIsPublishModalOpen(false)}
          onOpenStandaloneView={() => setIsStandaloneMode(true)}
          onDownloadZip={handleDownloadZip}
        />
      )}
    </div>
  );
}
