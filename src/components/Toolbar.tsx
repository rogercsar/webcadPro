import React, { useState, useRef } from 'react';
import {
  Undo,
  Redo,
  ChevronRight,
  Move,
  Grid,
  Type,
  Trash2,
  Sparkles,
  Download,
  Printer,
  Save,
  FolderOpen,
  FileCode,
  Box,
  Eye,
  HelpCircle,
  Scissors,
  Ruler,
  RotateCw,
  Layers,
  FileText,
  Activity,
  ShieldAlert,
  Upload,
  Layout,
  Plus,
  PenTool,
  Circle as CircleIcon,
  Square,
  Maximize2,
  Compass,
  FileSpreadsheet
} from 'lucide-react';
import { ToolType } from '../lib/types';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { exportProjectToPDF, plotSheetToPDF } from '../engine/pdfExporter';

interface ToolbarProps {
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave?: () => void;
  onOpen3D: () => void;
  onExportGLB: () => void;
  onOpenBimReport: () => void;
  onOpenZoning: () => void;
  onOpenHelp: () => void;
  onOpenAi: () => void;
  onOpenVectorizeSketch?: () => void;
  onOpenSheetManager?: () => void;
  onClear: () => void;
  onToggleLibrary?: () => void;
  engine: CadCanvasEngine | null;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  currentTool,
  onSelectTool,
  onUndo,
  onRedo,
  onSave,
  onOpen3D,
  onExportGLB,
  onOpenBimReport,
  onOpenZoning,
  onOpenHelp,
  onOpenAi,
  onOpenVectorizeSketch,
  onOpenSheetManager,
  onClear,
  onToggleLibrary,
  engine
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isAlignSubmenuOpen, setIsAlignSubmenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleMenu = (menuName: string) => {
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.toolbar-container')) {
        setActiveMenu(null);
        setIsAlignSubmenuOpen(false);
      }
    };
    if (activeMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [activeMenu]);

  const handleSave = () => {
    if (onSave) {
      onSave();
      setActiveMenu(null);
      return;
    }
    if (!engine) return;
    const projectData = {
      chains: engine.chains,
      chainProperties: engine.chainProperties,
      hostedObjs: engine.hostedObjs,
      floors: engine.floors,
      items: engine.items,
      wiresPipes: engine.wiresPipes,
      lines: engine.lines,
      polylines: engine.polylines,
      circles: engine.circles,
      arcs: engine.arcs,
      hatches: engine.hatches,
      dimensions: engine.dimensions,
      annotations: engine.annotations,
      sheetLayouts: engine.sheetLayouts
    };
    const jsonStr = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `webcad_projeto_${Date.now()}.json`;
    link.click();
    setActiveMenu(null);
  };

  const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !engine) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        engine.loadProjectData(parsed);
      } catch (err) {
        if (engine?.onAlertRequest) {
          engine.onAlertRequest('Erro de Projeto', 'Não foi possível carregar o arquivo de projeto selecionado.');
        }
      }
    };
    reader.readAsText(file);
    setActiveMenu(null);
  };

  const handleExportDXF = () => {
    if (!engine) return;
    const dxfData = engine.exportDXF();
    const blob = new Blob([dxfData], { type: 'application/dxf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `webcad_projeto_${Date.now()}.dxf`;
    link.click();
    setActiveMenu(null);
  };

  const handleExportPDF = () => {
    if (!engine) return;
    const data = {
      chains: engine.chains,
      chainProperties: engine.chainProperties,
      hostedObjs: engine.hostedObjs,
      floors: engine.floors,
      items: engine.items,
      wiresPipes: engine.wiresPipes
    };
    exportProjectToPDF(data, 'Projeto WebCAD');
    setActiveMenu(null);
  };

  const handlePlotSheetPDF = () => {
    if (!engine) return;
    const sheet = engine.getActiveSheet();
    if (!sheet) return;
    const data = {
      chains: engine.chains,
      chainProperties: engine.chainProperties,
      lines: engine.lines,
      polylines: engine.polylines,
      circles: engine.circles,
      arcs: engine.arcs,
      hatches: engine.hatches,
      dimensions: engine.dimensions,
      annotations: engine.annotations
    };
    plotSheetToPDF(sheet, data);
    setActiveMenu(null);
  };

  return (
    <div className="toolbar-container h-10 bg-zinc-900 border-b border-zinc-800 px-3 flex items-center justify-between text-xs select-none z-20">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleOpenFile}
        accept=".json"
        className="hidden"
      />

      <div className="flex items-center gap-1">
        {/* Quick History Actions */}
        <button
          onClick={onUndo}
          title="Desfazer (Ctrl+Z)"
          className="p-1.5 hover:bg-zinc-800 rounded text-zinc-300 transition-colors"
        >
          <Undo className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          title="Refazer (Ctrl+Y)"
          className="p-1.5 hover:bg-zinc-800 rounded text-zinc-300 transition-colors"
        >
          <Redo className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-zinc-800 mx-1" />

        {/* 1. Menu Arquivo */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('arquivo')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'arquivo' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Arquivo
          </button>
          {activeMenu === 'arquivo' && (
            <div className="absolute top-full left-0 mt-1 w-52 glass-dropdown rounded-lg shadow-2xl py-1 z-50 divide-y divide-zinc-800">
              <div className="py-1">
                <button
                  onClick={handleSave}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5 text-cyan-400" /> Salvar Projeto (.json)
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" /> Abrir / Importar
                </button>
              </div>

              <div className="py-1">
                <button
                  onClick={handleExportDXF}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-indigo-300 flex items-center gap-2 font-medium"
                >
                  <FileCode className="w-3.5 h-3.5 text-indigo-400" /> Exportar AutoCAD (.DXF)
                </button>
                <button
                  onClick={handlePlotSheetPDF}
                  className="w-full text-left px-3 py-1.5 hover:bg-amber-500/20 text-amber-300 flex items-center gap-2 font-medium"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" /> Plotar Prancha PDF (1:1)
                </button>
                <button
                  onClick={handleExportPDF}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-zinc-400" /> Relatório Técnico PDF
                </button>
                <button
                  onClick={() => { onExportGLB(); setActiveMenu(null); }}
                  className="w-full text-left px-3 py-1.5 hover:bg-emerald-600/30 text-emerald-300 flex items-center gap-2 font-medium"
                >
                  <Box className="w-3.5 h-3.5 text-emerald-400" /> Exportar 3D (GLB)
                </button>
              </div>

              <div className="py-1">
                <button
                  onClick={() => { onClear(); setActiveMenu(null); }}
                  className="w-full text-left px-3 py-1.5 hover:bg-red-600/20 text-red-400 flex items-center gap-2 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Limpar Projeto
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Menu Desenhar (AutoCAD 2D Draw) */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('desenhar')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'desenhar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Desenhar 2D
          </button>
          {activeMenu === 'desenhar' && (
            <div className="absolute top-full left-0 mt-1 w-56 glass-dropdown rounded-lg shadow-2xl py-1 z-50">
              <div className="px-3 py-1 text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                Geometria 2D (AutoCAD)
              </div>
              <button
                onClick={() => { onSelectTool('LINE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Linha (LINE)</span>
                <span className="text-[10px] text-zinc-500 font-mono">L</span>
              </button>
              <button
                onClick={() => { onSelectTool('POLYLINE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Polilinha (PLINE)</span>
                <span className="text-[10px] text-zinc-500 font-mono">PL</span>
              </button>
              <button
                onClick={() => { onSelectTool('RECTANGLE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Retângulo (RECTANG)</span>
                <span className="text-[10px] text-zinc-500 font-mono">REC</span>
              </button>
              <button
                onClick={() => { onSelectTool('CIRCLE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Círculo (CIRCLE)</span>
                <span className="text-[10px] text-zinc-500 font-mono">C</span>
              </button>
              <button
                onClick={() => { onSelectTool('ARC'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Arco 3 Pontos (ARC)</span>
                <span className="text-[10px] text-zinc-500 font-mono">A</span>
              </button>
              <button
                onClick={() => { onSelectTool('HATCH'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Hachura (HATCH)</span>
                <span className="text-[10px] text-zinc-500 font-mono">H</span>
              </button>

              <div className="h-px bg-zinc-800 my-1" />
              <div className="px-3 py-1 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                Arquitetura
              </div>
              <button
                onClick={() => { onSelectTool('WALL'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Parede / Alvenaria</span>
                <span className="text-[10px] text-zinc-500 font-mono">W</span>
              </button>
              <button
                onClick={() => { onSelectTool('DOOR'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Porta
              </button>
              <button
                onClick={() => { onSelectTool('WINDOW'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Janela
              </button>
              <button
                onClick={() => { onSelectTool('ROOF_CAIXOTE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Telhado Platibanda
              </button>
            </div>
          )}
        </div>

        {/* 3. Menu Modificar (AutoCAD 2D Modify) */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('modificar')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'modificar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Modificar
          </button>
          {activeMenu === 'modificar' && (
            <div className="absolute top-full left-0 mt-1 w-56 glass-dropdown rounded-lg shadow-2xl py-1 z-50">
              <button
                onClick={() => { onSelectTool('TRIM'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Aparar / Recorte (TRIM)</span>
                <span className="text-[10px] text-cyan-400 font-mono">TR</span>
              </button>
              <button
                onClick={() => { onSelectTool('EXTEND'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Estender (EXTEND)</span>
                <span className="text-[10px] text-cyan-400 font-mono">EX</span>
              </button>
              <button
                onClick={() => { onSelectTool('OFFSET'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Deslocamento (OFFSET)</span>
                <span className="text-[10px] text-cyan-400 font-mono">O</span>
              </button>
              <button
                onClick={() => { onSelectTool('FILLET'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Concordância (FILLET)</span>
                <span className="text-[10px] text-cyan-400 font-mono">F</span>
              </button>
              <button
                onClick={() => { onSelectTool('BREAK'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Quebrar em 2 pts (BREAK)</span>
                <span className="text-[10px] text-cyan-400 font-mono">BR</span>
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { engine?.rotateSelection(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Rotacionar 90° (ROTATE)</span>
                <span className="text-[10px] text-zinc-500 font-mono">RO</span>
              </button>
              <button
                onClick={() => { engine?.explodeSelection(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Explodir Polilinha (EXPLODE)</span>
                <span className="text-[10px] text-zinc-500 font-mono">X</span>
              </button>
              <button
                onClick={() => { engine?.deleteSelection(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center justify-between"
              >
                <span>Apagar Seleção (ERASE)</span>
                <span className="text-[10px] text-red-500 font-mono">DEL</span>
              </button>
            </div>
          )}
        </div>

        {/* 4. Menu Cotas & Anotações */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('anotacoes')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'anotacoes' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Cotas & Anotações
          </button>
          {activeMenu === 'anotacoes' && (
            <div className="absolute top-full left-0 mt-1 w-60 glass-dropdown rounded-lg shadow-2xl py-1 z-50">
              <button
                onClick={() => { onSelectTool('DIMENSION_LINEAR'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Cota Linear (DIMLINEAR)</span>
                <span className="text-[10px] text-amber-400 font-mono">DIM</span>
              </button>
              <button
                onClick={() => { onSelectTool('DIMENSION_ALIGNED'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Cota Alinhada (DIMALIGNED)</span>
                <span className="text-[10px] text-amber-400 font-mono">DAL</span>
              </button>
              <button
                onClick={() => { onSelectTool('LEADER'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Linha de Chamada (LEADER)</span>
                <span className="text-[10px] text-cyan-400 font-mono">LEAD</span>
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onSelectTool('LEVEL_PLAN'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Cota de Nível em Planta (+0.15)
              </button>
              <button
                onClick={() => { onSelectTool('SECTION_LINE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Símbolo de Corte Arquitetônico (A-A)
              </button>
              <button
                onClick={() => { onSelectTool('DRAWING_TITLE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Título do Desenho com Escala
              </button>
              <button
                onClick={() => { onSelectTool('TEXT'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between"
              >
                <span>Texto (TEXT)</span>
                <span className="text-[10px] text-zinc-500 font-mono">T</span>
              </button>
            </div>
          )}
        </div>

        {/* 5. Menu Pranchas & Layouts */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('pranchas')}
            className={`px-2.5 py-1 rounded text-amber-300 font-medium ${
              activeMenu === 'pranchas' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Pranchas (Layout)
          </button>
          {activeMenu === 'pranchas' && (
            <div className="absolute top-full left-0 mt-1 w-64 glass-dropdown rounded-lg shadow-2xl py-1 z-50">
              <button
                onClick={() => { engine?.setSpace('PAPER'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-amber-300 flex items-center gap-2 font-medium"
              >
                <Layout className="w-3.5 h-3.5 text-amber-400" /> Alternar para Espaço do Papel
              </button>
              <button
                onClick={() => { engine?.setSpace('MODEL'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2 font-medium"
              >
                <Maximize2 className="w-3.5 h-3.5 text-cyan-400" /> Alternar para Espaço do Modelo
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onOpenSheetManager?.(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" /> Configurar Folha & Selo ABNT
              </button>
              <button
                onClick={() => { engine?.addViewportToCurrentSheet(50); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" /> Inserir Viewport na Prancha
              </button>
              <button
                onClick={() => { handlePlotSheetPDF(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-amber-500/20 text-amber-300 flex items-center gap-2 font-medium"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" /> Plotar Prancha PDF (1:1)
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-zinc-800 mx-1" />

        {/* Quick Toolbar Direct Icons */}
        <button
          onClick={() => onSelectTool('SELECT')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'SELECT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Selecionar / Mover (Esc)"
        >
          <Move className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('LINE')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'LINE' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Linha (L)"
        >
          <PenTool className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('POLYLINE')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'POLYLINE' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Polilinha (PL)"
        >
          <Compass className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('RECTANGLE')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'RECTANGLE' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Retângulo (REC)"
        >
          <Square className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('CIRCLE')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'CIRCLE' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Círculo (C)"
        >
          <CircleIcon className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('WALL')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'WALL' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Parede (W)"
        >
          <Grid className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('TRIM')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'TRIM' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Aparar / Recorte (TR)"
        >
          <Scissors className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('DIMENSION_LINEAR')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'DIMENSION_LINEAR' ? 'bg-amber-600 text-white' : 'hover:bg-zinc-800 text-amber-400'
          }`}
          title="Cota Linear (DIM)"
        >
          <Ruler className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('TEXT')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'TEXT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Texto (T)"
        >
          <Type className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpen3D}
          className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 font-semibold px-2.5 py-1 rounded transition-colors border border-cyan-500/20"
        >
          <Box className="w-3.5 h-3.5" />
          <span>Vista 3D</span>
        </button>

        <button
          onClick={onOpenAi}
          className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-300 px-2.5 py-1 rounded hover:bg-cyan-500/30 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Assistente IA</span>
        </button>

        <button
          onClick={onExportGLB}
          className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold px-3 py-1 rounded transition-colors shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar 3D</span>
        </button>
      </div>
    </div>
  );
};
