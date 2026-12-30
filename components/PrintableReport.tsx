import React from 'react';
import { Printer, X, FileDown } from 'lucide-react';
import { GRID_SIZE, SavedEvidence, SavedTile, TileType, X_LENGTH_UNITS } from '../types';

interface PrintableReportProps {
  isOpen: boolean;
  onClose: () => void;
  studentName: string;
  studentGroup: string;
  items: SavedEvidence[];
  onDownloadPdf: () => void;
}

const getDim = (t: SavedTile) => {
  if (t.type === TileType.X) {
    return {
      w: t.rotation ? GRID_SIZE : GRID_SIZE * X_LENGTH_UNITS,
      h: t.rotation ? GRID_SIZE * X_LENGTH_UNITS : GRID_SIZE,
    };
  }
  if (t.type === TileType.X_SQUARED) {
    return { w: GRID_SIZE * X_LENGTH_UNITS, h: GRID_SIZE * X_LENGTH_UNITS };
  }
  return { w: GRID_SIZE, h: GRID_SIZE };
};

const getColors = (t: SavedTile) => {
  if (t.value < 0) return { fill: '#ef4444', stroke: '#dc2626', text: '#ffffff' };
  if (t.type === TileType.X_SQUARED) return { fill: '#3b82f6', stroke: '#2563eb', text: '#ffffff' };
  if (t.type === TileType.X) return { fill: '#10b981', stroke: '#059669', text: '#ffffff' };
  return { fill: '#fcd34d', stroke: '#f59e0b', text: '#78350f' };
};

const getLabel = (t: SavedTile) => {
  const neg = t.value < 0 ? '-' : '';
  if (t.type === TileType.X_SQUARED) return `${neg}x²`;
  if (t.type === TileType.X) return `${neg}x`;
  return `${neg}1`;
};

const TileDiagramSvg: React.FC<{ tiles: SavedTile[]; showFactors: boolean }> = ({ tiles, showFactors }) => {
  if (tiles.length === 0) {
    return <div className="h-36 flex items-center justify-center text-xs text-slate-400">Sin fichas</div>;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  tiles.forEach(t => {
    const d = getDim(t);
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + d.w);
    maxY = Math.max(maxY, t.y + d.h);
  });

  const TOLERANCE = 5;
  const topGuides = showFactors
    ? tiles
        .filter(t => Math.abs(t.y - minY) < TOLERANCE)
        .sort((a, b) => a.x - b.x)
        .map(t => {
          const d = getDim(t);
          const isX = t.type === TileType.X_SQUARED || (t.type === TileType.X && !t.rotation);
          return { x: t.x, w: d.w, label: `${t.value < 0 ? '-' : ''}${isX ? 'x' : '1'}`, value: t.value, isX };
        })
    : [];

  const leftGuides = showFactors
    ? tiles
        .filter(t => Math.abs(t.x - minX) < TOLERANCE)
        .sort((a, b) => a.y - b.y)
        .map(t => {
          const d = getDim(t);
          const isX = t.type === TileType.X_SQUARED || (t.type === TileType.X && t.rotation);
          return { y: t.y, h: d.h, label: `${t.value < 0 ? '-' : ''}${isX ? 'x' : '1'}`, value: t.value, isX };
        })
    : [];

  const pad = 20;
  const vbMinX = minX - (showFactors ? GRID_SIZE + 12 : 0) - pad;
  const vbMinY = minY - (showFactors ? GRID_SIZE + 12 : 0) - pad;
  const vbW = maxX - vbMinX + pad;
  const vbH = maxY - vbMinY + pad;

  const guideFill = (value: number, isX: boolean) => {
    if (value < 0) return { fill: '#ef4444', stroke: '#dc2626', text: '#ffffff' };
    if (isX) return { fill: '#3b82f6', stroke: '#2563eb', text: '#ffffff' };
    return { fill: '#fcd34d', stroke: '#f59e0b', text: '#78350f' };
  };

  return (
    <svg viewBox={`${vbMinX} ${vbMinY} ${vbW} ${vbH}`} className="w-full h-40 bg-slate-50 rounded-xl border border-slate-200">
      {topGuides.map((g, i) => {
        const c = guideFill(g.value, g.isX);
        return (
          <g key={`tg-${i}`}>
            <rect
              x={g.x + 1}
              y={minY - GRID_SIZE - 4}
              width={g.w - 2}
              height={GRID_SIZE - 6}
              rx={4}
              fill={c.fill}
              stroke={c.stroke}
              strokeWidth={1.5}
            />
            <text
              x={g.x + g.w / 2}
              y={minY - GRID_SIZE / 2 - 7}
              textAnchor="middle"
              dominantBaseline="central"
              fill={c.text}
              fontSize={16}
              fontWeight="bold"
              fontFamily="Georgia, serif"
              fontStyle="italic"
            >
              {g.label}
            </text>
          </g>
        );
      })}

      {leftGuides.map((g, i) => {
        const c = guideFill(g.value, g.isX);
        return (
          <g key={`lg-${i}`}>
            <rect
              x={minX - GRID_SIZE - 4}
              y={g.y + 1}
              width={GRID_SIZE - 6}
              height={g.h - 2}
              rx={4}
              fill={c.fill}
              stroke={c.stroke}
              strokeWidth={1.5}
            />
            <text
              x={minX - GRID_SIZE / 2 - 7}
              y={g.y + g.h / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fill={c.text}
              fontSize={16}
              fontWeight="bold"
              fontFamily="Georgia, serif"
              fontStyle="italic"
            >
              {g.label}
            </text>
          </g>
        );
      })}

      {tiles.map((t, i) => {
        const d = getDim(t);
        const c = getColors(t);
        return (
          <g key={`tile-${i}`}>
            <rect
              x={t.x + 0.5}
              y={t.y + 0.5}
              width={d.w - 1}
              height={d.h - 1}
              rx={4}
              fill={c.fill}
              stroke={c.stroke}
              strokeWidth={1.5}
            />
            <text
              x={t.x + d.w / 2}
              y={t.y + d.h / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fill={c.text}
              fontSize={Math.min(22, Math.min(d.w, d.h) * 0.48)}
              fontWeight="bold"
              fontFamily="Georgia, serif"
              fontStyle="italic"
            >
              {getLabel(t)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const PrintableReport: React.FC<PrintableReportProps> = ({
  isOpen,
  onClose,
  studentName,
  studentGroup,
  items,
  onDownloadPdf,
}) => {
  if (!isOpen) return null;

  const dateStr = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const counts = {
    tcp: items.filter(i => i.category === 'tcp').length,
    diffSquares: items.filter(i => i.category === 'diffSquares').length,
    commonFactor: items.filter(i => i.category === 'commonFactor').length,
    general: items.filter(i => i.category === 'general').length,
  };

  return (
    <div className="fixed inset-0 z-[240] bg-slate-100 overflow-y-auto print:static print:bg-white print:overflow-visible">
      {/* Barra de acciones (oculta al imprimir) */}
      <div className="sticky top-0 z-10 bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2 shadow-lg print:hidden">
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-indigo-300">Vista previa del reporte</div>
          <div className="text-sm font-bold truncate">{studentName || 'ESTUDIANTE'} · {items.length} {items.length === 1 ? 'ejercicio' : 'ejercicios'}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onDownloadPdf}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
          >
            <FileDown size={15} />
            <span className="hidden sm:inline">Descargar PDF</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black transition-colors"
          >
            <Printer size={15} />
            <span>Imprimir / Guardar PDF</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 text-white transition-colors"
            aria-label="Cerrar vista previa"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Hoja imprimible */}
      <div className="max-w-4xl mx-auto p-4 sm:p-8 print:p-0 print:max-w-none">
        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 space-y-5 print:shadow-none print:rounded-none print:p-4">
          <div className="bg-slate-900 text-white rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-indigo-300">AlgeBricks AI · Reporte de Evidencias</div>
              <h1 className="text-2xl font-black mt-1">{studentName.trim() || 'ESTUDIANTE'}</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {studentGroup.trim() ? `Grupo: ${studentGroup.trim()} · ` : ''}{dateStr}
              </p>
            </div>
            <div className="bg-indigo-600 rounded-2xl px-5 py-3 text-center shrink-0">
              <div className="text-2xl font-black leading-none">{items.length}</div>
              <div className="text-[9px] font-black uppercase tracking-wider mt-1">{items.length === 1 ? 'Ejercicio' : 'Ejercicios'}</div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'TCP', value: counts.tcp },
              { label: 'Dif. cuadrados', value: counts.diffSquares },
              { label: 'Factor común', value: counts.commonFactor },
              { label: 'Término común', value: counts.general },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 border border-slate-200 rounded-xl py-2 px-1">
                <div className="text-[9px] font-black uppercase text-slate-500">{s.label}</div>
                <div className="text-lg font-black text-slate-900">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:grid-cols-2">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="border border-slate-200 rounded-2xl overflow-hidden flex flex-col break-inside-avoid"
              >
                <div className={`h-1.5 ${item.type === 'factorization' ? 'bg-emerald-500' : 'bg-indigo-600'}`} />
                <div className="p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-black uppercase text-indigo-600 truncate">
                      #{idx + 1} · {item.label}
                    </span>
                    <span className="text-[9px] text-slate-400 shrink-0">{item.timestamp}</span>
                  </div>
                  <div className="font-serif italic font-black text-slate-900 text-lg leading-tight">
                    {item.expression}
                  </div>
                  <TileDiagramSvg tiles={item.tiles} showFactors={item.showFactors} />
                  <div className="bg-slate-100 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="text-[8px] font-black uppercase text-indigo-600">Factores</div>
                      <div className="font-serif italic font-bold text-slate-900">{item.factors}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[8px] font-black uppercase text-emerald-600">Área total</div>
                      <div className="font-serif italic font-bold text-slate-900">{item.area}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
