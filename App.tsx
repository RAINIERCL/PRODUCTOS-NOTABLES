
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { TileData, TileType, GRID_SIZE, X_LENGTH_UNITS, Challenge, SavedEvidence } from './types';
import { TilePiece } from './components/TilePiece';
import { Palette } from './components/Palette';
import { FactorGuides } from './components/FactorGuides';
import { EvidenceModal } from './components/EvidenceModal';
import { PrintableReport } from './components/PrintableReport';
import { downloadPortfolioPdf, downloadTileSnapshotPng } from './utils/exportUtils';
import {
  generateAlgebraChallenge,
  checkSolutionConcept,
  getFilteredChallenges,
  getChallengeLabel,
  ChallengeModeFilter,
  ChallengeCategoryFilter,
} from './services/geminiService';
import { 
  RefreshCw, Trash2, CheckCircle, Loader2, Sparkles, Copy, RotateCw, 
  ArrowLeftRight, ZoomIn, ZoomOut, Hand, BoxSelect, Camera, School, 
  Menu, X, PlayCircle, Youtube, BookOpen, ThumbsUp, Check, Ruler, 
  Target, ChevronDown, ChevronUp, ChevronRight, ChevronLeft, User, Maximize, Minimize,
  SlidersHorizontal, FileText
} from 'lucide-react';

const getCoords = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) => {
  if ('touches' in e) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  if ('changedTouches' in e) return { x: (e as unknown as TouchEvent).changedTouches[0].clientX, y: (e as unknown as TouchEvent).changedTouches[0].clientY };
  return { x: (e as React.MouseEvent).clientX, y: (e as React.MouseEvent).clientY };
};

const getTileDim = (t: { type: TileType, rotation: boolean }) => {
  let w = GRID_SIZE, h = GRID_SIZE;
  if (t.type === TileType.X) {
    w = t.rotation ? GRID_SIZE : GRID_SIZE * X_LENGTH_UNITS;
    h = t.rotation ? GRID_SIZE * X_LENGTH_UNITS : GRID_SIZE;
  } else if (t.type === TileType.X_SQUARED) {
    w = GRID_SIZE * X_LENGTH_UNITS;
    h = GRID_SIZE * X_LENGTH_UNITS;
  }
  return { w, h };
};

const isOverlapping = (t1: any, t2: any) => {
  const d1 = getTileDim(t1);
  const d2 = getTileDim(t2);
  return !(t1.x + d1.w <= t2.x || t1.x >= t2.x + d2.w || t1.y + d1.h <= t2.y || t1.y >= t2.y + d2.h);
};

export default function App() {
  const [tiles, setTiles] = useState<TileData[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(true);
  const [isDashboardOpen, setIsDashboardOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [challengeMode, setChallengeMode] = useState<ChallengeModeFilter>('all');
  const [challengeCategory, setChallengeCategory] = useState<ChallengeCategoryFilter>('all');
  
  const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, w: number, h: number } | null>(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 0.8 });
  const viewportRef = useRef({ x: 0, y: 0, scale: 0.8 });
  
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [nextChallenge, setNextChallenge] = useState<Challenge | null>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showFactors, setShowFactors] = useState(false);
  const [studentName, setStudentName] = useState(() => {
    try { return localStorage.getItem('algebricks_student_name') || ""; } catch { return ""; }
  });
  const [studentGroup, setStudentGroup] = useState(() => {
    try { return localStorage.getItem('algebricks_student_group') || ""; } catch { return ""; }
  });
  const [evidences, setEvidences] = useState<SavedEvidence[]>(() => {
    try {
      const raw = localStorage.getItem('algebricks_evidences');
      return raw ? (JSON.parse(raw) as SavedEvidence[]) : [];
    } catch { return []; }
  });
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const mainContainerRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ 
    type: 'TILE' | 'PAN' | 'SELECT';
    startMouseX: number; startMouseY: number;
    startWorldX?: number; startWorldY?: number; 
    tileOffsets?: Map<string, {offsetX: number, offsetY: number}>;
    initialViewport?: { x: number, y: number };
    isDragging: boolean;
  } | null>(null);

  useEffect(() => { viewportRef.current = viewport; }, [viewport]);

  useEffect(() => {
    try { localStorage.setItem('algebricks_student_name', studentName); } catch { /* ignore */ }
  }, [studentName]);

  useEffect(() => {
    try { localStorage.setItem('algebricks_student_group', studentGroup); } catch { /* ignore */ }
  }, [studentGroup]);

  useEffect(() => {
    try { localStorage.setItem('algebricks_evidences', JSON.stringify(evidences)); } catch { /* ignore */ }
  }, [evidences]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage(prev => (prev === msg ? "" : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    if (workspaceRef.current) {
        const { width, height } = workspaceRef.current.getBoundingClientRect();
        const initialView = { x: width / 2 - 100, y: height / 2 - 150, scale: 0.8 };
        setViewport(initialView);
        viewportRef.current = initialView;
    }
    loadNewChallenge(true);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    handleFullscreenChange();
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // Some browsers or embedded frames restrict fullscreen mode
    }
  };

  const loadNewChallenge = async (
    isInitial = false,
    modeOverride: ChallengeModeFilter = challengeMode,
    categoryOverride: ChallengeCategoryFilter = challengeCategory,
    resetHistory = false
  ) => {
    setFeedback(""); setTiles([]); setSelectedIds([]); setIsCorrect(false); setShowFactors(false);
    const activePool = getFilteredChallenges(modeOverride, categoryOverride);
    const currentHistory = resetHistory || history.length >= activePool.length ? [] : history;

    if (!isInitial && !resetHistory && nextChallenge) {
      const matchesMode = modeOverride === 'all' || nextChallenge.type === modeOverride;
      const matchesCat = categoryOverride === 'all' || nextChallenge.category === categoryOverride;
      if (matchesMode && matchesCat) {
        const updatedHistory = [...currentHistory, nextChallenge.expression];
        setChallenge(nextChallenge);
        setHistory(updatedHistory);
        setNextChallenge(null);
        generateAlgebraChallenge(updatedHistory, modeOverride, categoryOverride).then(setNextChallenge);
        return;
      }
    }

    setIsLoading(true);
    try {
      const newC = await generateAlgebraChallenge(currentHistory, modeOverride, categoryOverride);
      const updatedHistory = [...currentHistory, newC.expression];
      setChallenge(newC);
      setHistory(updatedHistory);
      generateAlgebraChallenge(updatedHistory, modeOverride, categoryOverride).then(setNextChallenge);
    } finally { setIsLoading(false); }
  };

  const handleFilterChange = (nextMode: ChallengeModeFilter, nextCategory: ChallengeCategoryFilter) => {
    setChallengeMode(nextMode);
    setChallengeCategory(nextCategory);
    setNextChallenge(null);
    loadNewChallenge(false, nextMode, nextCategory, true);
  };

  const filteredChallengeCount = useMemo(
    () => getFilteredChallenges(challengeMode, challengeCategory).length,
    [challengeMode, challengeCategory]
  );

  const snapToGrid = (val: number) => Math.round(val / GRID_SIZE) * GRID_SIZE;

  const toWorld = (screenX: number, screenY: number) => {
      if (!workspaceRef.current) return { x: 0, y: 0 };
      const rect = workspaceRef.current.getBoundingClientRect();
      const currentView = viewportRef.current;
      return { x: (screenX - rect.left - currentView.x) / currentView.scale, y: (screenY - rect.top - currentView.y) / currentView.scale };
  };

  const handleZoom = (delta: number) => setViewport(prev => ({ ...prev, scale: Math.max(0.3, Math.min(2.5, prev.scale + delta)) }));

  const findFreeSpot = (tile: any, allTiles: TileData[]): { x: number, y: number } => {
    let currentX = tile.x;
    let currentY = tile.y;
    let attempts = 0;
    const maxAttempts = 50;
    while (attempts < maxAttempts) {
      const collision = allTiles.find(other => other.id !== tile.id && isOverlapping({ ...tile, x: currentX, y: currentY }, other));
      if (!collision) return { x: currentX, y: currentY };
      if (attempts % 2 === 0) currentX += GRID_SIZE;
      else currentY += GRID_SIZE;
      attempts++;
    }
    return { x: currentX, y: currentY };
  };

  const checkZeroPairs = useCallback((currentTiles: TileData[]) => {
    const toRemove = new Set<string>();
    for (let i = 0; i < currentTiles.length; i++) {
      for (let j = i + 1; j < currentTiles.length; j++) {
        const t1 = currentTiles[i];
        const t2 = currentTiles[j];
        if (toRemove.has(t1.id) || toRemove.has(t2.id)) continue;

        // Misma ficha, signo opuesto, misma rotación (opcional, pero ayuda a alinear) y colisión
        if (t1.type === t2.type && (t1.value + t2.value === 0) && isOverlapping(t1, t2)) {
          toRemove.add(t1.id);
          toRemove.add(t2.id);
        }
      }
    }

    if (toRemove.size > 0) {
      // Aplicamos efecto de explosión antes de borrar
      setTiles(prev => prev.map(t => toRemove.has(t.id) ? { ...t, isExploding: true } : t));
      setTimeout(() => {
        setTiles(prev => prev.filter(t => !toRemove.has(t.id)));
      }, 400);
    }
  }, []);

  const handleSpawn = (type: TileType, value: number, clientX: number, clientY: number) => {
    const id = crypto.randomUUID();
    let wx, wy;
    const r = workspaceRef.current?.getBoundingClientRect();
    if (r) {
        const p = toWorld(r.left + r.width / 2, r.top + r.height / 2);
        wx = snapToGrid(p.x - (GRID_SIZE / 2)); wy = snapToGrid(p.y - (GRID_SIZE / 2));
    } else {
        const p = toWorld(clientX, clientY);
        wx = snapToGrid(p.x - (GRID_SIZE / 2)); wy = snapToGrid(p.y - (GRID_SIZE / 2));
    }
    const newTile = { id, type, value, x: wx, y: wy, rotation: false };
    const spot = findFreeSpot(newTile, tiles);
    const finalTiles = [...tiles, { ...newTile, x: spot.x, y: spot.y }];
    setTiles(finalTiles);
    setSelectedIds([id]);
    checkZeroPairs(finalTiles);
  };

  const handleClone = () => {
    if (selectedIds.length === 0) return;
    
    const selectedTiles = tiles.filter(t => selectedIds.includes(t.id));
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    selectedTiles.forEach(t => {
      const dim = getTileDim(t);
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + dim.w);
      maxY = Math.max(maxY, t.y + dim.h);
    });

    const selWidth = maxX - minX;
    const selHeight = maxY - minY;
    const offsetX = selHeight > selWidth ? selWidth : 0;
    const offsetY = selWidth >= selHeight ? selHeight : 0;

    const newTs: TileData[] = [];
    const newIds: string[] = [];
    
    selectedTiles.forEach(t => {
      const newId = crypto.randomUUID();
      const candidate = { ...t, id: newId, x: t.x + offsetX, y: t.y + offsetY };
      newTs.push(candidate);
      newIds.push(newId);
    });
    
    const finalTiles = [...tiles, ...newTs];
    setTiles(finalTiles);
    setSelectedIds(newIds);
    checkZeroPairs(finalTiles);
  };

  const handleTileDragStart = (e: React.MouseEvent | React.TouchEvent, id: string) => {
    e.stopPropagation();
    const isShift = (e as React.MouseEvent).shiftKey || isMultiSelectMode;
    let newSel = isShift ? (selectedIds.includes(id) ? selectedIds : [...selectedIds, id]) : [id];
    setSelectedIds(newSel);
    const c = getCoords(e); const wp = toWorld(c.x, c.y);
    const offs = new Map();
    tiles.forEach(t => { if (newSel.includes(t.id)) offs.set(t.id, { offsetX: wp.x - t.x, offsetY: wp.y - t.y }); });
    dragRef.current = { type: 'TILE', startMouseX: c.x, startMouseY: c.y, tileOffsets: offs, isDragging: false };
  };

  const handleBackgroundStart = (e: React.MouseEvent | React.TouchEvent) => {
      const c = getCoords(e); const isShift = (e as React.MouseEvent).shiftKey || isMultiSelectMode;
      if (isShift) {
        const wp = toWorld(c.x, c.y);
        dragRef.current = { type: 'SELECT', startMouseX: c.x, startMouseY: c.y, startWorldX: wp.x, startWorldY: wp.y, isDragging: false };
        setSelectedIds([]);
      } else {
        dragRef.current = { type: 'PAN', startMouseX: c.x, startMouseY: c.y, initialViewport: { ...viewportRef.current }, isDragging: false };
        setSelectedIds([]);
      }
  };

  const handleGlobalMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!dragRef.current) return; if (e.cancelable) e.preventDefault(); dragRef.current.isDragging = true;
    const c = getCoords(e as any);
    if (dragRef.current.type === 'PAN') {
        const dX = c.x - dragRef.current.startMouseX; const dY = c.y - dragRef.current.startMouseY;
        setViewport({ ...dragRef.current.initialViewport!, x: dragRef.current.initialViewport!.x + dX, y: dragRef.current.initialViewport!.y + dY });
    } else if (dragRef.current.type === 'TILE') {
        const wp = toWorld(c.x, c.y);
        setTiles(prev => prev.map(t => { 
          const o = dragRef.current?.tileOffsets?.get(t.id); 
          return o ? { ...t, x: snapToGrid(wp.x - o.offsetX), y: snapToGrid(wp.y - o.offsetY) } : t; 
        }));
    } else if (dragRef.current.type === 'SELECT') {
        const cw = toWorld(c.x, c.y); const sx = dragRef.current.startWorldX || 0; const sy = dragRef.current.startWorldY || 0;
        setSelectionBox({ x: Math.min(sx, cw.x), y: Math.min(sy, cw.y), w: Math.abs(cw.x - sx), h: Math.abs(cw.y - sy) });
    }
  }, []); 

  const handleGlobalEnd = useCallback(() => {
    if (!dragRef.current) return;
    if (dragRef.current.type === 'TILE' && dragRef.current.isDragging) {
      setTiles(prev => {
        const next = [...prev];
        const draggedIds = Array.from(dragRef.current?.tileOffsets?.keys() || []);
        draggedIds.forEach(id => {
          const idx = next.findIndex(t => t.id === id);
          if (idx !== -1) {
            const spot = findFreeSpot(next[idx], next);
            next[idx] = { ...next[idx], x: spot.x, y: spot.y };
          }
        });
        // Check zero pairs immediately after drag finish
        setTimeout(() => checkZeroPairs(next), 50);
        return next;
      });
    } else if (dragRef.current.type === 'SELECT' && selectionBox) {
        const sb = selectionBox;
        setSelectedIds(tiles.filter(t => {
           const dim = getTileDim(t);
           return t.x < sb.x + sb.w && t.x + dim.w > sb.x && t.y < sb.y + sb.h && t.y + dim.h > sb.y;
        }).map(t => t.id));
        setSelectionBox(null);
    }
    dragRef.current = null;
  }, [selectionBox, tiles, checkZeroPairs]);

  useEffect(() => {
    window.addEventListener('mousemove', handleGlobalMove); window.addEventListener('mouseup', handleGlobalEnd);
    window.addEventListener('touchmove', handleGlobalMove, { passive: false }); window.addEventListener('touchend', handleGlobalEnd);
    return () => { window.removeEventListener('mousemove', handleGlobalMove); window.removeEventListener('mouseup', handleGlobalEnd); window.removeEventListener('touchmove', handleGlobalMove); window.removeEventListener('touchend', handleGlobalEnd); };
  }, [handleGlobalMove, handleGlobalEnd]);

  const getCurrentTerms = () => {
    let x2 = 0, x = 0, unit = 0;
    tiles.forEach(t => { if (t.isExploding) return; if (t.type === TileType.X_SQUARED) x2 += t.value; else if (t.type === TileType.X) x += t.value; else unit += t.value; });
    return { x2, x, unit };
  };

  const calculateCurrentExpression = () => {
    const { x2, x, unit } = getCurrentTerms();
    const p = [];
    if (x2 !== 0) p.push(`${x2 === 1 ? '' : x2 === -1 ? '-' : x2}x²`);
    if (x !== 0) p.push(`${x > 0 ? (p.length ? '+' : '') : ''}${x === 1 ? 'x' : x === -1 ? '-x' : x + 'x'}`);
    if (unit !== 0) p.push(`${unit > 0 ? '+' : ''}${unit}`);
    return p.length ? p.join(' ') : "0";
  };

  const calculateCurrentFactors = () => {
    if (tiles.length === 0) return "(0)(0)";
    let minX = Infinity, minY = Infinity;
    tiles.filter(t => !t.isExploding).forEach(t => { minX = Math.min(minX, t.x); minY = Math.min(minY, t.y); });
    const getDim = (list: TileData[], isW: boolean) => {
      let x = 0, c = 0;
      list.forEach(t => {
        const v = t.value > 0 ? 1 : -1;
        if (t.type === TileType.X_SQUARED) x += v;
        else if (t.type === TileType.X) isW ? (t.rotation ? c += v : x += v) : (t.rotation ? x += v : c += v);
        else c += v;
      });
      return `(${x !== 0 ? (x === 1 ? "x" : x === -1 ? "-x" : x + "x") : ""}${c !== 0 ? (c > 0 && x !== 0 ? "+" : "") + c : (x === 0 ? "0" : "")})`;
    };
    const validTiles = tiles.filter(t => !t.isExploding);
    return `${getDim(validTiles.filter(t => Math.abs(t.y - minY) < 10), true)}${getDim(validTiles.filter(t => Math.abs(t.x - minX) < 10), false)}`;
  };

  const contextualToolbarStyle = useMemo(() => {
    if (selectedIds.length === 0 || !workspaceRef.current) return null;
    const selectedTiles = tiles.filter(t => selectedIds.includes(t.id));
    if (selectedTiles.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity;
    selectedTiles.forEach(t => {
        const dim = getTileDim(t);
        minX = Math.min(minX, t.x); minY = Math.min(minY, t.y); maxX = Math.max(maxX, t.x + dim.w);
    });
    const screenX = viewport.x + ((minX + maxX) / 2) * viewport.scale;
    const screenY = viewport.y + minY * viewport.scale;
    return { left: `${screenX}px`, top: `${screenY - 15}px`, transform: 'translate(-50%, -100%)' };
  }, [selectedIds, tiles, viewport]);

  const saveEvidenceSnapshot = (targetChallenge: Challenge | null, isManual = false, forceGuides?: boolean) => {
    const validTiles = tiles
      .filter(t => !t.isExploding)
      .map(({ type, value, x, y, rotation }) => ({ type, value, x, y, rotation }));
    if (validTiles.length === 0) return;

    const expr = targetChallenge ? targetChallenge.expression : calculateCurrentExpression();
    const label = targetChallenge ? getChallengeLabel(targetChallenge) : 'Práctica libre';
    const timeStr = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

    const entry: SavedEvidence = {
      id: crypto.randomUUID(),
      expression: expr,
      target: targetChallenge ? targetChallenge.target : calculateCurrentExpression(),
      label,
      type: targetChallenge ? targetChallenge.type : 'product',
      category: targetChallenge?.category,
      factors: calculateCurrentFactors(),
      area: calculateCurrentExpression(),
      tiles: validTiles,
      showFactors: forceGuides ?? showFactors,
      timestamp: timeStr,
      isManual,
    };

    setEvidences(prev => {
      const existingIdx = prev.findIndex(item => item.expression === entry.expression && !isManual);
      if (existingIdx !== -1) {
        const next = [...prev];
        next[existingIdx] = entry;
        return next;
      }
      return [...prev, entry];
    });
  };

  const handleCheck = () => {
    if (!challenge) return;
    setIsChecking(true);
    const res = checkSolutionConcept(getCurrentTerms(), challenge);
    setFeedback(res.feedback);
    setIsCorrect(res.isCorrect);
    if (res.isCorrect) {
      setShowFactors(true);
      saveEvidenceSnapshot(challenge, false, true);
      showToast('Guardado en tu reporte PDF');
    }
    setIsChecking(false);
  };

  const handleCapture = () => {
    if (!studentName.trim()) {
      showToast('Escribe tu nombre primero');
      return;
    }
    const validTiles = tiles
      .filter(t => !t.isExploding)
      .map(({ type, value, x, y, rotation }) => ({ type, value, x, y, rotation }));
    if (validTiles.length === 0) {
      showToast('Coloca fichas antes de descargar');
      return;
    }
    const label = challenge ? getChallengeLabel(challenge) : 'Práctica libre';
    const expr = challenge ? challenge.expression : calculateCurrentExpression();
    downloadTileSnapshotPng(
      studentName,
      label,
      expr,
      calculateCurrentFactors(),
      calculateCurrentExpression(),
      validTiles,
      showFactors
    );
    showToast('Imagen PNG descargada');
  };

  const handleDownloadPdf = () => {
    if (!studentName.trim()) {
      showToast('Escribe tu nombre primero');
      return;
    }
    if (evidences.length === 0) {
      showToast('Aún no hay ejercicios guardados');
      return;
    }
    const result = downloadPortfolioPdf(studentName, studentGroup, evidences);
    const kb = Math.max(1, Math.round(result.size / 1024));
    if (result.inIframe) {
      showToast(`PDF listo (${kb} KB). Si no descarga aquí, pulsa Imprimir.`);
    } else {
      showToast(`PDF descargado (${kb} KB)`);
    }
  };

  const watermarkStyle = useMemo(() => {
    const validTiles = tiles.filter(t => !t.isExploding);
    if (validTiles.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    validTiles.forEach(t => {
      const dim = getTileDim(t);
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + dim.w);
      maxY = Math.max(maxY, t.y + dim.h);
    });
    
    return {
      left: minX + (maxX - minX) / 2,
      top: maxY + 40, 
      width: maxX - minX + 200,
    };
  }, [tiles]);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100 font-sans text-slate-900 select-none relative print:block print:h-auto print:overflow-visible print:bg-white">
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b px-4 py-2 flex items-center justify-between z-50 h-14 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
           <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-slate-100 rounded-xl transition-all"><Menu size={20}/></button>
           <h1 className="font-black text-lg tracking-tight hidden sm:block">AlgeBricks <span className="text-indigo-600">AI</span></h1>
        </div>
        <div className="flex items-center gap-2">
           <div className="relative group">
             <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={14}/>
             <input type="text" placeholder="Tu nombre..." value={studentName} onChange={(e) => setStudentName(e.target.value.toUpperCase())} className="bg-white/50 border rounded-xl pl-9 pr-3 py-1.5 text-xs font-bold w-28 sm:w-44 md:w-56 outline-none focus:ring-2 ring-indigo-500/20" />
           </div>
           <button
             onClick={() => setIsEvidenceOpen(true)}
             className="relative p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1.5"
             title="Evidencias y PDF"
             aria-label="Evidencias y PDF"
           >
             <FileText size={18}/>
             <span className="hidden sm:inline text-[11px] font-black">PDF</span>
             {evidences.length > 0 && (
               <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white">
                 {evidences.length}
               </span>
             )}
           </button>
           <button onClick={handleCapture} disabled={!studentName} className="p-2.5 bg-pink-600 text-white rounded-xl shadow-lg disabled:opacity-30 active:scale-95 transition-all" title="Descargar imagen PNG" aria-label="Descargar imagen PNG"><Camera size={18}/></button>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={() => setShowFactors(!showFactors)} className={`p-2.5 rounded-xl border shadow-sm transition-all ${showFactors ? "bg-indigo-600 text-white" : "bg-white text-slate-400"}`} title="Mostrar Factores"><Ruler size={18}/></button>
           <button onClick={toggleFullscreen} className={`p-2.5 rounded-xl border shadow-sm transition-all active:scale-95 ${isFullscreen ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 hover:bg-slate-50"}`} title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"} aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}>
              {isFullscreen ? <Minimize size={18}/> : <Maximize size={18}/>}
           </button>
           <button onClick={() => setIsPaletteOpen(!isPaletteOpen)} className="p-2.5 bg-slate-900 text-white rounded-xl shadow-lg active:scale-95 transition-all">
              {isPaletteOpen ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}
           </button>
        </div>
      </header>

      <main ref={mainContainerRef} className="absolute inset-0 z-0 bg-slate-50 overflow-hidden print:hidden">
        <div ref={workspaceRef} onMouseDown={handleBackgroundStart} onTouchStart={(e) => e.target === workspaceRef.current && handleBackgroundStart(e)} className="absolute inset-0 z-10 touch-none">
          <div style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})`, transformOrigin: '0 0' }} className="absolute inset-0 pointer-events-none">
              <div className="absolute top-[-5000px] left-[-5000px] right-[-5000px] bottom-[-5000px] opacity-[0.05]" style={{ backgroundImage: `linear-gradient(#4f46e5 1px, transparent 1px), linear-gradient(90deg, #4f46e5 1px, transparent 1px)`, backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px` }} />
              
              {studentName && watermarkStyle && (
                <div className="absolute pointer-events-none z-0 flex flex-col items-center" style={{ left: watermarkStyle.left, top: watermarkStyle.top, width: watermarkStyle.width, transform: 'translateX(-50%)' }}>
                   <div className="text-slate-900 opacity-20 font-black italic uppercase tracking-tighter text-center leading-none" style={{ fontSize: `${Math.min(60, watermarkStyle.width / 8)}px` }}>
                     {studentName}
                   </div>
                </div>
              )}

              <FactorGuides tiles={tiles} visible={showFactors} />
              {selectionBox && <div className="absolute border-2 border-amber-400 bg-amber-400/20 rounded-sm z-50" style={{ left: selectionBox.x, top: selectionBox.y, width: selectionBox.w, height: selectionBox.h }} />}
              {tiles.map(tile => (
                <div key={tile.id} className="pointer-events-auto absolute" style={{ left: tile.x, top: tile.y }}>
                  <TilePiece id={tile.id} type={tile.type} value={tile.value} rotation={tile.rotation} isSelected={selectedIds.includes(tile.id)} isExploding={tile.isExploding} onMouseDown={(e) => handleTileDragStart(e, tile.id)} onTouchStart={(e) => handleTileDragStart(e, tile.id)} />
                </div>
              ))}
          </div>
        </div>

        {isCorrect && (
          <div className="fixed top-16 right-4 z-[110] animate-in slide-in-from-right duration-300">
             <div className="bg-emerald-500 text-white px-3 py-1.5 rounded-2xl shadow-lg flex items-center gap-1.5 border-2 border-white/50">
                <Check size={12} strokeWidth={4} />
                <span className="text-[9px] font-black uppercase tracking-widest">¡LOGRADO!</span>
             </div>
          </div>
        )}

        {contextualToolbarStyle && (
          <div className="fixed z-50 flex gap-1 p-2 bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 animate-in fade-in zoom-in-90 duration-200" style={contextualToolbarStyle as any}>
            <button onClick={handleClone} className="p-2.5 text-white hover:bg-white/10 rounded-xl flex flex-col items-center gap-1 min-w-[3.5rem] transition-colors"><Copy size={16}/> <span className="text-[8px] font-black uppercase">Clonar</span></button>
            <button onClick={() => setTiles(prev => prev.map(t => selectedIds.includes(t.id) ? { ...t, value: t.value * -1 } : t))} className="p-2.5 text-white hover:bg-white/10 rounded-xl flex flex-col items-center gap-1 min-w-[3.5rem] transition-colors"><ArrowLeftRight size={16}/> <span className="text-[8px] font-black uppercase">Signo</span></button>
            <button onClick={() => setTiles(prev => prev.map(t => (selectedIds.includes(t.id) && t.type === TileType.X) ? { ...t, rotation: !t.rotation } : t))} className="p-2.5 text-white hover:bg-white/10 rounded-xl flex flex-col items-center gap-1 min-w-[3.5rem] transition-colors"><RotateCw size={16}/> <span className="text-[8px] font-black uppercase">Rotar</span></button>
            <div className="w-px bg-white/10 mx-1"></div>
            <button onClick={() => { setTiles(prev => prev.filter(t => !selectedIds.includes(t.id))); setSelectedIds([]); }} className="p-2.5 text-red-400 hover:bg-red-400/10 rounded-xl flex flex-col items-center gap-1 min-w-[3.5rem] transition-colors"><Trash2 size={16}/> <span className="text-[8px] font-black uppercase">Borrar</span></button>
          </div>
        )}

        <div className="absolute top-20 left-4 z-[45] flex flex-col items-start gap-3 pointer-events-none">
          <div className="relative pointer-events-auto max-w-[calc(100vw-2rem)] sm:max-w-[320px]">
            <div className="bg-white/95 backdrop-blur-md border border-indigo-100 shadow-xl rounded-3xl p-4 flex flex-col gap-3 border-t-4 border-t-indigo-600 animate-in slide-in-from-top-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <span className="text-[9px] uppercase font-black text-indigo-500 opacity-75 flex items-center gap-1 whitespace-nowrap">
                    <Target size={10}/> {challenge ? getChallengeLabel(challenge) : 'Desafío Matemático'}
                  </span>
                  <div className="text-xl md:text-2xl font-serif italic font-black text-slate-800 py-1 overflow-visible leading-tight min-h-[1.5em] flex items-center whitespace-nowrap">{challenge?.expression || "..."}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setIsFilterOpen(prev => !prev)}
                    className={`p-2.5 rounded-2xl transition-all ${isFilterOpen || challengeMode !== 'all' || challengeCategory !== 'all' ? 'bg-indigo-600 text-white shadow-md' : 'bg-indigo-50 text-indigo-400 hover:text-indigo-600'}`}
                    title="Filtrar ejercicios"
                    aria-label="Filtrar ejercicios"
                  >
                    <SlidersHorizontal size={18} />
                  </button>
                  <button onClick={() => loadNewChallenge()} className="p-2.5 bg-indigo-50 text-indigo-400 hover:text-indigo-600 rounded-2xl transition-all" title="Siguiente desafío" aria-label="Siguiente desafío">
                    <RefreshCw size={20} className={isLoading ? "animate-spin" : ""} />
                  </button>
                </div>
              </div>

              {isFilterOpen && (
                <div className="pt-2 border-t border-indigo-100 flex flex-col gap-2.5 sm:pt-4 sm:border-t-0 sm:absolute sm:left-full sm:top-0 sm:ml-3 sm:w-[290px] sm:bg-white/95 sm:backdrop-blur-md sm:border sm:border-indigo-100 sm:shadow-xl sm:rounded-3xl sm:p-4 sm:z-[45]">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-widest text-indigo-500">Filtros</span>
                    <button
                      onClick={() => setIsFilterOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                      aria-label="Cerrar filtros"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Modo</span>
                    <div className="flex flex-wrap gap-1.5">
                      {([
                        { id: 'all', label: 'Todos' },
                        { id: 'product', label: 'Productos' },
                        { id: 'factorization', label: 'Factorización' },
                      ] as const).map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => handleFilterChange(opt.id, challengeCategory)}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all ${challengeMode === opt.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50'}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Tema</span>
                    <div className="flex flex-wrap gap-1.5">
                      {([
                        { id: 'all', label: 'Todos' },
                        { id: 'tcp', label: 'TCP' },
                        { id: 'diffSquares', label: 'Dif. cuadrados' },
                        { id: 'commonFactor', label: 'Factor común' },
                        { id: 'general', label: 'Término común' },
                      ] as const).map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => handleFilterChange(challengeMode, opt.id)}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all ${challengeCategory === opt.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-indigo-50'}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-[9px] font-bold text-slate-400 text-right">
                    {filteredChallengeCount} {filteredChallengeCount === 1 ? 'ejercicio' : 'ejercicios'} en este filtro
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 pointer-events-auto">
            <button onClick={() => handleZoom(0.1)} className="p-2.5 bg-white/90 backdrop-blur-md border shadow-xl rounded-2xl text-slate-600 hover:bg-indigo-50 active:scale-90 transition-all" title="Acercar"><ZoomIn size={20}/></button>
            <button onClick={() => handleZoom(-0.1)} className="p-2.5 bg-white/90 backdrop-blur-md border shadow-xl rounded-2xl text-slate-600 hover:bg-indigo-50 active:scale-90 transition-all" title="Alejar"><ZoomOut size={20}/></button>
            <div className="h-px bg-slate-200 mx-2"></div>
            <button onClick={() => setIsMultiSelectMode(!isMultiSelectMode)} className={`p-2.5 border shadow-xl rounded-2xl transition-all ${isMultiSelectMode ? "bg-indigo-600 text-white" : "bg-white/90 text-slate-500"}`} title="Selección múltiple"><BoxSelect size={20}/></button>
            <button onClick={() => { setTiles([]); setFeedback(""); setIsCorrect(false); }} className="p-2.5 bg-white/90 border shadow-xl rounded-2xl text-red-400 hover:bg-red-50 transition-all" title="Limpiar tablero"><Trash2 size={20}/></button>
          </div>
        </div>

        <div className={`absolute top-1/2 -translate-y-1/2 right-4 z-40 transition-all duration-500 ${isPaletteOpen ? 'translate-x-0 opacity-100' : 'translate-x-[180%] opacity-0 pointer-events-none'}`}>
           <div className="bg-white/80 backdrop-blur-xl border border-white shadow-[0_24px_48px_rgba(0,0,0,0.1)] rounded-[32px] p-2 py-5 w-20 flex flex-col items-center"><Palette onSpawn={handleSpawn} /></div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-5xl px-4 flex flex-col items-center gap-2">
           <button onClick={() => setIsDashboardOpen(!isDashboardOpen)} className="bg-slate-900/90 text-white p-1 px-4 rounded-full shadow-lg text-[8px] font-black uppercase tracking-widest mb-1 hover:bg-slate-800 transition-colors">
             {isDashboardOpen ? <ChevronDown size={14}/> : <ChevronUp size={14}/>}
           </button>
           <div className={`w-full flex items-center justify-center gap-3 transition-all duration-500 ${isDashboardOpen ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-20 scale-95 pointer-events-none h-0 overflow-hidden'}`}>
              <div className="flex-1 max-w-4xl bg-[#0f172a]/95 backdrop-blur-xl rounded-[32px] shadow-2xl flex items-stretch p-2 border border-white/10 min-h-[110px]">
                <div className="flex-1 bg-[#1e293b] rounded-[24px] px-4 py-4 flex items-center divide-x divide-white/5 overflow-visible">
                  <div className="flex-1 flex flex-col items-center justify-center px-2 min-w-0">
                    <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1 opacity-80 whitespace-nowrap">Tus Factores</span>
                    <div className="text-lg md:text-2xl font-serif italic text-white whitespace-nowrap leading-relaxed text-center overflow-visible min-h-[1.5em] flex items-center">
                      {calculateCurrentFactors()}
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center px-2 min-w-0">
                    <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1 opacity-80 whitespace-nowrap">Área Total</span>
                    <div className="text-lg md:text-2xl font-serif italic text-white whitespace-nowrap leading-relaxed text-center overflow-visible min-h-[1.5em] flex items-center">
                      {calculateCurrentExpression()}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={handleCheck} 
                  disabled={isChecking || !challenge} 
                  className={`ml-2 flex items-center justify-center gap-2 px-8 h-auto min-h-[90px] min-w-[140px] rounded-[24px] shadow-2xl transition-all active:scale-95 disabled:opacity-50 text-white font-black ${isCorrect ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-indigo-600 shadow-indigo-500/20 hover:bg-indigo-500'}`}
                >
                  {isChecking ? <Loader2 size={20} className="animate-spin" /> : isCorrect ? <CheckCircle size={20}/> : <Check size={20} strokeWidth={3}/>}
                  <span className="text-[10px] uppercase tracking-widest leading-none">Verificar</span>
                </button>
              </div>
           </div>
        </div>

        {feedback && !isCorrect && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-sm z-[200]">
             <div className="bg-white p-8 rounded-[48px] shadow-[0_32px_128px_rgba(0,0,0,0.3)] border-2 border-amber-200 text-amber-900 flex flex-col items-center gap-6 text-center animate-in zoom-in-95">
                <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center text-amber-500 shadow-inner"><Sparkles size={40}/></div>
                <p className="font-black text-xl leading-tight">{feedback}</p>
                <button onClick={() => setFeedback("")} className="w-full py-4 bg-amber-500 text-white rounded-[24px] font-black text-sm uppercase tracking-widest hover:bg-amber-600 shadow-xl shadow-amber-200 transition-all active:scale-95">Entendido</button>
             </div>
          </div>
        )}
      </main>

      {isSidebarOpen && (
        <>
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110]" onClick={() => setIsSidebarOpen(false)} />
          <aside className="fixed top-0 left-0 bottom-0 w-80 bg-white shadow-2xl z-[120] p-8 flex flex-col animate-in slide-in-from-left duration-300 rounded-r-[40px]">
             <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-3"><School className="text-indigo-600" /> <h2 className="font-black text-2xl">Librería</h2></div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-2.5 hover:bg-slate-100 rounded-2xl transition-all"><X size={24}/></button>
             </div>
             <div className="space-y-6">
                {[
                  { title: "Tutorial AlgeBricks", url: "https://www.youtube.com/watch?v=KEIb_dUUX-k", icon: <PlayCircle className="text-red-500"/> },
                  { title: "Productos Notables", url: "https://www.youtube.com/watch?v=hOuEh0as8Mc", icon: <Youtube className="text-red-600"/> },
                  { title: "Factorización Visual", url: "https://www.youtube.com/watch?v=gH5xepjJHUE", icon: <BookOpen className="text-blue-500"/> }
                ].map((item, idx) => (
                  <a key={idx} href={item.url} target="_blank" className="flex items-center gap-5 p-5 bg-slate-50 hover:bg-indigo-50 rounded-3xl border border-slate-100 transition-all group active:scale-95">
                     {item.icon} <span className="font-black text-slate-700 group-hover:text-indigo-600">{item.title}</span>
                  </a>
                ))}
             </div>
          </aside>
        </>
      )}
      <EvidenceModal
        isOpen={isEvidenceOpen && !isPrintPreviewOpen}
        onClose={() => setIsEvidenceOpen(false)}
        studentName={studentName}
        studentGroup={studentGroup}
        onChangeName={setStudentName}
        onChangeGroup={setStudentGroup}
        items={evidences}
        canSaveCurrent={tiles.some(t => !t.isExploding)}
        onSaveCurrent={() => {
          saveEvidenceSnapshot(challenge, true);
          showToast('Ejercicio guardado en PDF');
        }}
        onRemoveItem={(id) => setEvidences(prev => prev.filter(item => item.id !== id))}
        onClearAll={() => {
          setEvidences([]);
          setStudentName("");
          setStudentGroup("");
          showToast('Listo para un nuevo alumno');
        }}
        onDownloadPdf={handleDownloadPdf}
        onOpenPreview={() => {
          setIsEvidenceOpen(false);
          setIsPrintPreviewOpen(true);
        }}
      />

      <PrintableReport
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        studentName={studentName}
        studentGroup={studentGroup}
        items={evidences}
        onDownloadPdf={handleDownloadPdf}
      />

      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-[250] bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 pointer-events-none print:hidden">
          <Check size={14} className="text-emerald-400" strokeWidth={3} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
