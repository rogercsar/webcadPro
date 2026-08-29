import React, { useRef, useEffect, useState } from 'react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { CommandLineBar } from './CommandLineBar';
import { LayoutTabs } from './LayoutTabs';
import { SheetManagerModal } from './SheetManagerModal';
import { plotSheetToPDF } from '../engine/pdfExporter';
import { SheetLayout } from '../lib/types';

interface Canvas2DProps {
  engineRef: React.MutableRefObject<CadCanvasEngine | null>;
  onStateChange: () => void;
  initialProjectData?: any;
}

export const Canvas2D: React.FC<Canvas2DProps> = ({ engineRef, onStateChange, initialProjectData }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isSheetManagerOpen, setIsSheetManagerOpen] = useState(false);
  const [selectedSheetForManager, setSelectedSheetForManager] = useState<SheetLayout | undefined>(undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
      if (engineRef.current) {
        engineRef.current.render();
      }
    };

    const engine = new CadCanvasEngine(canvas, onStateChange);
    engineRef.current = engine;

    if (initialProjectData && Object.keys(initialProjectData).length > 0) {
      engine.loadProjectData(initialProjectData);
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // ResizeObserver to detect layout changes (e.g. sidebar toggle)
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Non-passive wheel event listener to fix browser preventDefault warning
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (engineRef.current) {
        engineRef.current.handleWheel(e);
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });

    // Bind global keyboard shortcuts (ESC, Delete, Arrows, R, B, Ctrl+C, Ctrl+V, Ctrl+Z, Ctrl+S)
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (engineRef.current) {
        engineRef.current.handleKeyDown(e);
      }
    };

    const handleGlobalKeyUp = (e: KeyboardEvent) => {
      if (engineRef.current) {
        engineRef.current.handleKeyUp(e);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('keyup', handleGlobalKeyUp);

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('keyup', handleGlobalKeyUp);
    };
  }, []);

  useEffect(() => {
    if (engineRef.current && initialProjectData && Object.keys(initialProjectData).length > 0) {
      engineRef.current.loadProjectData(initialProjectData);
    }
  }, [initialProjectData]);

  const handleOpenSheetManager = (sheet?: SheetLayout) => {
    setSelectedSheetForManager(sheet);
    setIsSheetManagerOpen(true);
  };

  const handlePlotPDF = (sheet: SheetLayout) => {
    if (!engineRef.current) return;
    const data = {
      chains: engineRef.current.chains,
      chainProperties: engineRef.current.chainProperties,
      lines: engineRef.current.lines,
      polylines: engineRef.current.polylines,
      circles: engineRef.current.circles,
      arcs: engineRef.current.arcs,
      hatches: engineRef.current.hatches,
      dimensions: engineRef.current.dimensions,
      annotations: engineRef.current.annotations
    };
    plotSheetToPDF(sheet, data);
  };

  return (
    <div className="flex-1 h-full w-full flex flex-col relative overflow-hidden bg-zinc-950">
      {/* Canvas Drawing Area */}
      <div className="flex-1 relative overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => engineRef.current?.handleMouseDown(e.nativeEvent)}
          onMouseMove={(e) => engineRef.current?.handleMouseMove(e.nativeEvent)}
          onMouseUp={() => engineRef.current?.handleMouseUp()}
          onDoubleClick={() => engineRef.current?.handleDoubleClick()}
          onContextMenu={(e) => e.preventDefault()}
          className="w-full h-full cursor-crosshair block"
        />

        {/* Space Indicator Overlay */}
        <div className="absolute top-3 left-3 bg-zinc-900/80 border border-zinc-800 backdrop-blur px-2.5 py-1 rounded text-[11px] font-mono pointer-events-none select-none flex items-center gap-2 text-zinc-300">
          <div
            className={`w-2 h-2 rounded-full ${
              engineRef.current?.state.activeSpace === 'PAPER' ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
          />
          <span>
            {engineRef.current?.state.activeSpace === 'PAPER'
              ? `Espaço do Papel: ${engineRef.current?.getActiveSheet()?.name || 'Prancha'}`
              : 'Espaço do Modelo (Model Space 1:1)'}
          </span>
        </div>
      </div>

      {/* AutoCAD Bottom Command Line Bar */}
      <CommandLineBar engine={engineRef.current} />

      {/* Bottom Layout / Pranchas Switcher Tabs */}
      <LayoutTabs
        engine={engineRef.current}
        onOpenSheetManager={handleOpenSheetManager}
        onPlotSheetPDF={handlePlotPDF}
      />

      {/* Sheet Manager & Title Block Modal */}
      <SheetManagerModal
        isOpen={isSheetManagerOpen}
        onClose={() => setIsSheetManagerOpen(false)}
        engine={engineRef.current}
        sheet={selectedSheetForManager}
        onPlotPDF={handlePlotPDF}
      />
    </div>
  );
};
