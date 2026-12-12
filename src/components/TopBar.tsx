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
import { PreviewDevice, TemplateId } from '../types/catalog';

interface TopBarProps {
  onGoHome: () => void;
  templateId: TemplateId;
  onChangeTemplate: (templateId: TemplateId) => void;
  previewDevice: PreviewDevice;
  onChangeDevice: (device: PreviewDevice) => void;
  onOpenJsonModal: () => void;
  onDownloadZip: () => void;
  isExportingZip: boolean;
  onOpenPublishModal: () => void;
}

export function TopBar({
  onGoHome,
  templateId,
  onChangeTemplate,
  previewDevice,
  onChangeDevice,
  onOpenJsonModal,
  onDownloadZip,
  isExportingZip,
  onOpenPublishModal,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="h-16 px-4 lg:px-6 flex items-center justify-between gap-4">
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

        {/* Center workspace controls: Template Selector + Device Preview */}
        <div className="hidden md:flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1">
            <LayoutTemplate className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <label
              htmlFor="template-selector-desktop"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
            >
              Tipo de página
            </label>
            <select
              id="template-selector-desktop"
              value={templateId}
              onChange={(e) => onChangeTemplate(e.target.value as TemplateId)}
              className="bg-white border border-slate-200 rounded-md px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer max-w-[240px]"
            >
              {TEMPLATE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0"
            role="group"
            aria-label="Modo de vista previa"
          >
            <button
              type="button"
              onClick={() => onChangeDevice('mobile')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewDevice === 'mobile'
                  ? 'bg-white text-slate-900 shadow-sm'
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
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Escritorio
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenJsonModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Exportar JSON</span>
            <span className="xl:hidden">JSON</span>
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExportingZip}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExportingZip ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline">Descargar HTML (.zip)</span>
            <span className="xl:hidden">.zip</span>
          </button>

          <button
            type="button"
            onClick={onOpenPublishModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Publicar / Ver enlace</span>
            <span className="sm:hidden">Publicar</span>
          </button>
        </div>
      </div>

      {/* Mobile Template Selector Row */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 bg-slate-50/70 flex items-center justify-between gap-2">
        <label
          htmlFor="template-selector-mobile"
          className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
        >
          Tipo de página
        </label>
        <select
          id="template-selector-mobile"
          value={templateId}
          onChange={(e) => onChangeTemplate(e.target.value as TemplateId)}
          className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none"
        >
          {TEMPLATE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
