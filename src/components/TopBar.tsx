import {
  Code2,
  Download,
  ExternalLink,
  Home,
  LayoutTemplate,
  Loader2,
  Monitor,
  Smartphone,
  Store,
} from 'lucide-react';
import { TEMPLATE_OPTIONS } from '../data/defaultCatalog';
import { PreviewDevice, TemplateId, UserSession } from '../types/catalog';
import { SessionControls } from './SessionControls';

interface TopBarProps {
  session: UserSession | null;
  onGoHome: () => void;
  onOpenSubscription: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  templateId: TemplateId;
  onChangeTemplate: (templateId: TemplateId) => void;
  previewDevice: PreviewDevice;
  onChangeDevice: (device: PreviewDevice) => void;
  onOpenJsonModal: () => void;
  onDownloadZip: () => void;
  isExportingZip: boolean;
  isCheckingPublish?: boolean;
  onOpenPublishModal: () => void;
}

export function TopBar({
  session,
  onGoHome,
  onOpenSubscription,
  onOpenLogin,
  onLogout,
  templateId,
  onChangeTemplate,
  previewDevice,
  onChangeDevice,
  onOpenJsonModal,
  onDownloadZip,
  isExportingZip,
  isCheckingPublish = false,
  onOpenPublishModal,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      {/* Row 1: Brand + Inicio + Subscription & Session Controls */}
      <div className="px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 min-w-0 shrink-0 cursor-pointer group"
            title="Volver a Inicio"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap group-hover:text-slate-700">
              VitrinaWA
            </span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Inicio
          </button>
        </div>

        <SessionControls
          session={session}
          onOpenSubscription={onOpenSubscription}
          onOpenLogin={onOpenLogin}
          onLogout={onLogout}
        />
      </div>

      {/* Row 2: Editor Workspace Controls (Template, Preview Device, JSON, ZIP, Publish) */}
      <div className="border-t border-slate-100 bg-slate-50/80 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1 min-w-0">
            <LayoutTemplate className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <label
              htmlFor="template-selector-editor"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0 hidden sm:inline"
            >
              Tipo de página
            </label>
            <select
              id="template-selector-editor"
              value={templateId}
              onChange={(e) => onChangeTemplate(e.target.value as TemplateId)}
              className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer max-w-[230px] sm:max-w-xs truncate"
            >
              {TEMPLATE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="hidden md:flex items-center p-0.5 bg-white border border-slate-200 rounded-lg shrink-0"
            role="group"
            aria-label="Modo de vista previa"
          >
            <button
              type="button"
              onClick={() => onChangeDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewDevice === 'mobile'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Móvil
            </button>
            <button
              type="button"
              onClick={() => onChangeDevice('desktop')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewDevice === 'desktop'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Escritorio
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exportar JSON</span>
            <span className="sm:hidden">JSON</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExportingZip}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExportingZip ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Descargar HTML (.zip)</span>
            <span className="sm:hidden">.zip</span>
          </button>

          <button
            type="button"
            onClick={onOpenPublishModal}
            disabled={isCheckingPublish}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isCheckingPublish ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ExternalLink className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isCheckingPublish ? 'Verificando...' : 'Publicar página'}
            </span>
            <span className="sm:hidden">
              {isCheckingPublish ? '...' : 'Publicar'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
