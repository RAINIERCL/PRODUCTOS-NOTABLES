import React from 'react';
import { TileData, TileType, GRID_SIZE, X_LENGTH_UNITS } from '../types';

interface FactorGuidesProps {
  tiles: TileData[];
  visible: boolean;
}

export const FactorGuides: React.FC<FactorGuidesProps> = ({ tiles, visible }) => {
  if (!visible || tiles.length === 0) return null;

  // 1. Calculate Bounding Box of the entire group to find edges
  let minX = Infinity;
  let minY = Infinity;

  tiles.forEach(t => {
    if (t.isExploding) return;
    if (t.x < minX) minX = t.x;
    if (t.y < minY) minY = t.y;
  });

  // Tolerance for "snapping" logic (visual alignment)
  const TOLERANCE = 5; 

  // 2. Identify tiles that form the Top Edge (Base)
  // We look for tiles whose y position is approximately equal to minY
  const topEdgeTiles = tiles
    .filter(t => Math.abs(t.y - minY) < TOLERANCE && !t.isExploding)
    .sort((a, b) => a.x - b.x);

  // 3. Identify tiles that form the Left Edge (Height)
  // We look for tiles whose x position is approximately equal to minX
  const leftEdgeTiles = tiles
    .filter(t => Math.abs(t.x - minX) < TOLERANCE && !t.isExploding)
    .sort((a, b) => a.y - b.y);

  // Helper to determine the "Factor" dimension based on the tile and its orientation
  const getFactorTypeAndSize = (tile: TileData, isHorizontalScan: boolean) => {
    // Logic:
    // If scanning Horizontally (Top Edge):
    // - X_SQUARED -> Width is X
    // - X (vertical) -> Width is X (wait, vertical X width is 1 unit, horizontal X width is X)
    // - UNIT -> Width is 1
    
    // Let's rely on the actual visual width/height constants
    let widthInUnits = 1; // 1 unit
    let typeLabel = "1";
    
    // Determine the dimension ALONG the scanned axis
    if (isHorizontalScan) {
        // We care about width
        if (tile.type === TileType.X_SQUARED) {
            widthInUnits = X_LENGTH_UNITS;
            typeLabel = "x";
        } else if (tile.type === TileType.X) {
            widthInUnits = tile.rotation ? 1 : X_LENGTH_UNITS;
            typeLabel = tile.rotation ? "1" : "x";
        } else {
            widthInUnits = 1;
            typeLabel = "1";
        }
    } else {
        // Vertical Scan: We care about height
        if (tile.type === TileType.X_SQUARED) {
            widthInUnits = X_LENGTH_UNITS;
            typeLabel = "x";
        } else if (tile.type === TileType.X) {
            widthInUnits = tile.rotation ? X_LENGTH_UNITS : 1;
            typeLabel = tile.rotation ? "x" : "1";
        } else {
            widthInUnits = 1;
            typeLabel = "1";
        }
    }

    return { size: widthInUnits * GRID_SIZE, label: typeLabel, value: tile.value };
  };

  const renderGuideBlock = (label: string, size: number, value: number, isVerticalBar: boolean) => {
    const isPositive = value > 0;
    // Style matches the specific algebra tiles colors
    let bgColor = "";
    let borderColor = "";
    let textColor = "";

    if (!isPositive) {
         bgColor = "bg-red-500";
         borderColor = "border-red-600";
         textColor = "text-white";
    } else {
        if (label === 'x') {
            // Note: In standard tiles, X factor is often represented by the side of the X tile.
            // If we are strictly following the "Factors" logic:
            // The factor itself represents 'x' or '1'.
            // Usually 'x' bars are green (if positive) or blue (if x^2 base), but traditionally factors are:
            // x-length = Green/Blue, 1-length = Yellow.
            // Let's use specific colors for clarity.
            bgColor = isVerticalBar ? "bg-emerald-500" : "bg-blue-500"; // Blue for horizontal x, Green for vertical x usually
            // Actually, let's keep it simple: 
            // If it comes from x^2, it's x. If it comes from x, it's x.
            // Let's use a distinct "Guide" color or match the tile.
            // Matching standard algebra tiles:
            // Factors of x^2 are x (blue) and x (blue).
            // Factors of x (green) are x (blue) and 1 (yellow).
            // To be safe and consistent with the Palette:
            bgColor = "bg-slate-600"; // Neutral for factors? 
            // No, user wants the image style.
            // Image style: Blue square has Blue factor on left, Red factor on top?
            // Actually, let's look at the tile itself.
            // If the label is 'x', use Blue (like x^2 side) or Green.
            // Let's use a generic "Factor" style that implies dimension.
            // 'x' = Blue/Green, '1' = Yellow.
            bgColor = "bg-slate-700"; 
        } else {
            bgColor = "bg-amber-400";
        }
    }

    // OVERRIDE: Let's try to match the tile color that generated this factor for visual continuity
    // If input value is negative, it's Red.
    // If positive: x -> Blue (standard for length x), 1 -> Yellow.
    
    if (value < 0) {
        bgColor = "bg-red-500";
        borderColor = "border-red-600";
        textColor = "text-white";
    } else {
        if (label === 'x') {
            bgColor = "bg-blue-500"; 
            borderColor = "border-blue-600";
            textColor = "text-white";
        } else {
            bgColor = "bg-amber-300";
            borderColor = "border-amber-400";
            textColor = "text-amber-900";
        }
    }

    return (
      <div 
        className={`flex items-center justify-center border shadow-sm text-sm font-bold ${bgColor} ${borderColor} ${textColor}`}
        style={{
          width: isVerticalBar ? GRID_SIZE - 4 : size - 2,
          height: isVerticalBar ? size - 2 : GRID_SIZE - 4,
          borderRadius: 4
        }}
      >
        <span className={label === 'x' ? "font-serif italic" : "font-sans"}>
            {value < 0 ? `-${label}` : label}
        </span>
      </div>
    );
  };

  return (
    <div className="absolute top-0 left-0 pointer-events-none z-0">
      {/* Horizontal Factors (Top Edge) */}
      <div 
        className="absolute flex items-end gap-[2px]" 
        style={{ 
            left: minX, 
            top: minY - GRID_SIZE - 8, // Shift up by one grid unit + padding
            height: GRID_SIZE
        }}
      >
        {topEdgeTiles.map((t) => {
           const { size, label, value } = getFactorTypeAndSize(t, true);
           // We only render if it contributes to width.
           // Note: This naive iteration assumes no gaps.
           return (
             <div key={`guide-top-${t.id}`} style={{ width: size, display: 'flex', justifyContent: 'center' }}>
                {renderGuideBlock(label, size, value, false)}
             </div>
           );
        })}
      </div>

      {/* Vertical Factors (Left Edge) */}
      <div 
        className="absolute flex flex-col items-end gap-[2px]" 
        style={{ 
            left: minX - GRID_SIZE - 8, 
            top: minY,
            width: GRID_SIZE
        }}
      >
        {leftEdgeTiles.map((t) => {
           const { size, label, value } = getFactorTypeAndSize(t, false);
           return (
             <div key={`guide-left-${t.id}`} style={{ height: size, display: 'flex', alignItems: 'center' }}>
                {renderGuideBlock(label, size, value, true)}
             </div>
           );
        })}
      </div>
      
      {/* Corner Piece (Optional, the "multiplication sign" area) */}
      <div 
        className="absolute flex items-center justify-center text-slate-300"
        style={{
             left: minX - GRID_SIZE - 8,
             top: minY - GRID_SIZE - 8,
             width: GRID_SIZE,
             height: GRID_SIZE
        }}
      >
        ✖
      </div>
      
      {/* Guide Lines */}
      <div className="absolute border-t border-l border-slate-300/50 rounded-tl-xl"
           style={{
               left: minX - 4,
               top: minY - 4,
               width: Math.max(100, topEdgeTiles.length * GRID_SIZE), // Arbitrary length extension
               height: Math.max(100, leftEdgeTiles.length * GRID_SIZE),
               pointerEvents: 'none'
           }}
      />

    </div>
  );
};