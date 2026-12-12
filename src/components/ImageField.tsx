import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import React, { useId, useState } from 'react';
import { fileToBase64DataUrl } from '../utils/image';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  aspect?: 'square' | 'wide';
  fallbackUrl?: string;
}

export function ImageField({
  label,
  value,
  onChange,
  placeholder = 'https://... o sube una imagen',
  helperText,
  aspect = 'square',
  fallbackUrl,
}: ImageFieldProps) {
  const inputId = useId();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsProcessing(true);
    try {
      const dataUrl = await fileToBase64DataUrl(
        file,
        aspect === 'wide' ? 1400 : 900
      );
      onChange(dataUrl);
    } catch {
      setErrorMsg('No se pudo procesar la imagen seleccionada.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const previewSrc = value || fallbackUrl || '';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-slate-700"
        >
          {label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Quitar
          </button>
        )}
      </div>

      <div className="flex items-start gap-3">
        <div
          className={`shrink-0 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center ${
            aspect === 'wide' ? 'w-24 h-16' : 'w-16 h-16'
          }`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-slate-400" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              {isProcessing ? 'Cargando...' : 'Subir archivo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <input
            id={inputId}
            type="url"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              value.startsWith('data:')
                ? 'Imagen cargada en Base64 (puedes pegar otra URL aquí)'
                : placeholder
            }
            className="w-full px-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
          />
        </div>
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500 leading-relaxed">{helperText}</p>
      )}
      {errorMsg && <p className="text-[11px] text-rose-600">{errorMsg}</p>}
    </div>
  );
}
