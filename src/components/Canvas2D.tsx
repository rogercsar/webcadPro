import React, { useRef, useEffect } from 'react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';

interface Canvas2DProps {
  engineRef: React.MutableRefObject<CadCanvasEngine | null>;
  onStateChange: () => void;
}

export const Canvas2D: React.FC<Canvas2DProps> = ({ engineRef, onStateChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    window.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, []);

  return (
    <div className="flex-1 h-full w-full relative overflow-hidden bg-zinc-950">
      <canvas
        ref={canvasRef}
        onMouseDown={(e) => engineRef.current?.handleMouseDown(e.nativeEvent)}
        onMouseMove={(e) => engineRef.current?.handleMouseMove(e.nativeEvent)}
        onMouseUp={() => engineRef.current?.handleMouseUp()}
        onDoubleClick={() => engineRef.current?.handleDoubleClick()}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full cursor-crosshair block"
      />
      <div className="absolute bottom-3 left-3 bg-zinc-900/90 border border-zinc-800 backdrop-blur px-3 py-1.5 rounded text-[11px] text-zinc-400 font-mono pointer-events-none select-none">
        ESC: Cancelar Ferramenta • Mover: Botão Meio • Zoom: Roda Mouse • Girar: R • Deletar: Delete • Teclas de Setas: Mover
      </div>
    </div>
  );
};
