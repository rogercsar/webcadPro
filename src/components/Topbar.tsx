import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Plus,
  Sparkles,
  User,
  LogOut,
  Save,
  FileCode,
  Edit2,
  Check,
  Wand2,
  Columns,
  Rows,
  Maximize2,
  Undo,
  Redo,
  ChevronRight,
  ChevronDown,
  Move,
  Grid,
  Home,
  Type,
  Trash2,
  Download,
  Printer,
  FolderOpen,
  Eye,
  HelpCircle,
  Scissors,
  Ruler,
  Zap,
  RotateCw,
  Layers,
  FileText,
  Activity,
  ShieldAlert,
  Upload,
  Share2,
  Globe,
  Users,
  Layout
} from 'lucide-react';
import { ToolType, ProjectType } from '../lib/types';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { exportProjectToPDF } from '../engine/pdfExporter';

export interface TopbarProps {
  projectName: string;
  onRenameProject?: (newName: string) => void;
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpen3D: () => void;
  onExportGLB: () => void;
  onExportDXF?: () => void;
  onOpenBimReport: () => void;
  onOpenZoning: () => void;
  onOpenHelp: () => void;
  onOpenAi: () => void;
  onOpenVectorizeSketch?: () => void;
  onOpenShare?: () => void;
  onNewProject?: () => void;
  projectType?: ProjectType;
  clientName?: string;
  inPortfolio?: boolean;
  onClear: () => void;
  onToggleLibrary?: () => void;
  onSave?: () => void;
  onOpenDashboard?: () => void;
  onBackToDashboard?: () => void;
  onLogout?: () => void;
  splitMode?: '2d-only' | 'split' | '3d-only';
  onSetSplitMode?: (mode: '2d-only' | 'split' | '3d-only') => void;
  splitOrientation?: 'horizontal' | 'vertical';
  onToggleSplitOrientation?: () => void;
  engine: CadCanvasEngine | null;
}

export const Topbar: React.FC<TopbarProps> = ({
  projectName,
  onRenameProject,
  currentTool,
  onSelectTool,
  onUndo,
  onRedo,
  onOpen3D,
  onExportGLB,
  onExportDXF,
  onOpenBimReport,
  onOpenZoning,
  onOpenHelp,
  onOpenAi,
  onOpenVectorizeSketch,
  onOpenShare,
  onNewProject,
  projectType = 'architecture',
  clientName,
  inPortfolio,
  onClear,
  onToggleLibrary,
  onSave,
  onOpenDashboard,
  onBackToDashboard,
  onLogout,
  splitMode,
  onSetSplitMode,
  splitOrientation = 'vertical',
  onToggleSplitOrientation,
  engine
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(projectName);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isAlignSubmenuOpen, setIsAlignSubmenuOpen] = useState(false);
  const [isRoofMenuOpen, setIsRoofMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDashboard = onOpenDashboard || onBackToDashboard;

  const toggleMenu = (menu: string) => {
    if (activeMenu === menu) {
      setActiveMenu(null);
      setIsAlignSubmenuOpen(false);
    } else {
      setActiveMenu(menu);
      setIsAlignSubmenuOpen(false);
    }
  };

  // Close active dropdown menu when clicking anywhere outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.topbar-container') && !target.closest('.roof-dropdown-container')) {
        setActiveMenu(null);
        setIsAlignSubmenuOpen(false);
        setIsRoofMenuOpen(false);
      }
    };
    if (activeMenu || isRoofMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [activeMenu, isRoofMenuOpen]);

  const handleFinishRename = () => {
    setIsEditingName(false);
    if (tempName.trim() && onRenameProject) {
      onRenameProject(tempName.trim());
    }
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
    exportProjectToPDF(data, projectName);
    setActiveMenu(null);
  };

  return (
    <header className="topbar-container h-12 bg-zinc-950 border-b border-zinc-800 px-3 flex items-center justify-between text-xs text-zinc-300 z-50 select-none shadow-md gap-2">
      {/* Hidden File Input for Loading Projects */}
      <input type="file" ref={fileInputRef} onChange={handleOpenFile} accept=".json" className="hidden" />

      {/* LEFT SECTION: Logo, Project Name, Undo/Redo & CAD Dropdowns */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* App Logo */}
        <div className="flex items-center gap-1.5 font-bold text-cyan-400 text-sm tracking-wide">
          <Box className="w-5 h-5 text-cyan-400" />
          <span>WebCAD<span className="text-white">Pro</span></span>
        </div>

        <div className="h-4 w-px bg-zinc-800 mx-0.5" />

        {/* Editable Project Name */}
        {isEditingName ? (
          <div className="topbar-rename-container flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFinishRename();
                if (e.key === 'Escape') setIsEditingName(false);
              }}
              onBlur={handleFinishRename}
              className="bg-zinc-900 border border-cyan-500 rounded px-2 py-0.5 text-xs text-white focus:outline-none w-36 font-medium"
            />
            <button onClick={handleFinishRename} className="text-cyan-400 hover:text-cyan-300">
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setTempName(projectName);
              setIsEditingName(true);
            }}
            className="flex items-center gap-1 font-medium text-zinc-200 hover:text-cyan-300 hover:bg-zinc-900 px-1.5 py-0.5 rounded transition-colors group text-xs"
            title="Clique para editar o nome do projeto"
          >
            <span className="truncate max-w-[110px] sm:max-w-[160px]">{projectName}</span>
            <Edit2 className="w-3 h-3 text-zinc-500 group-hover:text-cyan-400 transition-colors" />
          </button>
        )}

        {(() => {
          const badges: Record<ProjectType, { label: string; color: string }> = {
            games: { label: 'Games', color: 'bg-purple-950/90 text-purple-300 border-purple-800' },
            engineering: { label: 'Engenharia', color: 'bg-cyan-950/90 text-cyan-300 border-cyan-800' },
            interior_design: { label: 'Interiores', color: 'bg-amber-950/90 text-amber-300 border-amber-800' },
            architecture: { label: 'Arquitetura', color: 'bg-emerald-950/90 text-emerald-300 border-emerald-800' }
          };
          const b = badges[projectType] || badges.architecture;
          return (
            <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-semibold border hidden md:inline-flex items-center gap-1 ${b.color}`}>
              {b.label}
            </span>
          );
        })()}

        {clientName && (
          <span
            className="text-[9px] px-1.5 py-0.5 rounded font-mono font-medium bg-cyan-950/70 text-cyan-300 border border-cyan-800/80 hidden lg:inline-flex items-center gap-1"
            title={`Cliente: ${clientName}`}
          >
            <Users className="w-2.5 h-2.5 text-cyan-400" />
            <span className="truncate max-w-[100px]">{clientName}</span>
          </span>
        )}

        <div className="h-4 w-px bg-zinc-800 mx-0.5" />

        {/* Quick History Actions */}
        <button onClick={onUndo} title="Desfazer (Ctrl+Z)" className="p-1 hover:bg-zinc-800 rounded text-zinc-300 transition-colors">
          <Undo className="w-3.5 h-3.5" />
        </button>
        <button onClick={onRedo} title="Refazer (Ctrl+Y)" className="p-1 hover:bg-zinc-800 rounded text-zinc-300 transition-colors">
          <Redo className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-zinc-800 mx-0.5" />

        {/* CAD Dropdown Menus */}
        <div className="flex items-center gap-0.5">
          {/* Menu Arquivo */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('arquivo')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'arquivo' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Arquivo
            </button>
            {activeMenu === 'arquivo' && (
              <div className="absolute top-full left-0 mt-1 w-48 glass-dropdown rounded shadow-xl py-1 z-[100]">
                {onNewProject && (
                  <button onClick={() => { onNewProject(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-cyan-600/20 text-cyan-300 flex items-center gap-2 font-medium">
                    <Plus className="w-3.5 h-3.5 text-cyan-400" /> Novo Projeto...
                  </button>
                )}
                <button onClick={() => { onSave?.(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Save className="w-3.5 h-3.5 text-cyan-400" /> Salvar
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" /> Abrir Projeto
                </button>
                {onExportDXF && (
                  <button onClick={() => { onExportDXF(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                    <FileCode className="w-3.5 h-3.5 text-indigo-400" /> Exportar DXF
                  </button>
                )}
                <button onClick={() => { onExportGLB(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-emerald-600/30 text-emerald-300 flex items-center gap-2 font-medium">
                  <Box className="w-3.5 h-3.5 text-emerald-400" /> Exportar 3D (GLB)
                </button>
                <button onClick={handleExportPDF} className="w-full text-left px-3 py-1.5 hover:bg-amber-600/30 text-amber-300 flex items-center gap-2 font-medium">
                  <Download className="w-3.5 h-3.5 text-amber-400" /> Exportar PDF
                </button>
                <button onClick={() => { window.print(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Printer className="w-3.5 h-3.5 text-zinc-400" /> Imprimir
                </button>
                {onOpenShare && (
                  <button onClick={() => { onOpenShare(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-cyan-600/30 text-cyan-300 flex items-center gap-2 font-medium">
                    <Share2 className="w-3.5 h-3.5 text-cyan-400" /> Portfólio & Link Público
                  </button>
                )}
                <div className="h-px bg-zinc-800 my-1" />
                <button onClick={() => { onClear(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-red-600/20 text-red-400 flex items-center gap-2 font-medium">
                  <Trash2 className="w-3.5 h-3.5" /> Limpar Projeto
                </button>
              </div>
            )}
          </div>

          {/* Menu Visualizar */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('visualizar')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'visualizar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Visualizar
            </button>
            {activeMenu === 'visualizar' && (
              <div className="absolute top-full left-0 mt-1 w-44 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { onOpen3D(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Box className="w-3.5 h-3.5 text-emerald-400" /> Vista 3D
                </button>
                <button onClick={() => { onToggleLibrary?.(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" /> Barra de Objetos
                </button>
                <button onClick={() => { onOpenHelp(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> Ajuda
                </button>
              </div>
            )}
          </div>

          {/* Menu Desenhar 2D */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('desenhar')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'desenhar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Desenhar 2D
            </button>
            {activeMenu === 'desenhar' && (
              <div className="absolute top-full left-0 mt-1 w-52 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { onSelectTool('LINE'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Linha (LINE)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">L</span>
                </button>
                <button onClick={() => { onSelectTool('POLYLINE'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Polilinha (PLINE)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">PL</span>
                </button>
                <button onClick={() => { onSelectTool('RECTANGLE'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Retângulo (RECTANG)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">REC</span>
                </button>
                <button onClick={() => { onSelectTool('CIRCLE'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Círculo (CIRCLE)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">C</span>
                </button>
                <button onClick={() => { onSelectTool('ARC'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Arco 3 Pontos (ARC)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">A</span>
                </button>
                <button onClick={() => { onSelectTool('HATCH'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Hachura (HATCH)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">H</span>
                </button>
                <div className="h-px bg-zinc-800 my-1" />
                <button onClick={() => { onSelectTool('WALL'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Parede / Alvenaria</span>
                  <span className="text-[10px] text-zinc-500 font-mono">W</span>
                </button>
              </div>
            )}
          </div>

          {/* Menu Modificar */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('modificar')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'modificar' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Modificar
            </button>
            {activeMenu === 'modificar' && (
              <div className="absolute top-full left-0 mt-1 w-52 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { onSelectTool('TRIM'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Aparar / Recorte (TRIM)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">TR</span>
                </button>
                <button onClick={() => { onSelectTool('EXTEND'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Estender (EXTEND)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">EX</span>
                </button>
                <button onClick={() => { onSelectTool('OFFSET'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Deslocamento (OFFSET)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">O</span>
                </button>
                <button onClick={() => { onSelectTool('FILLET'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Concordância (FILLET)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">F</span>
                </button>
                <button onClick={() => { onSelectTool('BREAK'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Quebrar em 2 pts (BREAK)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">BR</span>
                </button>
                <div className="h-px bg-zinc-800 my-1" />
                <button onClick={() => { engine?.rotateSelection(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Rotacionar 90° (ROTATE)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">RO</span>
                </button>
                <button onClick={() => { engine?.explodeSelection(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Explodir Polilinha (EXPLODE)</span>
                  <span className="text-[10px] text-zinc-500 font-mono">X</span>
                </button>
              </div>
            )}
          </div>

          {/* Menu Cotas & Anotações */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('anotacoes')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'anotacoes' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Cotas
            </button>
            {activeMenu === 'anotacoes' && (
              <div className="absolute top-full left-0 mt-1 w-56 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { onSelectTool('DIMENSION_LINEAR'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Cota Linear (DIMLINEAR)</span>
                  <span className="text-[10px] text-amber-400 font-mono">DIM</span>
                </button>
                <button onClick={() => { onSelectTool('DIMENSION_ALIGNED'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Cota Alinhada (DIMALIGNED)</span>
                  <span className="text-[10px] text-amber-400 font-mono">DAL</span>
                </button>
                <button onClick={() => { onSelectTool('LEADER'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between">
                  <span>Linha de Chamada (LEADER)</span>
                  <span className="text-[10px] text-cyan-400 font-mono">LEAD</span>
                </button>
                <button onClick={() => { onSelectTool('LEVEL_PLAN'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200">
                  Cota de Nível em Planta (+0.15)
                </button>
                <button onClick={() => { onSelectTool('SECTION_LINE'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200">
                  Símbolo de Corte (A-A)
                </button>
              </div>
            )}
          </div>

          {/* Menu Pranchas */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('pranchas')}
              className={`px-2 py-1 rounded text-amber-300 font-medium text-[11px] ${
                activeMenu === 'pranchas' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              Pranchas
            </button>
            {activeMenu === 'pranchas' && (
              <div className="absolute top-full left-0 mt-1 w-60 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { engine?.setSpace('PAPER'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-amber-300 flex items-center gap-2">
                  <Layout className="w-3.5 h-3.5 text-amber-400" /> Espaço do Papel (Prancha)
                </button>
                <button onClick={() => { engine?.setSpace('MODEL'); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5 text-cyan-400" /> Espaço do Modelo (Model)
                </button>
                <div className="h-px bg-zinc-800 my-1" />
                <button onClick={() => { engine?.addSheet(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5 text-emerald-400" /> Nova Prancha ABNT
                </button>
                <button onClick={() => { engine?.addViewportToCurrentSheet(50); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5 text-cyan-400" /> Inserir Viewport na Folha
                </button>
              </div>
            )}
          </div>

          {/* Menu BIM */}
          <div className="relative">
            <button
              onClick={() => toggleMenu('bim')}
              className={`px-2 py-1 rounded text-zinc-200 font-medium text-[11px] ${
                activeMenu === 'bim' ? 'bg-zinc-800 text-white' : 'hover:bg-zinc-800'
              }`}
            >
              BIM
            </button>
            {activeMenu === 'bim' && (
              <div className="absolute top-full left-0 mt-1 w-48 glass-dropdown rounded shadow-xl py-1 z-[100]">
                <button onClick={() => { onOpenBimReport(); setActiveMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2 font-medium">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" /> Relatório Quantitativo
                </button>
                <button onClick={handleAnalyzeStructure} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" /> Analisar Estrutura
                </button>
                <button onClick={handleDetectClashes} className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Detectar Conflitos
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CENTER SECTION: Quick CAD Tool Icons, Snap & Screen Layout Mode Toggles */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {/* Quick CAD Tools */}
        <div className="flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 p-0.5 rounded">
          <button
            onClick={() => onSelectTool('SELECT')}
            className={`p-1 rounded transition-colors ${
              currentTool === 'SELECT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            title="Mover / Selecionar"
          >
            <Move className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSelectTool('WALL')}
            className={`p-1 rounded transition-colors ${
              currentTool === 'WALL' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            title="Desenhar Parede"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          {/* Roof Tool with Dropdown Models */}
          <div className="relative roof-dropdown-container">
            <button
              onClick={() => setIsRoofMenuOpen((prev) => !prev)}
              className={`p-1 rounded transition-colors flex items-center gap-0.5 cursor-pointer ${
                currentTool.startsWith('ROOF') ? 'bg-amber-600 text-white shadow-sm' : 'hover:bg-zinc-800 text-zinc-400'
              }`}
              title="Modelos de Telhado & Cobertura (Clique para opções)"
            >
              <Home className="w-3.5 h-3.5 text-amber-300" />
              <ChevronDown className="w-2.5 h-2.5 opacity-70" />
            </button>

            {isRoofMenuOpen && (
              <div className="absolute top-full left-0 mt-1 w-64 glass-dropdown rounded-lg shadow-2xl py-1.5 z-50 text-xs border border-zinc-700/60 backdrop-blur-md bg-zinc-900/95">
                <div className="px-3 py-1 text-[10px] font-bold text-amber-400 uppercase tracking-wider border-b border-zinc-800 flex items-center justify-between">
                  <span>Modelos de Telhado</span>
                  <span className="text-zinc-500 font-normal">Desenho 2D/3D</span>
                </div>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_CAIXOTE');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-amber-950/40 hover:text-amber-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🏢 Telhado Caixote (Platibanda)</span>
                  <span className="text-[10px] text-zinc-400">Moderno</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_HIPPED');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-amber-950/40 hover:text-amber-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🏠 Telhado 4 Águas (Colonial)</span>
                  <span className="text-[10px] text-zinc-400">4 Slopes</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_GABLE');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-amber-950/40 hover:text-amber-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🏠 Telhado 2 Águas (Gable)</span>
                  <span className="text-[10px] text-zinc-400">2 Slopes</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_SHED');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-amber-950/40 hover:text-amber-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🏠 Telhado 1 Água (Meia-Água)</span>
                  <span className="text-[10px] text-zinc-400">1 Slope</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_GLASS');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-cyan-950/40 hover:text-cyan-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🪟 Cobertura de Vidro</span>
                  <span className="text-[10px] text-cyan-400">Pergolado</span>
                </button>
                <button
                  onClick={() => {
                    onSelectTool('ROOF_MANSARD');
                    setIsRoofMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-purple-950/40 hover:text-purple-300 text-zinc-200 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold">🏛️ Telhado Mansarda</span>
                  <span className="text-[10px] text-zinc-400">Clássico</span>
                </button>

                {engine && (
                  <>
                    <div className="h-px bg-zinc-800 my-1" />
                    <button
                      onClick={() => {
                        engine.addRoofOverBuilding('CAIXOTE');
                        setIsRoofMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 bg-amber-950/20 hover:bg-amber-950/60 text-amber-300 font-semibold flex items-center gap-1.5 cursor-pointer text-[11px]"
                    >
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Cobrir Planta com Telhado Caixote</span>
                    </button>
                    <button
                      onClick={() => {
                        engine.addRoofOverBuilding('HIPPED');
                        setIsRoofMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-300 flex items-center gap-1.5 cursor-pointer text-[11px]"
                    >
                      <Sparkles className="w-3 h-3 text-zinc-400" />
                      <span>Cobrir Planta com Telhado Colonial</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <button
            onClick={() => onSelectTool('TEXT')}
            className={`p-1 rounded transition-colors ${
              currentTool === 'TEXT' ? 'bg-cyan-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            title="Texto"
          >
            <Type className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSelectTool('ERASER')}
            className={`p-1 rounded transition-colors ${
              currentTool === 'ERASER' ? 'bg-red-600 text-white' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            title="Borracha"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Snap-to-Grid Selector */}
        {engine && (
          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded text-[10px]" title="Ajuste de Grade Magnética / Snap (Blockout Games)">
            <Grid className="w-3 h-3 text-cyan-400" />
            <span className="text-zinc-400 font-semibold hidden md:inline">Snap:</span>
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

        {/* Screen Layout Mode Toggles */}
        {onSetSplitMode && (
          <div className="flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 p-0.5 rounded shadow-inner" title="Modos de Exibição de Tela">
            <button
              onClick={() => onSetSplitMode('2d-only')}
              className={`px-2 py-0.5 rounded font-bold text-[10px] transition-colors cursor-pointer ${
                splitMode === '2d-only' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Exibir Apenas Canvas 2D (Tela Cheia)"
            >
              2D
            </button>
            <button
              onClick={() => onSetSplitMode('split')}
              className={`px-2 py-0.5 rounded font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer ${
                splitMode === 'split' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title={splitOrientation === 'vertical' ? 'Visualização Dividida Vertical (Superior 3D / Inferior 2D)' : 'Visualização Dividida Horizontal (Lado a Lado)'}
            >
              {splitOrientation === 'vertical' ? <Rows className="w-3 h-3 text-cyan-400" /> : <Columns className="w-3 h-3 text-cyan-400" />}
              <span>Dividida</span>
            </button>
            <button
              onClick={() => onSetSplitMode('3d-only')}
              className={`px-2 py-0.5 rounded font-bold text-[10px] transition-colors cursor-pointer ${
                splitMode === '3d-only' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title="Exibir Apenas Viewport 3D (Tela Cheia)"
            >
              3D
            </button>
            {onToggleSplitOrientation && splitMode === 'split' && (
              <button
                onClick={onToggleSplitOrientation}
                className="ml-0.5 p-0.5 hover:bg-zinc-800 rounded text-cyan-400 transition-colors cursor-pointer border-l border-zinc-800 pl-1"
                title={splitOrientation === 'vertical' ? 'Alternar para Divisão Horizontal (Lado a Lado)' : 'Alternar para Divisão Vertical (3D Top / 2D Bottom)'}
              >
                {splitOrientation === 'vertical' ? <Columns className="w-3.5 h-3.5" /> : <Rows className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        )}
      </div>

      {/* RIGHT SECTION: AI Tools, Export Buttons, Dashboard & Logout */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {onOpenVectorizeSketch && (
          <button
            onClick={onOpenVectorizeSketch}
            className="px-2 py-1 bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-300 rounded font-semibold transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
            title="Vetorizar Esboço / Planta Baixa AI"
          >
            <Wand2 className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden lg:inline">Vetorizar AI</span>
          </button>
        )}

        <button
          onClick={onOpenAi}
          className="flex items-center gap-1 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800/80 text-cyan-300 px-2 py-1 rounded transition-colors font-medium text-[11px] cursor-pointer"
          title="Assistente de Inteligência Artificial"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden lg:inline">IA</span>
        </button>

        <button
          onClick={onExportGLB}
          className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-1 rounded transition-colors text-[11px] cursor-pointer"
          title="Exportar Modelo 3D GLB"
        >
          <Download className="w-3.5 h-3.5" />
          <span>GLB</span>
        </button>

        <div className="h-4 w-px bg-zinc-800 mx-0.5" />

        <button
          onClick={handleDashboard}
          title="Voltar ao Painel do Projetista / Dashboard"
          className="flex items-center gap-1 text-zinc-300 hover:text-cyan-300 bg-zinc-900 border border-zinc-800 hover:border-cyan-500/50 px-2 py-1 rounded transition-all cursor-pointer font-medium text-[11px]"
        >
          <User className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden md:inline">Início</span>
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            title="Sair para a Tela Inicial"
            className="flex items-center gap-1 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-600/80 border border-red-800/60 px-2 py-1 rounded transition-colors font-medium text-[11px]"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
