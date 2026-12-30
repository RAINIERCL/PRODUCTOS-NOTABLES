import React, { useMemo, useState } from 'react';
import { FileDown, PlusCircle, Trash2, X, CheckCircle2, User, Printer } from 'lucide-react';
import { SavedEvidence } from '../types';

interface EvidenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  studentGroup: string;
  onChangeName: (name: string) => void;
  onChangeGroup: (group: string) => void;
  items: SavedEvidence[];
  canSaveCurrent: boolean;
  onSaveCurrent: () => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onDownloadPdf: () => void;
  onOpenPreview: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({
  isOpen,
  onClose,
  studentName,
  studentGroup,
  onChangeName,
  onChangeGroup,
  items,
  canSaveCurrent,
  onSaveCurrent,
  onRemoveItem,
  onClearAll,
  onDownloadPdf,
  onOpenPreview,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const isInIframe = useMemo(() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  if (!isOpen) return null;

  const counts = {
    tcp: items.filter(i => i.category === 'tcp').length,
    diffSquares: items.filter(i => i.category === 'diffSquares').length,
    commonFactor: items.filter(i => i.category === 'commonFactor').length,
    general: items.filter(i => i.category === 'general').length,
  };

  const canDownload = items.length > 0 && studentName.trim().length > 0;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg max-h-[88vh] bg-white rounded-[32px] shadow-2xl border border-slate-100 flex flex-col overflow-hidden">
        {/* Encabezado */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Reporte listo para PDF</p>
            <h2 className="text-lg font-black leading-tight">Evidencias guardadas ({items.length})</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors"
            aria-label="Cerrar evidencias"
          >
            <X size={20} />
          </button>
        </div>

        {/* Datos del alumno */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
          <div className="sm:col-span-2 relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Nombre completo del alumno..."
              value={studentName}
              onChange={(e) => onChangeName(e.target.value.toUpperCase())}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-bold outline-none focus:ring-2 ring-indigo-500/30"
            />
          </div>
          <input
            type="text"
            placeholder="Grupo (ej. 2° A)"
            value={studentGroup}
            onChange={(e) => onChangeGroup(e.target.value.toUpperCase())}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-2 ring-indigo-500/30"
          />
        </div>

        {/* Resumen por tema */}
        <div className="px-6 py-3 border-b border-slate-100 grid grid-cols-4 gap-2 shrink-0">
          {[
            { label: 'TCP', value: counts.tcp },
            { label: 'Dif. cuad.', value: counts.diffSquares },
            { label: 'Factor común', value: counts.commonFactor },
            { label: 'Término común', value: counts.general },
          ].map(stat => (
            <div key={stat.label} className="bg-slate-50 border border-slate-100 rounded-xl py-2 px-1 text-center">
              <div className="text-[8px] font-black uppercase text-slate-400 truncate">{stat.label}</div>
              <div className="text-sm font-black text-slate-800">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Botón para guardar manualmente */}
        <div className="px-6 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500 font-medium">
            Cada acierto en <strong>Verificar</strong> se guarda solo.
          </span>
          <button
            onClick={onSaveCurrent}
            disabled={!canSaveCurrent}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold transition-colors disabled:opacity-40 shrink-0"
          >
            <PlusCircle size={14} />
            Guardar actual
          </button>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto px-6 py-3 space-y-2 min-h-[140px]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-8 text-center text-slate-400 gap-2">
              <CheckCircle2 size={32} className="opacity-30" />
              <p className="text-sm font-bold text-slate-500">Aún no hay ejercicios guardados</p>
              <p className="text-xs max-w-[260px]">Resuelve un ejercicio y pulsa Verificar, o guarda tu tablero actual.</p>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition-colors"
              >
                <div className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[9px] font-black uppercase text-indigo-500 truncate">{item.label}</div>
                  <div className="font-serif italic font-black text-slate-800 text-base leading-tight truncate">
                    {item.expression}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium truncate">
                    {item.factors} · Área: {item.area} · {item.timestamp}
                  </div>
                </div>
                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                  title="Eliminar"
                  aria-label="Eliminar evidencia"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pie de modal */}
        <div className="px-6 py-4 border-t border-slate-100 bg-white flex flex-col gap-2.5 shrink-0">
          {items.length > 0 && !studentName.trim() && (
            <p className="text-[11px] font-bold text-amber-600 text-center">
              Escribe tu nombre arriba para generar el PDF.
            </p>
          )}
          {isInIframe && items.length > 0 && (
            <p className="text-[10px] font-medium text-slate-500 text-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              En la vista previa del editor las descargas pueden bloquearse. Usa <strong>Imprimir</strong> → <em>Guardar como PDF</em> (en Netlify descarga directo).
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { onClearAll(); setConfirmClear(false); }}
                  className="px-3 py-2.5 rounded-xl bg-red-600 text-white text-xs font-black hover:bg-red-700 transition-colors"
                >
                  Sí, borrar todo
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                disabled={items.length === 0}
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 text-xs font-bold transition-colors disabled:opacity-40"
              >
                Nuevo alumno
              </button>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={onOpenPreview}
                disabled={items.length === 0}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black transition-all active:scale-95 disabled:opacity-40"
              >
                <Printer size={15} />
                Imprimir
              </button>
              <button
                onClick={onDownloadPdf}
                disabled={!canDownload}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/25 transition-all active:scale-95 disabled:opacity-40 disabled:shadow-none"
              >
                <FileDown size={16} />
                Descargar PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
