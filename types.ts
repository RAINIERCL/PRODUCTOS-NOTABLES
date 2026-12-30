export enum TileType {
  UNIT = 'UNIT',   // 1
  X = 'X',         // x
  X_SQUARED = 'X2' // x^2
}

export interface TileData {
  id: string;
  type: TileType;
  value: number; // 1 or -1 (positive or negative)
  x: number;     // Grid position X (pixels)
  y: number;     // Grid position Y (pixels)
  rotation: boolean; // true = vertical for rectangles
  isExploding?: boolean; // New property for zero pair animation
}

export interface PolynomialTerms {
  x2: number;
  x: number;
  unit: number;
}

export interface Challenge {
  expression: string; // e.g., "(x + 1)(x + 2)" or "x² + 3x + 2"
  target: string;     // e.g., "x² + 3x + 2"
  description: string;
  type: 'product' | 'factorization';
  category?: 'tcp' | 'diffSquares' | 'commonFactor' | 'general';
  expected?: PolynomialTerms;
}

export interface SavedTile {
  type: TileType;
  value: number;
  x: number;
  y: number;
  rotation: boolean;
}

export interface SavedEvidence {
  id: string;
  expression: string;
  target: string;
  label: string;
  type: 'product' | 'factorization';
  category?: 'tcp' | 'diffSquares' | 'commonFactor' | 'general';
  factors: string;
  area: string;
  tiles: SavedTile[];
  showFactors: boolean;
  timestamp: string;
  isManual?: boolean;
}

export const GRID_SIZE = 40; // Pixels per unit
// For visual simplicity in this app, we approximate x to be 3 units.
// In strict math, x is variable, but for grid snapping we need a fixed size.
export const X_LENGTH_UNITS = 3;