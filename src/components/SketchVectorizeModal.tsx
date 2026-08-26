import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Wand2, Sliders, Check, Layers, RefreshCw, Eye } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { vectorizeSketchImage, VectorizerResult } from '../engine/sketchVectorizer';

interface SketchVectorizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
}

export const SketchVectorizeModal: React.FC<SketchVectorizeModalProps> = ({
  isOpen,
  onClose,
  engine
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(128);
  const [minLineLength, setMinLineLength] = useState(25);
  const [targetWidthMeters, setTargetWidthMeters] = useState(12);
  const [invertColors, setInvertColors] = useState(false);
  const [clearExisting, setClearExisting] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [vectorResult, setVectorResult] = useState<VectorizerResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setImagePreviewUrl(url);
    }
  };

  // Run vectorizer algorithm whenever image or parameters change
  useEffect(() => {
    if (!imagePreviewUrl) return;

    let isMounted = true;
    setIsProcessing(true);

    vectorizeSketchImage(imagePreviewUrl, {
      threshold,
      minLineLengthPx: minLineLength,
      targetWidthMeters,
      invertColors
    })
      .then((res) => {
        if (!isMounted) return;
        setVectorResult(res);
        setIsProcessing(false);
      })
      .catch((err) => {
        console.error('Erro na vetorização:', err);
        setIsProcessing(false);
      });

    return () => {
      isMounted = false;
    };
  }, [imagePreviewUrl, threshold, minLineLength, targetWidthMeters, invertColors]);

  // Draw overlay preview on canvas
  useEffect(() => {
    if (!vectorResult || !previewCanvasRef.current || !imagePreviewUrl) return;

    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = imagePreviewUrl;
    img.onload = () => {
      canvas.width = img.naturalWidth || 600;
      canvas.height = img.naturalHeight || 400;

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Draw semi-transparent binarized mask
      const binImg = new Image();
      binImg.src = vectorResult.binarizedDataUrl;
      binImg.onload = () => {
        ctx.globalAlpha = 0.4;
        ctx.drawImage(binImg, 0, 0);
        ctx.globalAlpha = 1.0;

        // Draw detected vector wall lines in bright cyan
        const meterScale = targetWidthMeters / canvas.width;
        const originX = (canvas.width * meterScale) / 2;
        const originY = (canvas.height * meterScale) / 2;

        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        vectorResult.chains.forEach((chain) => {
          if (chain.length < 2) return;
          const p1 = chain[0];
          const p2 = chain[1];

          const px1 = (p1.x + originX) / meterScale;
          const py1 = (p1.y + originY) / meterScale;
          const px2 = (p2.x + originX) / meterScale;
          const py2 = (p2.y + originY) / meterScale;

          ctx.beginPath();
          ctx.moveTo(px1, py1);
          ctx.lineTo(px2, py2);
          ctx.stroke();

          // Anchor points
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px1 - 3, py1 - 3, 6, 6);
          ctx.fillRect(px2 - 3, py2 - 3, 6, 6);
        });
      };
    };
  }, [vectorResult, imagePreviewUrl, targetWidthMeters]);

  const handleInjectWalls = () => {
    if (!engine || !vectorResult || vectorResult.chains.length === 0) return;

    engine.injectVectorizedChains(vectorResult.chains, clearExisting);
    setNotice(`${vectorResult.chains.length} paredes geradas automaticamente do esboço!`);

    setTimeout(() => {
      setNotice(null);
      onClose();
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col text-xs text-zinc-200 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-5 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-purple-400">
            <Wand2 className="w-4 h-4 text-purple-400" />
            <span>Vetorizar Esboço 2D / Planta Baixa AI (Image to 3D Walls)</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notice Toast */}
        {notice && (
          <div className="m-3 p-2.5 bg-purple-950/80 border border-purple-800 text-purple-300 rounded font-semibold flex items-center gap-2 animate-pulse text-[11px]">
            <Check className="w-4 h-4 text-purple-400" />
            <span>{notice}</span>
          </div>
        )}

        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
          {/* Controls Panel */}
          <div className="p-4 bg-zinc-950/60 border-r border-zinc-800 flex flex-col gap-4 overflow-y-auto">
            {/* Upload Button */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                1. Upload da Imagem do Esboço
              </label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 bg-purple-950/70 hover:bg-purple-900 border border-purple-800 hover:border-purple-500 rounded flex items-center justify-center gap-2 text-purple-300 font-semibold transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-purple-400" />
                <span>{selectedFile ? selectedFile.name : 'Selecionar Imagem de Esboço'}</span>
              </button>
            </div>

            {/* Threshold Binarization Slider */}
            <div className="flex flex-col gap-1.5 border-t border-zinc-800 pt-3">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-300 font-medium">Sensibilidade de Parede (Threshold)</span>
                <span className="text-purple-400 font-mono font-bold">{threshold}</span>
              </div>
              <input
                type="range"
                min="30"
                max="220"
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            {/* Target Scale in Meters */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-400 font-medium">Largura Total da Imagem (Metros)</label>
              <input
                type="number"
                step="0.5"
                min="2"
                max="100"
                value={targetWidthMeters}
                onChange={(e) => setTargetWidthMeters(parseFloat(e.target.value) || 10)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 font-mono"
              />
            </div>

            {/* Minimum Line Length */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-300 font-medium">Filtro de Ruído (Tam. Mín. Linha)</span>
                <span className="text-purple-400 font-mono font-bold">{minLineLength}px</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={minLineLength}
                onChange={(e) => setMinLineLength(parseInt(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            {/* Invert Colors Toggle */}
            <label className="flex items-center gap-2 cursor-pointer text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={invertColors}
                onChange={(e) => setInvertColors(e.target.checked)}
                className="accent-purple-500"
              />
              <span>Inverter Cores (Linhas Claras em Fundo Escuro)</span>
            </label>

            {/* Replace or Append */}
            <label className="flex items-center gap-2 cursor-pointer text-[11px] text-zinc-300 border-t border-zinc-800 pt-3">
              <input
                type="checkbox"
                checked={clearExisting}
                onChange={(e) => setClearExisting(e.target.checked)}
                className="accent-purple-500"
              />
              <span>Substituir Paredes Existentes</span>
            </label>

            {/* Summary Stats */}
            {vectorResult && (
              <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded text-[11px] flex flex-col gap-1 mt-auto">
                <span className="text-purple-400 font-bold">Paredes Detectadas: {vectorResult.detectedLineCount}</span>
                <span className="text-zinc-400">Escala: {targetWidthMeters}m de largura</span>
              </div>
            )}
          </div>

          {/* Interactive Preview Canvas */}
          <div className="md:col-span-2 p-4 bg-zinc-950 flex flex-col items-center justify-center relative overflow-hidden">
            {!imagePreviewUrl ? (
              <div className="p-8 text-center text-zinc-500 flex flex-col items-center gap-2">
                <Wand2 className="w-10 h-10 text-purple-400 opacity-40 animate-bounce" />
                <span className="font-semibold text-zinc-400">Faça o upload de uma imagem ou foto de esboço de planta baixa.</span>
                <span className="text-[10px]">O algoritmo irá analisar os traços de tinta/lápis e converter automaticamente em paredes CAD 3D!</span>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center overflow-auto max-h-[60vh]">
                {isProcessing && (
                  <div className="absolute top-4 right-4 bg-purple-950/90 border border-purple-800 text-purple-300 px-3 py-1 rounded font-semibold text-[10px] flex items-center gap-1.5 animate-pulse z-10">
                    <RefreshCw className="w-3 h-3 animate-spin text-purple-400" />
                    <span>Processando pixels...</span>
                  </div>
                )}
                <canvas ref={previewCanvasRef} className="max-w-full max-h-full rounded border border-zinc-800 shadow-xl object-contain" />
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 hover:bg-zinc-800 text-zinc-300 rounded font-medium transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!vectorResult || vectorResult.chains.length === 0}
            onClick={handleInjectWalls}
            className="px-6 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold rounded shadow-lg shadow-purple-950 transition-colors flex items-center gap-2"
          >
            <Wand2 className="w-4 h-4 text-white" />
            <span>Converter Esboço em Paredes 3D</span>
          </button>
        </div>
      </div>
    </div>
  );
};
