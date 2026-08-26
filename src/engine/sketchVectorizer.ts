import { Point2D, WallChain } from '../lib/types';

export interface VectorizerOptions {
  threshold: number; // 0 - 255 (default ~128)
  minLineLengthPx: number; // minimum line length in pixels (default 25)
  targetWidthMeters: number; // total width scale in meters (default 12)
  invertColors?: boolean; // if sketch has white lines on dark background
}

export interface VectorizerResult {
  chains: WallChain[];
  binarizedDataUrl: string;
  detectedLineCount: number;
}

interface RawSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isVertical: boolean;
}

/**
 * Converts a floor plan sketch image (File or HTMLImageElement or DataURL) into clean 3D CAD Wall Chains
 */
export async function vectorizeSketchImage(
  imageSource: File | HTMLImageElement | string,
  options: VectorizerOptions
): Promise<VectorizerResult> {
  const { threshold = 128, minLineLengthPx = 25, targetWidthMeters = 12, invertColors = false } = options;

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

  // 1. Grayscale & Threshold Binarization
  const binaryGrid: boolean[][] = Array.from({ length: height }, () => new Array(width).fill(false));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;

      const isWallPixel = invertColors ? gray > threshold : gray < threshold;
      binaryGrid[y][x] = isWallPixel;

      const val = isWallPixel ? 0 : 255;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const binarizedDataUrl = canvas.toDataURL('image/png');

  // 2. Connected Component Bounding Box Region Clustering (Wall Centerlines)
  const visited: boolean[][] = Array.from({ length: height }, () => new Array(width).fill(false));
  const rawSegments: RawSegment[] = [];

  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      if (binaryGrid[y][x] && !visited[y][x]) {
        // Flood fill / BFS to find contiguous wall region
        let minX = x, maxX = x, minY = y, maxY = y;
        let pixelCount = 0;
        const queue: Array<[number, number]> = [[x, y]];
        visited[y][x] = true;

        while (queue.length > 0) {
          const [cx, cy] = queue.pop()!;
          pixelCount++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          // 4-neighbor expansion
          const neighbors = [
            [cx + 3, cy],
            [cx - 3, cy],
            [cx, cy + 3],
            [cx, cy - 3]
          ];

          for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              if (binaryGrid[ny][nx] && !visited[ny][nx]) {
                visited[ny][nx] = true;
                queue.push([nx, ny]);
              }
            }
          }
        }

        const w = maxX - minX;
        const h = maxY - minY;

        // Filter out small noise dots or tiny symbols
        if (pixelCount >= 10 && (w >= minLineLengthPx || h >= minLineLengthPx)) {
          if (w >= h) {
            // Horizontal Wall Segment
            const centerY = Math.round((minY + maxY) / 2);
            rawSegments.push({
              x1: minX,
              y1: centerY,
              x2: maxX,
              y2: centerY,
              isVertical: false
            });
          } else {
            // Vertical Wall Segment
            const centerX = Math.round((minX + maxX) / 2);
            rawSegments.push({
              x1: centerX,
              y1: minY,
              x2: centerX,
              y2: maxY,
              isVertical: true
            });
          }
        }
      }
    }
  }

  // 3. Collinear Line Segment Fusion (Merge overlapping segments along X or Y)
  const mergedSegments: RawSegment[] = [];
  const ySnapTol = 15; // pixels
  const xSnapTol = 15; // pixels

  // Merge Horizontal Segments
  const horizSegs = rawSegments.filter((s) => !s.isVertical);
  horizSegs.sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1);

  horizSegs.forEach((seg) => {
    let merged = false;
    for (const existing of mergedSegments) {
      if (!existing.isVertical && Math.abs(existing.y1 - seg.y1) <= ySnapTol) {
        // Check X overlap or adjacency
        if (seg.x1 <= existing.x2 + 25 && seg.x2 >= existing.x1 - 25) {
          existing.x1 = Math.min(existing.x1, seg.x1);
          existing.x2 = Math.max(existing.x2, seg.x2);
          existing.y1 = Math.round((existing.y1 + seg.y1) / 2);
          existing.y2 = existing.y1;
          merged = true;
          break;
        }
      }
    }
    if (!merged) {
      mergedSegments.push({ ...seg });
    }
  });

  // Merge Vertical Segments
  const vertSegs = rawSegments.filter((s) => s.isVertical);
  vertSegs.sort((a, b) => a.x1 - b.x1 || a.y1 - b.y1);

  vertSegs.forEach((seg) => {
    let merged = false;
    for (const existing of mergedSegments) {
      if (existing.isVertical && Math.abs(existing.x1 - seg.x1) <= xSnapTol) {
        // Check Y overlap or adjacency
        if (seg.y1 <= existing.y2 + 25 && seg.y2 >= existing.y1 - 25) {
          existing.y1 = Math.min(existing.y1, seg.y1);
          existing.y2 = Math.max(existing.y2, seg.y2);
          existing.x1 = Math.round((existing.x1 + seg.x1) / 2);
          existing.x2 = existing.x1;
          merged = true;
          break;
        }
      }
    }
    if (!merged) {
      mergedSegments.push({ ...seg });
    }
  });

  // 4. Snap Junction Corner Endpoints to Form Continuous Architectural Quinas
  const cornerSnapDistance = 25; // pixels
  mergedSegments.forEach((seg1) => {
    mergedSegments.forEach((seg2) => {
      if (seg1 === seg2) return;

      // Check endpoints proximity and snap
      const pts1 = [
        { x: seg1.x1, y: seg1.y1, setX: (v: number) => (seg1.x1 = v), setY: (v: number) => (seg1.y1 = v) },
        { x: seg1.x2, y: seg1.y2, setX: (v: number) => (seg1.x2 = v), setY: (v: number) => (seg1.y2 = v) }
      ];
      const pts2 = [
        { x: seg2.x1, y: seg2.y1, setX: (v: number) => (seg2.x1 = v), setY: (v: number) => (seg2.y1 = v) },
        { x: seg2.x2, y: seg2.y2, setX: (v: number) => (seg2.x2 = v), setY: (v: number) => (seg2.y2 = v) }
      ];

      for (const p1 of pts1) {
        for (const p2 of pts2) {
          if (Math.hypot(p1.x - p2.x, p1.y - p2.y) <= cornerSnapDistance) {
            const avgX = Math.round((p1.x + p2.x) / 2);
            const avgY = Math.round((p1.y + p2.y) / 2);
            p1.setX(avgX);
            p1.setY(avgY);
            p2.setX(avgX);
            p2.setY(avgY);
          }
        }
      }
    });
  });

  // 5. Convert Pixel Coordinates to Meter World Coordinates
  const meterScale = targetWidthMeters / width;
  const originX = (width * meterScale) / 2;
  const originY = (height * meterScale) / 2;

  const finalChains: WallChain[] = [];

  mergedSegments.forEach((seg) => {
    const wx1 = parseFloat((seg.x1 * meterScale - originX).toFixed(2));
    const wy1 = parseFloat((seg.y1 * meterScale - originY).toFixed(2));
    const wx2 = parseFloat((seg.x2 * meterScale - originX).toFixed(2));
    const wy2 = parseFloat((seg.y2 * meterScale - originY).toFixed(2));

    const length = Math.hypot(wx2 - wx1, wy2 - wy1);
    if (length >= 0.8) {
      finalChains.push([
        { x: wx1, y: wy1 },
        { x: wx2, y: wy2 }
      ]);
    }
  });

  return {
    chains: finalChains,
    binarizedDataUrl,
    detectedLineCount: finalChains.length
  };
}
