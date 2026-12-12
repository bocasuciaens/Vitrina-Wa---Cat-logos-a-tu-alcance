import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { normalizeCatalogData } from '../data/defaultCatalog';
import { CatalogData } from '../types/catalog';
import { createPublishedLink } from '../utils/shareLink';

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
  onClose: () => void;
  onOpenStandaloneView: () => void;
  onDownloadZip: () => void;
}

export function PublishModal({
  catalog,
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
        aria-label="Publicar y compartir catálogo"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">
            Publicar y compartir catálogo
          </h3>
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
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Enlace directo de tu catálogo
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
      </div>
    </div>
  );
}
