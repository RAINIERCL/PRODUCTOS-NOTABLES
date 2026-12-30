import React, { useRef } from 'react';
import { TileType, GRID_SIZE, X_LENGTH_UNITS } from '../types';
import { Cloud, Zap } from 'lucide-react';

interface TilePieceProps {
  id: string; 
  type: TileType;
  value: number; 
  rotation: boolean;
  isSelected?: boolean; 
  isDragging?: boolean;
  isGhost?: boolean;
  isExploding?: boolean; 
  className?: string;
  style?: React.CSSProperties;
  onMouseDown?: (e: React.MouseEvent) => void;
  onTouchStart?: (e: React.TouchEvent) => void;
  onRotate?: () => void;
}

export const TilePiece: React.FC<TilePieceProps> = ({ 
  id,
  type, 
  value, 
  rotation, 
  isSelected,
  isDragging, 
  isGhost,
  isExploding,
  className, 
  style, 
  onMouseDown,
  onTouchStart,
  onRotate
}) => {
  // Dimensions
  let width = GRID_SIZE;
  let height = GRID_SIZE;

  if (type === TileType.X) {
    width = rotation ? GRID_SIZE : GRID_SIZE * X_LENGTH_UNITS;
    height = rotation ? GRID_SIZE * X_LENGTH_UNITS : GRID_SIZE;
  } else if (type === TileType.X_SQUARED) {
    width = GRID_SIZE * X_LENGTH_UNITS;
    height = GRID_SIZE * X_LENGTH_UNITS;
  }

  // Handle Explosion State (BOOM)
  if (isExploding) {
    return (
      <div 
        className="absolute flex items-center justify-center z-50"
        style={{
          width: width,
          height: height,
          left: style?.left,
          top: style?.top,
          ...style,
          border: 'none',
          background: 'transparent'
        }}
      >
        <div className="relative flex items-center justify-center animate-ping">
            <div className="absolute inset-0 bg-orange-500 rounded-full blur-xl opacity-75 scale-150"></div>
            <Zap size={Math.min(width, height)} className="text-yellow-300 relative z-10 drop-shadow-lg" fill="currentColor" />
        </div>
        <span className="absolute text-xl font-black text-red-600 animate-bounce" style={{textShadow: '0px 0px 4px white'}}>¡BOOM!</span>
      </div>
    );
  }

  // Colors & Styles for "Plastic" look
  // Using inset shadows to create a slight bevel/plastic feel
  let baseClasses = "shadow-[inset_0_1px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.1)] border";
  let colorClasses = "";
  let textClasses = "";
  
  const isPositive = value > 0;

  if (!isPositive) {
    // Red tiles for negatives
    colorClasses = "bg-red-500 border-red-600 shadow-red-700/20";
    textClasses = "text-white drop-shadow-md";
  } else {
    switch (type) {
      case TileType.X_SQUARED:
        // Blue for x^2
        colorClasses = "bg-blue-500 border-blue-600 shadow-blue-700/20";
        textClasses = "text-white drop-shadow-md";
        break;
      case TileType.X:
        // Green for x
        colorClasses = "bg-emerald-500 border-emerald-600 shadow-emerald-700/20";
        textClasses = "text-white drop-shadow-md";
        break;
      case TileType.UNIT:
        // Yellow for unit
        colorClasses = "bg-amber-300 border-amber-400 shadow-amber-500/20";
        textClasses = "text-amber-900";
        break;
    }
  }

  // Math formatting
  const renderLabel = () => {
    // Use serif italic for algebra variables to look like math books
    const mathFont = "font-serif italic font-bold";
    const numFont = "font-sans font-bold";

    if (type === TileType.X_SQUARED) {
       return <span className={mathFont}>{isPositive ? 'x²' : '-x²'}</span>;
    } else if (type === TileType.X) {
       return <span className={mathFont}>{isPositive ? 'x' : '-x'}</span>;
    } else {
       return <span className={numFont}>{isPositive ? '1' : '-1'}</span>;
    }
  };

  const handleInteractionStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (isGhost) return;
    if (onMouseDown && e.type === 'mousedown') onMouseDown(e as React.MouseEvent);
    if (onTouchStart && e.type === 'touchstart') onTouchStart(e as React.TouchEvent);
  };

  // Ghost Rendering (Magnetic Preview)
  if (isGhost) {
    return (
      <div
        className={`
          absolute flex items-center justify-center 
          border-2 border-dashed
          opacity-50 blur-[0.5px] rounded-sm
          ${!isPositive ? 'border-red-400 bg-red-100' : type === TileType.X_SQUARED ? 'border-blue-400 bg-blue-100' : type === TileType.X ? 'border-emerald-400 bg-emerald-100' : 'border-amber-400 bg-amber-100'}
        `}
        style={{
          width: width, 
          height: height,
          ...style
        }}
      >
      </div>
    );
  }

  return (
    <div
      onMouseDown={handleInteractionStart}
      onTouchStart={handleInteractionStart}
      className={`
        absolute flex items-center justify-center 
        cursor-grab active:cursor-grabbing select-none touch-none box-border
        rounded-[4px] shadow-sm
        ${baseClasses} ${colorClasses} ${textClasses} ${className || ''}
        ${isDragging ? 'opacity-0 z-0' : 'z-10'}
        ${isSelected ? 'ring-4 ring-indigo-400/70 z-40 scale-[1.02] transition-all' : ''} 
        transition-transform duration-75
      `}
      style={{
        width: width, 
        height: height,
        ...style
      }}
    >
      <span className="text-xl pointer-events-none select-none">{renderLabel()}</span>
    </div>
  );
};