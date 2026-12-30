import { jsPDF } from 'jspdf';
import { GRID_SIZE, SavedEvidence, SavedTile, TileType, X_LENGTH_UNITS } from '../types';

export const sanitizeFilename = (name: string): string => {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Estudiante';
};

const toSafePdfText = (text: string): string => {
  return text.replace(/−/g, '-');
};

const getTileDim = (t: { type: TileType; rotation: boolean }) => {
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

const getTileColors = (tile: SavedTile): { fill: [number, number, number]; stroke: [number, number, number]; text: [number, number, number]; hexFill: string; hexStroke: string; hexText: string } => {
  if (tile.value < 0) {
    return {
      fill: [239, 68, 68],
      stroke: [220, 38, 38],
      text: [255, 255, 255],
      hexFill: '#ef4444',
      hexStroke: '#dc2626',
      hexText: '#ffffff',
    };
  }
  if (tile.type === TileType.X_SQUARED) {
    return {
      fill: [59, 130, 246],
      stroke: [37, 99, 235],
      text: [255, 255, 255],
      hexFill: '#3b82f6',
      hexStroke: '#2563eb',
      hexText: '#ffffff',
    };
  }
  if (tile.type === TileType.X) {
    return {
      fill: [16, 185, 129],
      stroke: [5, 150, 105],
      text: [255, 255, 255],
      hexFill: '#10b981',
      hexStroke: '#059669',
      hexText: '#ffffff',
    };
  }
  return {
    fill: [252, 211, 77],
    stroke: [245, 158, 11],
    text: [120, 53, 15],
    hexFill: '#fcd34d',
    hexStroke: '#f59e0b',
    hexText: '#78350f',
  };
};

const getTileLabel = (tile: SavedTile): string => {
  const neg = tile.value < 0 ? '-' : '';
  if (tile.type === TileType.X_SQUARED) return `${neg}x²`;
  if (tile.type === TileType.X) return `${neg}x`;
  return `${neg}1`;
};

const getFactorGuides = (tiles: SavedTile[]) => {
  if (tiles.length === 0) return { top: [] as { x: number; w: number; label: string; value: number }[], left: [] as { y: number; h: number; label: string; value: number }[], minX: 0, minY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  tiles.forEach(t => {
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
  });

  const TOLERANCE = 5;
  const top = tiles
    .filter(t => Math.abs(t.y - minY) < TOLERANCE)
    .sort((a, b) => a.x - b.x)
    .map(t => {
      const d = getTileDim(t);
      const isX = t.type === TileType.X_SQUARED || (t.type === TileType.X && !t.rotation);
      return { x: t.x, w: d.w, label: `${t.value < 0 ? '-' : ''}${isX ? 'x' : '1'}`, value: t.value };
    });

  const left = tiles
    .filter(t => Math.abs(t.x - minX) < TOLERANCE)
    .sort((a, b) => a.y - b.y)
    .map(t => {
      const d = getTileDim(t);
      const isX = t.type === TileType.X_SQUARED || (t.type === TileType.X && t.rotation);
      return { y: t.y, h: d.h, label: `${t.value < 0 ? '-' : ''}${isX ? 'x' : '1'}`, value: t.value };
    });

  return { top, left, minX, minY };
};

const getGuideColors = (label: string, value: number) => {
  if (value < 0) return { fill: [239, 68, 68] as [number, number, number], stroke: [220, 38, 38] as [number, number, number], text: [255, 255, 255] as [number, number, number], hexFill: '#ef4444', hexStroke: '#dc2626', hexText: '#ffffff' };
  if (label === 'x') return { fill: [59, 130, 246] as [number, number, number], stroke: [37, 99, 235] as [number, number, number], text: [255, 255, 255] as [number, number, number], hexFill: '#3b82f6', hexStroke: '#2563eb', hexText: '#ffffff' };
  return { fill: [252, 211, 77] as [number, number, number], stroke: [245, 158, 11] as [number, number, number], text: [120, 53, 15] as [number, number, number], hexFill: '#fcd34d', hexStroke: '#f59e0b', hexText: '#78350f' };
};

const computeBounds = (tiles: SavedTile[], includeGuides: boolean) => {
  if (tiles.length === 0) return { minX: 0, minY: 0, maxX: GRID_SIZE * 4, maxY: GRID_SIZE * 4 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  tiles.forEach(t => {
    const d = getTileDim(t);
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + d.w);
    maxY = Math.max(maxY, t.y + d.h);
  });
  if (includeGuides) {
    minX -= GRID_SIZE + 10;
    minY -= GRID_SIZE + 10;
  }
  return { minX, minY, maxX, maxY };
};

// Genera un PDF vectorial ultraligero (A4, 4 ejercicios por página, resumen por tema)
export const buildPortfolioPdf = (
  studentName: string,
  studentGroup: string,
  items: SavedEvidence[]
): jsPDF => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 12;
  const contentW = pageW - margin * 2;
  const safeName = toSafePdfText(studentName.trim() || 'ESTUDIANTE');
  const safeGroup = toSafePdfText(studentGroup.trim());
  const dateStr = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Conteo por tema
  const counts = {
    tcp: 0,
    diffSquares: 0,
    commonFactor: 0,
    general: 0,
    other: 0,
  };
  items.forEach(item => {
    if (item.category === 'tcp') counts.tcp++;
    else if (item.category === 'diffSquares') counts.diffSquares++;
    else if (item.category === 'commonFactor') counts.commonFactor++;
    else if (item.category === 'general') counts.general++;
    else counts.other++;
  });

  // Encabezado principal página 1
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, margin, contentW, 28, 4, 4, 'F');

  doc.setTextColor(165, 180, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ALGEBRICKS AI  ·  REPORTE DE EVIDENCIAS', margin + 7, margin + 8);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(safeName, margin + 7, margin + 17);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const subLine = safeGroup ? `Grupo: ${safeGroup}   ·   ${dateStr}` : dateStr;
  doc.text(subLine, margin + 7, margin + 23.5);

  // Badge total
  doc.setFillColor(79, 70, 229);
  doc.roundedRect(pageW - margin - 38, margin + 6, 32, 16, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(String(items.length), pageW - margin - 22, margin + 14.5, { align: 'center' });
  doc.setFontSize(6.5);
  doc.text(items.length === 1 ? 'EJERCICIO' : 'EJERCICIOS', pageW - margin - 22, margin + 19, { align: 'center' });

  // Resumen por tema
  const summaryY = margin + 32;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, summaryY, contentW, 18, 3, 3, 'FD');

  const summaryCols = [
    { label: 'TCP', value: counts.tcp },
    { label: 'DIF. CUADRADOS', value: counts.diffSquares },
    { label: 'FACTOR COMÚN', value: counts.commonFactor },
    { label: 'TÉRMINO COMÚN', value: counts.general },
  ];
  if (counts.other > 0) summaryCols.push({ label: 'LIBRES', value: counts.other });

  const colW = contentW / summaryCols.length;
  summaryCols.forEach((col, i) => {
    const cx = margin + colW * i + colW / 2;
    if (i > 0) {
      doc.setDrawColor(226, 232, 240);
      doc.line(margin + colW * i, summaryY + 3, margin + colW * i, summaryY + 15);
    }
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(col.label, cx, summaryY + 7, { align: 'center' });
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.text(String(col.value), cx, summaryY + 13.5, { align: 'center' });
  });

  // Tarjetas de ejercicios (2 columnas x 2 filas = 4 por página)
  const gap = 5;
  const cardW = (contentW - gap) / 2;
  const page1TopY = summaryY + 23;
  const otherPageTopY = margin + 12;

  const drawExerciseCard = (item: SavedEvidence, idx: number, x: number, y: number, w: number, h: number) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, w, h, 3, 3, 'FD');

    // Franja superior de acento
    doc.setFillColor(item.type === 'factorization' ? 16 : 79, item.type === 'factorization' ? 185 : 70, item.type === 'factorization' ? 129 : 229);
    doc.roundedRect(x, y, w, 2.2, 1, 1, 'F');

    // Número + categoría
    doc.setTextColor(79, 70, 229);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(toSafePdfText(`#${idx + 1}  ·  ${item.label.toUpperCase()}`), x + 4, y + 7.5);

    // Expresión principal
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(toSafePdfText(item.expression), x + 4, y + 14);

    // Hora
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text(toSafePdfText(item.timestamp), x + w - 4, y + 7.5, { align: 'right' });

    // Área de dibujo de las fichas
    const boxX = x + 4;
    const boxY = y + 17.5;
    const boxW = w - 8;
    const boxH = h - 34;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(boxX, boxY, boxW, boxH, 2, 2, 'FD');

    if (item.tiles.length > 0) {
      const bounds = computeBounds(item.tiles, item.showFactors);
      const pad = 18;
      const worldW = Math.max(GRID_SIZE, bounds.maxX - bounds.minX + pad * 2);
      const worldH = Math.max(GRID_SIZE, bounds.maxY - bounds.minY + pad * 2);
      const scale = Math.min(boxW / worldW, boxH / worldH);
      const drawW = worldW * scale;
      const drawH = worldH * scale;
      const offsetX = boxX + (boxW - drawW) / 2 + (pad - bounds.minX) * scale;
      const offsetY = boxY + (boxH - drawH) / 2 + (pad - bounds.minY) * scale;

      // Guías de factores (si estaban activas)
      if (item.showFactors) {
        const guides = getFactorGuides(item.tiles);
        guides.top.forEach(g => {
          const gc = getGuideColors(g.label, g.value);
          const gx = offsetX + g.x * scale;
          const gy = offsetY + (guides.minY - GRID_SIZE - 4) * scale;
          const gw = Math.max(0.8, (g.w - 2) * scale);
          const gh = Math.max(0.8, (GRID_SIZE - 6) * scale);
          doc.setFillColor(gc.fill[0], gc.fill[1], gc.fill[2]);
          doc.setDrawColor(gc.stroke[0], gc.stroke[1], gc.stroke[2]);
          doc.rect(gx, gy, gw, gh, 'FD');
          const fontSize = Math.max(4, Math.min(7, gh * 1.4));
          doc.setFontSize(fontSize);
          doc.setTextColor(gc.text[0], gc.text[1], gc.text[2]);
          doc.text(g.label, gx + gw / 2, gy + gh / 2 + fontSize * 0.12, { align: 'center' });
        });
        guides.left.forEach(g => {
          const gc = getGuideColors(g.label, g.value);
          const gx = offsetX + (guides.minX - GRID_SIZE - 4) * scale;
          const gy = offsetY + g.y * scale;
          const gw = Math.max(0.8, (GRID_SIZE - 6) * scale);
          const gh = Math.max(0.8, (g.h - 2) * scale);
          doc.setFillColor(gc.fill[0], gc.fill[1], gc.fill[2]);
          doc.setDrawColor(gc.stroke[0], gc.stroke[1], gc.stroke[2]);
          doc.rect(gx, gy, gw, gh, 'FD');
          const fontSize = Math.max(4, Math.min(7, gw * 1.4));
          doc.setFontSize(fontSize);
          doc.setTextColor(gc.text[0], gc.text[1], gc.text[2]);
          doc.text(g.label, gx + gw / 2, gy + gh / 2 + fontSize * 0.12, { align: 'center' });
        });
      }

      // Fichas vectoriales
      item.tiles.forEach(tile => {
        const d = getTileDim(tile);
        const colors = getTileColors(tile);
        const tx = offsetX + tile.x * scale;
        const ty = offsetY + tile.y * scale;
        const tw = Math.max(0.8, (d.w - 1) * scale);
        const th = Math.max(0.8, (d.h - 1) * scale);

        doc.setFillColor(colors.fill[0], colors.fill[1], colors.fill[2]);
        doc.setDrawColor(colors.stroke[0], colors.stroke[1], colors.stroke[2]);
        doc.setLineWidth(0.2);
        doc.roundedRect(tx, ty, tw, th, 0.5, 0.5, 'FD');

        const label = getTileLabel(tile);
        const fontSize = Math.max(4.5, Math.min(9, Math.min(tw, th) * 1.35));
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(colors.text[0], colors.text[1], colors.text[2]);
        doc.text(label, tx + tw / 2, ty + th / 2 + fontSize * 0.12, { align: 'center' });
      });
    }

    // Pie de tarjeta: Factores y Área total
    const footerY = y + h - 12.5;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(x + 4, footerY, w - 8, 9.5, 1.5, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(79, 70, 229);
    doc.text('FACTORES', x + 6.5, footerY + 3.5);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(7.5);
    doc.text(toSafePdfText(item.factors), x + 6.5, footerY + 7.5);

    doc.setTextColor(5, 150, 105);
    doc.setFontSize(6);
    doc.text('ÁREA TOTAL', x + w - 6.5, footerY + 3.5, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(7.5);
    doc.text(toSafePdfText(item.area), x + w - 6.5, footerY + 7.5, { align: 'right' });
  };

  let pageNum = 1;
  items.forEach((item, idx) => {
    const slotOnPage = idx % 4;
    if (idx > 0 && slotOnPage === 0) {
      doc.addPage();
      pageNum++;
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(`AlgeBricks AI  ·  ${safeName}${safeGroup ? ` (${safeGroup})` : ''}`, margin, margin + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(`Página ${pageNum}`, pageW - margin, margin + 5, { align: 'right' });
    }

    const topY = pageNum === 1 ? page1TopY : otherPageTopY;
    const availH = pageH - topY - margin - 6;
    const cardH = (availH - gap) / 2;
    const col = slotOnPage % 2;
    const row = Math.floor(slotOnPage / 2);
    const x = margin + col * (cardW + gap);
    const y = topY + row * (cardH + gap);

    drawExerciseCard(item, idx, x, y, cardW, cardH);
  });

  // Pie de página en todas las páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(`Generado con AlgeBricks AI  ·  Página ${p} de ${totalPages}`, pageW / 2, pageH - 6, { align: 'center' });
  }

  return doc;
};

export const createPortfolioPdfBlobUrl = (
  studentName: string,
  studentGroup: string,
  items: SavedEvidence[]
): { url: string; fileName: string; size: number } => {
  const doc = buildPortfolioPdf(studentName, studentGroup, items);
  const blob = doc.output('blob');
  const fileName = `AlgeBricks_${sanitizeFilename(studentName)}.pdf`;
  const url = URL.createObjectURL(blob);
  return { url, fileName, size: blob.size };
};

export const downloadPortfolioPdf = (
  studentName: string,
  studentGroup: string,
  items: SavedEvidence[]
): { fileName: string; size: number; inIframe: boolean } => {
  const { url, fileName, size } = createPortfolioPdfBlobUrl(studentName, studentGroup, items);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 60000);

  let inIframe = false;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }

  return { fileName, size, inIframe };
};

// Genera un PNG nítido directamente en Canvas (sin html2canvas, nunca 0 B)
export const downloadTileSnapshotPng = (
  studentName: string,
  label: string,
  expression: string,
  factors: string,
  area: string,
  tiles: SavedTile[],
  showFactors: boolean
) => {
  const width = 1200;
  const height = 800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Fondo
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Encabezado
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, 96);

  ctx.fillStyle = '#a5b4fc';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(`ALGEBRICKS AI  ·  ${label.toUpperCase()}`, 40, 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Inter, sans-serif';
  ctx.fillText(studentName.trim(), 40, 72);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'italic bold 32px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(expression, width - 40, 62);
  ctx.textAlign = 'left';

  // Cuadrícula sutil en área de trabajo
  const boardX = 36;
  const boardY = 120;
  const boardW = width - 72;
  const boardH = height - 240;

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.fillRect(boardX, boardY, boardW, boardH);
  ctx.strokeRect(boardX, boardY, boardW, boardH);

  // Dibujar fichas centradas
  const bounds = computeBounds(tiles, showFactors);
  const pad = 40;
  const worldW = Math.max(GRID_SIZE * 2, bounds.maxX - bounds.minX + pad * 2);
  const worldH = Math.max(GRID_SIZE * 2, bounds.maxY - bounds.minY + pad * 2);
  const scale = Math.min(boardW / worldW, boardH / worldH, 2.2);
  const offsetX = boardX + (boardW - worldW * scale) / 2 + (pad - bounds.minX) * scale;
  const offsetY = boardY + (boardH - worldH * scale) / 2 + (pad - bounds.minY) * scale;

  // Guías de factores
  if (showFactors && tiles.length > 0) {
    const guides = getFactorGuides(tiles);
    guides.top.forEach(g => {
      const gc = getGuideColors(g.label, g.value);
      const gx = offsetX + g.x * scale;
      const gy = offsetY + (guides.minY - GRID_SIZE - 6) * scale;
      const gw = (g.w - 2) * scale;
      const gh = (GRID_SIZE - 6) * scale;
      ctx.fillStyle = gc.hexFill;
      ctx.strokeStyle = gc.hexStroke;
      ctx.lineWidth = 2;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.fillStyle = gc.hexText;
      ctx.font = `bold ${Math.max(14, Math.min(26, gh * 0.6))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, gx + gw / 2, gy + gh / 2);
    });
    guides.left.forEach(g => {
      const gc = getGuideColors(g.label, g.value);
      const gx = offsetX + (guides.minX - GRID_SIZE - 6) * scale;
      const gy = offsetY + g.y * scale;
      const gw = (GRID_SIZE - 6) * scale;
      const gh = (g.h - 2) * scale;
      ctx.fillStyle = gc.hexFill;
      ctx.strokeStyle = gc.hexStroke;
      ctx.lineWidth = 2;
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeRect(gx, gy, gw, gh);
      ctx.fillStyle = gc.hexText;
      ctx.font = `bold ${Math.max(14, Math.min(26, gw * 0.6))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, gx + gw / 2, gy + gh / 2);
    });
  }

  // Fichas
  tiles.forEach(tile => {
    const d = getTileDim(tile);
    const colors = getTileColors(tile);
    const tx = offsetX + tile.x * scale;
    const ty = offsetY + tile.y * scale;
    const tw = (d.w - 1) * scale;
    const th = (d.h - 1) * scale;

    ctx.fillStyle = colors.hexFill;
    ctx.strokeStyle = colors.hexStroke;
    ctx.lineWidth = 2;
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeRect(tx, ty, tw, th);

    ctx.fillStyle = colors.hexText;
    ctx.font = `italic bold ${Math.max(14, Math.min(34, Math.min(tw, th) * 0.48))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getTileLabel(tile), tx + tw / 2, ty + th / 2);
  });

  // Barra inferior: Factores y Área total
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(36, height - 96, width - 72, 64);

  ctx.fillStyle = '#818cf8';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUS FACTORES', 64, height - 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 26px Georgia, serif';
  ctx.fillText(factors, 64, height - 42);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ÁREA TOTAL', width - 64, height - 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 26px Georgia, serif';
  ctx.fillText(area, width - 64, height - 42);

  const link = document.createElement('a');
  link.download = `AlgeBricks_${sanitizeFilename(studentName)}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};
