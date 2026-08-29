import React from 'react';
import { Layout, Plus, Settings2, Trash2, Printer, Eye, Maximize2 } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { SheetLayout } from '../lib/types';

interface LayoutTabsProps {
  engine: CadCanvasEngine | null;
  onOpenSheetManager: (sheet?: SheetLayout) => void;
  onPlotSheetPDF: (sheet: SheetLayout) => void;
}

export const LayoutTabs: React.FC<LayoutTabsProps> = ({
  engine,
  onOpenSheetManager,
  onPlotSheetPDF
}) => {
  if (!engine) return null;

  const isModelActive = engine.state.activeSpace === 'MODEL';
  const activeSheetId = engine.state.activeSheetId;
  const sheets = engine.sheetLayouts;

  return (
    <div className="flex items-center gap-1 bg-zinc-950 px-2 py-1 border-t border-zinc-800 text-xs font-sans select-none overflow-x-auto">
      {/* Model Space Tab */}
      <button
        onClick={() => engine.setSpace('MODEL')}
        className={`flex items-center gap-1.5 px-3 py-1 rounded transition-all font-medium ${
          isModelActive
            ? 'bg-zinc-800 text-cyan-400 border border-zinc-700 shadow-sm font-semibold'
            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
        }`}
      >
        <div className={`w-2 h-2 rounded-full ${isModelActive ? 'bg-cyan-400' : 'bg-zinc-600'}`} />
        <span>Model (Espaço do Modelo)</span>
      </button>

      <div className="h-4 w-px bg-zinc-800 mx-1" />

      {/* Sheet / Layout Tabs */}
      {sheets.map((sheet, index) => {
        const isActive = !isModelActive && activeSheetId === sheet.id;
        return (
          <div
            key={sheet.id}
            className={`group flex items-center gap-1.5 px-3 py-1 rounded transition-all border ${
              isActive
                ? 'bg-zinc-900 text-amber-400 border-zinc-700 font-semibold shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border-transparent'
            }`}
          >
            <button
              onClick={() => engine.setSpace('PAPER', sheet.id)}
              className="flex items-center gap-1.5 focus:outline-none"
            >
              <Layout className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-zinc-500'}`} />
              <span>{sheet.name}</span>
              <span className="text-[10px] px-1 py-0.2 bg-zinc-950/80 rounded text-zinc-400 border border-zinc-800">
                {sheet.size}
              </span>
            </button>

            {/* Quick Actions for active sheet */}
            <div className="flex items-center gap-0.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSheetManager(sheet);
                }}
                className="p-1 text-zinc-400 hover:text-cyan-400 hover:bg-zinc-800 rounded"
                title="Configurações da Prancha e Selo ABNT"
              >
                <Settings2 className="w-3 h-3" />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPlotSheetPDF(sheet);
                }}
                className="p-1 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded"
                title="Plotar Prancha em PDF (Escala Real 1:1)"
              >
                <Printer className="w-3 h-3" />
              </button>

              {sheets.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engine.removeSheet(sheet.id);
                  }}
                  className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded"
                  title="Excluir Prancha"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* New Sheet Button */}
      <button
        onClick={() => engine.addSheet()}
        className="flex items-center gap-1 px-2.5 py-1 text-zinc-400 hover:text-cyan-400 hover:bg-zinc-900 rounded border border-dashed border-zinc-800 hover:border-cyan-500/50 transition-all text-[11px]"
        title="Criar nova prancha de desenho (A0, A1, A2, A3, A4)"
      >
        <Plus className="w-3 h-3" />
        <span>Nova Prancha</span>
      </button>
    </div>
  );
};
