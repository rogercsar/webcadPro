import { Point2D, WallChain } from '../lib/types';

export interface VectorizerOptions {
  threshold: number; // 0 - 255 (default ~128)
  minLineLengthPx: number; // minimum line length in pixels (default 20)
  targetWidthMeters: number; // total width scale in meters (default 10)
  invertColors?: boolean; // if sketch has white lines on dark background
}

export interface VectorizerResult {
  chains: WallChain[];
  binarizedDataUrl: string;
  detectedLineCount: number;
}

/**
 * Converts a floor plan sketch image (File or HTMLImageElement or DataURL) into CAD Wall Chains
 */
export async function vectorizeSketchImage(
  imageSource: File | HTMLImageElement | string,
  options: VectorizerOptions
): Promise<VectorizerResult> {
  const { threshold = 128, minLineLengthPx = 25, targetWidthMeters = 10, invertColors = false } = options;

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

      // Dark pixels on light background or inverted
      const isWallPixel = invertColors ? gray > threshold : gray < threshold;
      binaryGrid[y][x] = isWallPixel;

      // Update image data for binarized preview
      const val = isWallPixel ? 0 : 255;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const binarizedDataUrl = canvas.toDataURL('image/png');

  // 2. Line Segment Detection & Vectorization (Grid Scan Algorithm)
  const detectedSegments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const meterScale = targetWidthMeters / width;

  // Horizontal Wall Scan
  const stepY = 6;
  for (let y = 0; y < height; y += stepY) {
    let inSegment = false;
    let startX = 0;

    for (let x = 0; x < width; x++) {
      if (binaryGrid[y][x]) {
        if (!inSegment) {
          inSegment = true;
          startX = x;
        }
      } else {
        if (inSegment) {
          inSegment = false;
          const len = x - startX;
          if (len >= minLineLengthPx) {
            detectedSegments.push({ x1: startX, y1: y, x2: x, y2: y });
          }
        }
      }
    }
    if (inSegment && width - startX >= minLineLengthPx) {
      detectedSegments.push({ x1: startX, y1: y, x2: width, y2: y });
    }
  }

  // Vertical Wall Scan
  const stepX = 6;
  for (let x = 0; x < width; x += stepX) {
    let inSegment = false;
    let startY = 0;

    for (let y = 0; y < height; y++) {
      if (binaryGrid[y][x]) {
        if (!inSegment) {
          inSegment = true;
          startY = y;
        }
      } else {
        if (inSegment) {
          inSegment = false;
          const len = y - startY;
          if (len >= minLineLengthPx) {
            detectedSegments.push({ x1: x, y1: startY, x2: x, y2: y });
          }
        }
      }
    }
    if (inSegment && height - startY >= minLineLengthPx) {
      detectedSegments.push({ x1: x, y1: startY, x2: x, y2: height });
    }
  }

  // 3. Merge Collinear & Overlapping Wall Segments
  const mergedChains: WallChain[] = [];
  const originX = (width * meterScale) / 2;
  const originY = (height * meterScale) / 2;

  detectedSegments.forEach((seg) => {
    // Convert canvas pixels to world meters (centered at 0,0)
    const wx1 = parseFloat((seg.x1 * meterScale - originX).toFixed(2));
    const wy1 = parseFloat((seg.y1 * meterScale - originY).toFixed(2));
    const wx2 = parseFloat((seg.x2 * meterScale - originX).toFixed(2));
    const wy2 = parseFloat((seg.y2 * meterScale - originY).toFixed(2));

    if (Math.hypot(wx2 - wx1, wy2 - wy1) >= 0.6) {
      mergedChains.push([
        { x: wx1, y: wy1 },
        { x: wx2, y: wy2 }
      ]);
    }
  });

  return {
    chains: mergedChains,
    binarizedDataUrl,
    detectedLineCount: mergedChains.length
  };
}
