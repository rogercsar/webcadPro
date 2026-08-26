import { Point2D, WallChain } from '../lib/types';

export interface VectorizerOptions {
  threshold: number; // 0 - 255 (default ~128)
  minLineLengthPx: number; // minimum line length in pixels (default 20)
  targetWidthMeters: number; // total width scale in meters (default 12)
  invertColors?: boolean; // if sketch has white lines on dark background
}

export interface VectorizerResult {
  chains: WallChain[];
  binarizedDataUrl: string;
  detectedLineCount: number;
}

interface GraphEdge {
  from: string;
  to: string;
  p1: Point2D;
  p2: Point2D;
  visited?: boolean;
}

/**
 * 1. Fechamento Morfológico (Dilatação + Erosão)
 * Une frestas, trincas e imperfeições do traço à mão.
 */
function applyMorphologicalClosing(grid: boolean[][], width: number, height: number): boolean[][] {
  // Dilate (radius 2)
  const dilated: boolean[][] = Array.from({ length: height }, () => new Array(width).fill(false));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x]) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
              dilated[ny][nx] = true;
            }
          }
        }
      }
    }
  }

  // Erode (radius 1)
  const eroded: boolean[][] = Array.from({ length: height }, () => new Array(width).fill(false));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (dilated[y][x]) {
        let isSolid = true;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny < 0 || ny >= height || nx < 0 || nx >= width || !dilated[ny][nx]) {
              isSolid = false;
              break;
            }
          }
          if (!isSolid) break;
        }
        eroded[y][x] = isSolid;
      }
    }
  }

  return eroded;
}

/**
 * 2. Esqueletização (Zhang-Suen Thinning Algorithm)
 * Reduz paredes grossas ou preenchidas a um eixo central único de 1 pixel.
 */
function applyZhangSuenThinning(grid: boolean[][], width: number, height: number): boolean[][] {
  const binary: number[][] = grid.map((row) => row.map((val) => (val ? 1 : 0)));

  let hasChanged = true;
  let iterCount = 0;

  while (hasChanged && iterCount < 30) {
    hasChanged = false;
    iterCount++;

    // Sub-iteration 1
    const toRemove1: Array<[number, number]> = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        if (binary[y][x] === 1) {
          const p2 = binary[y - 1][x];
          const p3 = binary[y - 1][x + 1];
          const p4 = binary[y][x + 1];
          const p5 = binary[y + 1][x + 1];
          const p6 = binary[y + 1][x];
          const p7 = binary[y + 1][x - 1];
          const p8 = binary[y][x - 1];
          const p9 = binary[y - 1][x - 1];

          const count = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (count >= 2 && count <= 6) {
            let transitions = 0;
            const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            for (let i = 0; i < 8; i++) {
              if (seq[i] === 0 && seq[i + 1] === 1) transitions++;
            }

            if (transitions === 1) {
              if (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) {
                toRemove1.push([x, y]);
              }
            }
          }
        }
      }
    }

    if (toRemove1.length > 0) {
      hasChanged = true;
      for (const [x, y] of toRemove1) binary[y][x] = 0;
    }

    // Sub-iteration 2
    const toRemove2: Array<[number, number]> = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        if (binary[y][x] === 1) {
          const p2 = binary[y - 1][x];
          const p3 = binary[y - 1][x + 1];
          const p4 = binary[y][x + 1];
          const p5 = binary[y + 1][x + 1];
          const p6 = binary[y + 1][x];
          const p7 = binary[y + 1][x - 1];
          const p8 = binary[y][x - 1];
          const p9 = binary[y - 1][x - 1];

          const count = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (count >= 2 && count <= 6) {
            let transitions = 0;
            const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            for (let i = 0; i < 8; i++) {
              if (seq[i] === 0 && seq[i + 1] === 1) transitions++;
            }

            if (transitions === 1) {
              if (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0) {
                toRemove2.push([x, y]);
              }
            }
          }
        }
      }
    }

    if (toRemove2.length > 0) {
      hasChanged = true;
      for (const [x, y] of toRemove2) binary[y][x] = 0;
    }
  }

  return binary.map((row) => row.map((val) => val === 1));
}

/**
 * 3. Soldagem de Vértices & 4. Construção de Cadeias Contínuas (Chains)
 */
function extractChainsFromSkeleton(
  skeleton: boolean[][],
  width: number,
  height: number,
  targetWidthMeters: number,
  minLineLengthPx: number
): WallChain[] {
  const meterScale = targetWidthMeters / width;
  const originX = (width * meterScale) / 2;
  const originY = (height * meterScale) / 2;

  const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  // Horizontal scan over 1px skeleton
  for (let y = 0; y < height; y++) {
    let inSeg = false;
    let startX = 0;
    for (let x = 0; x < width; x++) {
      if (skeleton[y][x]) {
        if (!inSeg) {
          inSeg = true;
          startX = x;
        }
      } else {
        if (inSeg) {
          inSeg = false;
          if (x - startX >= minLineLengthPx) {
            edges.push({ x1: startX, y1: y, x2: x - 1, y2: y });
          }
        }
      }
    }
    if (inSeg && width - startX >= minLineLengthPx) {
      edges.push({ x1: startX, y1: y, x2: width - 1, y2: y });
    }
  }

  // Vertical scan over 1px skeleton
  for (let x = 0; x < width; x++) {
    let inSeg = false;
    let startY = 0;
    for (let y = 0; y < height; y++) {
      if (skeleton[y][x]) {
        if (!inSeg) {
          inSeg = true;
          startY = y;
        }
      } else {
        if (inSeg) {
          inSeg = false;
          if (y - startY >= minLineLengthPx) {
            edges.push({ x1: x, y1: startY, x2: x, y2: y - 1 });
          }
        }
      }
    }
    if (inSeg && height - startY >= minLineLengthPx) {
      edges.push({ x1: x, y1: startY, x2: x, y2: height - 1 });
    }
  }

  // 3. Snap / Soldagem de Vértices (Vertex Weld) - Unir pontas a menos de 20px
  const weldRadius = 22;
  const allVertices: Array<{ x: number; y: number }> = [];
  edges.forEach((e) => {
    allVertices.push({ x: e.x1, y: e.y1 });
    allVertices.push({ x: e.x2, y: e.y2 });
  });

  const weldedMap = new Map<string, { x: number; y: number }>();
  allVertices.forEach((v) => {
    let found = false;
    for (const [, welded] of weldedMap) {
      if (Math.hypot(v.x - welded.x, v.y - welded.y) <= weldRadius) {
        v.x = welded.x;
        v.y = welded.y;
        found = true;
        break;
      }
    }
    if (!found) {
      weldedMap.set(`${v.x},${v.y}`, { x: v.x, y: v.y });
    }
  });

  edges.forEach((e) => {
    for (const [, welded] of weldedMap) {
      if (Math.hypot(e.x1 - welded.x, e.y1 - welded.y) <= weldRadius) {
        e.x1 = welded.x;
        e.y1 = welded.y;
        break;
      }
    }
    for (const [, welded] of weldedMap) {
      if (Math.hypot(e.x2 - welded.x, e.y2 - welded.y) <= weldRadius) {
        e.x2 = welded.x;
        e.y2 = welded.y;
        break;
      }
    }
  });

  // 4. Construção de Cadeias Contínuas (Chains) por Travessia de Grafo
  const adjacency = new Map<string, Array<{ key: string; p: Point2D }>>();
  const graphEdges: GraphEdge[] = [];

  const getVertexKey = (px: number, py: number) => {
    const wx = parseFloat((px * meterScale - originX).toFixed(2));
    const wy = parseFloat((py * meterScale - originY).toFixed(2));
    return `${wx},${wy}`;
  };

  edges.forEach((e) => {
    const k1 = getVertexKey(e.x1, e.y1);
    const k2 = getVertexKey(e.x2, e.y2);
    if (k1 !== k2) {
      const p1: Point2D = {
        x: parseFloat((e.x1 * meterScale - originX).toFixed(2)),
        y: parseFloat((e.y1 * meterScale - originY).toFixed(2))
      };
      const p2: Point2D = {
        x: parseFloat((e.x2 * meterScale - originX).toFixed(2)),
        y: parseFloat((e.y2 * meterScale - originY).toFixed(2))
      };
      graphEdges.push({ from: k1, to: k2, p1, p2 });

      if (!adjacency.has(k1)) adjacency.set(k1, []);
      if (!adjacency.has(k2)) adjacency.set(k2, []);
      adjacency.get(k1)!.push({ key: k2, p: p2 });
      adjacency.get(k2)!.push({ key: k1, p: p1 });
    }
  });

  const chains: WallChain[] = [];

  graphEdges.forEach((edge) => {
    if (edge.visited) return;

    edge.visited = true;
    const chain: Point2D[] = [edge.p1, edge.p2];
    let currKey = edge.to;
    let prevKey = edge.from;

    let extending = true;
    while (extending) {
      extending = false;
      const neighbors = adjacency.get(currKey) || [];
      for (const n of neighbors) {
        if (n.key !== prevKey) {
          const matchEdge = graphEdges.find(
            (ge) =>
              !ge.visited &&
              ((ge.from === currKey && ge.to === n.key) || (ge.from === n.key && ge.to === currKey))
          );

          if (matchEdge) {
            matchEdge.visited = true;
            chain.push(n.p);
            prevKey = currKey;
            currKey = n.key;
            extending = true;
            break;
          }
        }
      }
    }

    if (chain.length >= 2) {
      const len = Math.hypot(chain[chain.length - 1].x - chain[0].x, chain[chain.length - 1].y - chain[0].y);
      if (chain.length > 2 || len >= 0.6) {
        chains.push(chain);
      }
    }
  });

  return chains;
}

/**
 * Converts a floor plan sketch image (File or HTMLImageElement or DataURL) into clean 3D CAD Wall Chains
 */
export async function vectorizeSketchImage(
  imageSource: File | HTMLImageElement | string,
  options: VectorizerOptions
): Promise<VectorizerResult> {
  const { threshold = 128, minLineLengthPx = 20, targetWidthMeters = 12, invertColors = false } = options;

  let img: HTMLImageElement;
  if (typeof imageSource === 'string') {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSource;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
  } else if (imageSource instanceof File) {
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.readAsDataURL(imageSource);
    });
    img = new Image();
    img.src = dataUrl;
    await new Promise((resolve) => {
      img.onload = resolve;
    });
  } else {
    img = imageSource;
  }

  const width = img.naturalWidth || img.width || 800;
  const height = img.naturalHeight || img.height || 600;

  // Offscreen canvas for pixel processing
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 1. Binarização por Limiar (Threshold)
  let rawGrid: boolean[][] = Array.from({ length: height }, () => new Array(width).fill(false));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;

      const isWallPixel = invertColors ? gray > threshold : gray < threshold;
      rawGrid[y][x] = isWallPixel;
    }
  }

  // 1. Fechamento Morfológico (Dilatação + Erosão para preencher frestas e trincas)
  const closedGrid = applyMorphologicalClosing(rawGrid, width, height);

  // 2. Esqueletização (Zhang-Suen Thinning para extrair eixo central de linha única)
  const skeletonGrid = applyZhangSuenThinning(closedGrid, width, height);

  // Update binarized canvas image preview
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isWall = skeletonGrid[y][x] || closedGrid[y][x];
      const val = isWall ? 0 : 255;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const binarizedDataUrl = canvas.toDataURL('image/png');

  // 3. Soldagem de Vértices & 4. Construção de Cadeias Contínuas (Chains)
  const chains = extractChainsFromSkeleton(skeletonGrid, width, height, targetWidthMeters, minLineLengthPx);

  return {
    chains,
    binarizedDataUrl,
    detectedLineCount: chains.length
  };
}
