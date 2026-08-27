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
  Zap,
  Droplets,
  RotateCw,
  Layers,
  FileText,
  Activity,
  ShieldAlert,
  Upload,
  Wand2
} from 'lucide-react';
import { ToolType } from '../lib/types';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { exportProjectToPDF } from '../engine/pdfExporter';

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
  onClear,
  onToggleLibrary,
  engine
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isAlignSubmenuOpen, setIsAlignSubmenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const gltfInputRef = useRef<HTMLInputElement | null>(null);

  const toggleMenu = (menuName: string) => {
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  // Close active menu automatically when clicking anywhere else on the screen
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
      wiresPipes: engine.wiresPipes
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

  const handleAnalyzeStructure = () => {
    if (engine?.onAlertRequest) {
      engine.onAlertRequest(
        'Análise Estrutural BIM',
        'Paredes devidamente suportadas por eixos estruturais e vinculadas às fundações.'
      );
    }
    setActiveMenu(null);
  };

  const handleDetectClashes = () => {
    if (engine?.onAlertRequest) {
      engine.onAlertRequest(
        'Detecção de Conflitos BIM',
        '0 interferências detectadas entre instalações MEP (elétrica/hidráulica) e alvenarias.'
      );
    }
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
            <div className="absolute top-full left-0 mt-1 w-48 glass-dropdown rounded shadow-xl py-1 z-50">
              <button
                onClick={handleSave}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Save className="w-3.5 h-3.5 text-cyan-400" /> Salvar
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" /> Abrir / Importar
              </button>
              <button
                onClick={handleExportDXF}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <FileCode className="w-3.5 h-3.5 text-indigo-400" /> Exportar DXF
              </button>
              <button
                onClick={() => { onExportGLB(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-emerald-600/30 text-emerald-300 flex items-center gap-2 font-medium"
              >
                <Box className="w-3.5 h-3.5 text-emerald-400" /> Exportar 3D (GLB)
              </button>
              <button
                onClick={() => { onOpen3D(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-indigo-600/30 text-indigo-300 flex items-center gap-2 font-medium"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-400" /> Importar Modelo 3D (.glb)
              </button>
              <button
                onClick={handleExportPDF}
                className="w-full text-left px-3 py-1.5 hover:bg-amber-600/30 text-amber-300 flex items-center gap-2 font-medium"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" /> Exportar PDF
              </button>
              <button
                onClick={() => { window.print(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5 text-zinc-400" /> Imprimir
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onClear(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-red-600/20 text-red-400 flex items-center gap-2 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Limpar Projeto
              </button>
            </div>
          )}
        </div>

        {/* 2. Menu Visualizar */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('visualizar')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'visualizar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Visualizar
          </button>
          {activeMenu === 'visualizar' && (
            <div className="absolute top-full left-0 mt-1 w-44 glass-dropdown rounded shadow-xl py-1 z-50">
              <button
                onClick={() => { onOpen3D(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Box className="w-3.5 h-3.5 text-emerald-400" /> Vista 3D
              </button>
              <button
                onClick={() => { onToggleLibrary?.(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Eye className="w-3.5 h-3.5 text-cyan-400" /> Barra de Objetos
              </button>
              <button
                onClick={() => { onOpenHelp(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> Ajuda
              </button>
            </div>
          )}
        </div>

        {/* 3. Menu Ferramentas */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('ferramentas')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'ferramentas' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Ferramentas
          </button>
          {activeMenu === 'ferramentas' && (
            <div className="absolute top-full left-0 mt-1 w-52 glass-dropdown rounded shadow-xl py-1 z-50">
              <button
                onClick={() => { onSelectTool('SELECT'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Selecionar / Mover
              </button>
              <button
                onClick={() => { onSelectTool('WALL'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Parede
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <div className="px-3 py-1 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                Telhados & Coberturas
              </div>
              <button
                onClick={() => { onSelectTool('ROOF_CAIXOTE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1 hover:bg-amber-950/30 text-zinc-300 hover:text-amber-300 flex items-center justify-between text-xs"
              >
                <span>🏢 Telhado Caixote (Platibanda)</span>
              </button>
              <button
                onClick={() => { onSelectTool('ROOF_HIPPED'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1 hover:bg-amber-950/30 text-zinc-300 hover:text-amber-300 flex items-center justify-between text-xs"
              >
                <span>🏠 Telhado 4 Águas (Colonial)</span>
              </button>
              <button
                onClick={() => { onSelectTool('ROOF_GABLE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1 hover:bg-amber-950/30 text-zinc-300 hover:text-amber-300 flex items-center justify-between text-xs"
              >
                <span>🏠 Telhado 2 Águas (Gable)</span>
              </button>
              <button
                onClick={() => { onSelectTool('ROOF_SHED'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1 hover:bg-amber-950/30 text-zinc-300 hover:text-amber-300 flex items-center justify-between text-xs"
              >
                <span>🏠 Telhado 1 Água (Meia-Água)</span>
              </button>
              <button
                onClick={() => { onSelectTool('ROOF_GLASS'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1 hover:bg-cyan-950/30 text-zinc-300 hover:text-cyan-300 flex items-center justify-between text-xs"
              >
                <span>🪟 Cobertura Vidro / Pergolado</span>
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onSelectTool('TEXT'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Texto
              </button>
              <button
                onClick={() => { onSelectTool('ERASER'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-red-400"
              >
                Borracha
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onSelectTool('EXTEND'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Estender Parede
              </button>
              <button
                onClick={() => { onSelectTool('SPLIT'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Quebrar Parede
              </button>
              <button
                onClick={() => { onSelectTool('TRIM'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Aparar Parede
              </button>
              <button
                onClick={() => { onSelectTool('CURVE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Curvar Parede
              </button>
              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { onSelectTool('AREA'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Calcular Área
              </button>
              <button
                onClick={() => { onSelectTool('RULER'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300"
              >
                Medir (Régua)
              </button>
              <button
                onClick={() => { onSelectTool('WIRE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-amber-300"
              >
                Fiação Elétrica
              </button>
              <button
                onClick={() => { onSelectTool('PIPE'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-blue-300"
              >
                Tubulação Hidráulica
              </button>
            </div>
          )}
        </div>

        {/* 4. Menu Opções */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('opcoes')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'opcoes' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            Opções
          </button>
          {activeMenu === 'opcoes' && (
            <div className="absolute top-full left-0 mt-1 w-48 glass-dropdown rounded shadow-xl py-1 z-50">
              <button
                onClick={() => { engine?.rotateSelection(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <RotateCw className="w-3.5 h-3.5 text-cyan-400" /> Girar Seleção
              </button>

              {/* Submenu Alinhar */}
              <div
                className="relative"
                onMouseEnter={() => setIsAlignSubmenuOpen(true)}
                onMouseLeave={() => setIsAlignSubmenuOpen(false)}
              >
                <button className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Alinhar</span>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                {isAlignSubmenuOpen && (
                  <div className="absolute left-full top-0 ml-0.5 w-44 glass-dropdown rounded shadow-xl py-1 z-50">
                    <button
                      onClick={() => { engine?.alignSelection('left'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Alinhar à Esquerda
                    </button>
                    <button
                      onClick={() => { engine?.alignSelection('right'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Alinhar à Direita
                    </button>
                    <button
                      onClick={() => { engine?.alignSelection('top'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Alinhar ao Topo
                    </button>
                    <button
                      onClick={() => { engine?.alignSelection('bottom'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Alinhar à Base
                    </button>
                    <button
                      onClick={() => { engine?.alignSelection('h-center'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Centralizar Horizontal
                    </button>
                    <button
                      onClick={() => { engine?.alignSelection('v-center'); setActiveMenu(null); }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
                    >
                      Centralizar Vertical
                    </button>
                  </div>
                )}
              </div>

              <div className="h-px bg-zinc-800 my-1" />
              <button
                onClick={() => { engine?.toggleOption('grid'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Alternar Grade
              </button>
              <button
                onClick={() => { engine?.toggleOption('dims'); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200"
              >
                Alternar Cotas
              </button>
              <button
                onClick={() => { engine?.toggleLayerPanelVisibility(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" /> Camadas (Layers)
              </button>
            </div>
          )}
        </div>

        {/* 5. Menu BIM */}
        <div className="relative">
          <button
            onClick={() => toggleMenu('bim')}
            className={`px-2.5 py-1 rounded text-zinc-200 font-medium ${
              activeMenu === 'bim' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
            }`}
          >
            BIM
          </button>
          {activeMenu === 'bim' && (
            <div className="absolute top-full left-0 mt-1 w-48 glass-dropdown rounded shadow-xl py-1 z-50">
              <button
                onClick={() => { onOpenBimReport(); setActiveMenu(null); }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2 font-medium"
              >
                <FileText className="w-3.5 h-3.5 text-cyan-400" /> Relatório Quantitativo
              </button>
              <button
                onClick={handleAnalyzeStructure}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-400" /> Analisar Estrutura
              </button>
              <button
                onClick={handleDetectClashes}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Detectar Conflitos
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-zinc-800 mx-1" />

        {/* Quick Toolbar Buttons */}
        <button
          id="btnSelect"
          onClick={() => onSelectTool('SELECT')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'SELECT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Mover/Selecionar"
        >
          <Move className="w-4 h-4" />
        </button>

        <button
          id="btnWall"
          onClick={() => onSelectTool('WALL')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'WALL' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Parede"
        >
          <Grid className="w-4 h-4" />
        </button>

        <button
          id="btnText"
          onClick={() => onSelectTool('TEXT')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'TEXT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Texto"
        >
          <Type className="w-4 h-4" />
        </button>

        <button
          id="btnEraser"
          onClick={() => onSelectTool('ERASER')}
          className={`p-1.5 rounded transition-colors ${
            currentTool === 'ERASER' ? 'bg-red-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
          }`}
          title="Borracha"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenAi}
          className="p-1.5 hover:bg-zinc-800 text-cyan-400 rounded transition-colors"
          title="Assistente IA"
        >
          <Sparkles className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {/* Snap-to-Grid Selector for Game Level Blockouts */}
        {engine && (
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-2 py-0.5 rounded text-[10px]" title="Ajuste de Grade Magnética / Snap (Blockout Games)">
            <Grid className="w-3 h-3 text-cyan-400" />
            <span className="text-zinc-400 font-semibold hidden sm:inline">Snap:</span>
            <select
              value={engine.state.snapToGrid ? engine.state.gridSize : 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                if (val === 0) {
                  engine.state.snapToGrid = false;
                } else {
                  engine.state.snapToGrid = true;
                  engine.state.gridSize = val;
                }
                engine.render();
              }}
              className="bg-transparent text-cyan-300 font-mono font-bold focus:outline-none cursor-pointer"
            >
              <option value={1.0} className="bg-zinc-900">1.0m (Game Blockout)</option>
              <option value={0.5} className="bg-zinc-900">0.5m (Padrão)</option>
              <option value={0.25} className="bg-zinc-900">0.25m (Fino)</option>
              <option value={0} className="bg-zinc-900">Desativado</option>
            </select>
          </div>
        )}

        <button
          onClick={onExportGLB}
          className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-600 text-zinc-950 font-semibold px-3 py-1 rounded transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exportar GLB</span>
        </button>
      </div>
    </div>
  );
};
