
import React from 'react';
import { TileType } from '../types';

interface PaletteProps {
  onSpawn: (type: TileType, value: number, clientX: number, clientY: number) => void;
}

export const Palette: React.FC<PaletteProps> = ({ onSpawn }) => {
  
  const handleStart = (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    e.preventDefault(); e.stopPropagation();
    const type = e.currentTarget.getAttribute('data-type') as TileType;
    const value = parseInt(e.currentTarget.getAttribute('data-value') || '1');
    onSpawn(type, value, e.clientX, e.clientY);
  };

  const TileButton = ({ type, value, label, w, h, colorClass }: any) => (
    <div 
      className="relative flex-shrink-0 touch-none flex flex-col items-center justify-center group cursor-pointer"
      onPointerDown={handleStart}
      data-type={type}
      data-value={value}
    >
        <div className={`${w} ${h} ${colorClass} shadow-md border-2 rounded-xl flex items-center justify-center text-white font-serif italic font-black select-none active:scale-90 transition-all hover:brightness-110 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4)] text-sm pointer-events-none`}>
          {label}
        </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 items-center h-full">
      {/* Positivas */}
      <div className="flex flex-col gap-3 items-center">
        <TileButton type={TileType.X_SQUARED} value={1} label="x²" w="w-12" h="h-12" colorClass="bg-blue-500 border-blue-600" />
        <TileButton type={TileType.X} value={1} label="x" w="w-5" h="h-12" colorClass="bg-emerald-500 border-emerald-600" />
        <TileButton type={TileType.UNIT} value={1} label="1" w="w-5" h="h-5" colorClass="bg-amber-300 border-amber-400 !text-amber-900 !font-sans" />
      </div>

      <div className="w-8 h-[1px] bg-slate-200"></div>

      {/* Negativas */}
      <div className="flex flex-col gap-3 items-center">
        <TileButton type={TileType.X_SQUARED} value={-1} label="-x²" w="w-12" h="h-12" colorClass="bg-red-500 border-red-600" />
        <TileButton type={TileType.X} value={-1} label="-x" w="w-5" h="h-12" colorClass="bg-red-500 border-red-600" />
        <TileButton type={TileType.UNIT} value={-1} label="-1" w="w-5" h="h-5" colorClass="bg-red-500 border-red-600 !font-sans" />
      </div>
    </div>
  );
};
