import React, { useState } from 'react';
import { Box, Sparkles, User, LogOut, LayoutDashboard, Save, FileCode, Edit2, Check } from 'lucide-react';

interface TopbarProps {
  projectName: string;
  onRenameProject?: (newName: string) => void;
  onOpenAi: () => void;
  onOpenZoning: () => void;
  onOpen3D: () => void;
  onSave?: () => void;
  onExportDXF?: () => void;
  onOpenDashboard?: () => void;
  onBackToDashboard?: () => void;
  onLogout?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  projectName,
  onRenameProject,
  onOpenAi,
  onOpenZoning,
  onOpen3D,
  onSave,
  onExportDXF,
  onOpenDashboard,
  onBackToDashboard,
  onLogout
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(projectName);
  const handleDashboard = onOpenDashboard || onBackToDashboard;

  const handleFinishRename = () => {
    setIsEditingName(false);
    if (tempName.trim() && onRenameProject) {
      onRenameProject(tempName.trim());
    }
  };

  return (
    <header className="h-12 bg-zinc-950/90 border-b border-zinc-800 px-4 flex items-center justify-between text-xs text-zinc-300 z-30 select-none">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 font-bold text-cyan-400 text-sm tracking-wide">
          <Box className="w-5 h-5 text-cyan-400" />
          <span>WebCAD<span className="text-white">Pro</span></span>
        </div>

        <div className="h-4 w-px bg-zinc-800" />

        {/* Editable Project Name */}
        {isEditingName ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFinishRename();
                if (e.key === 'Escape') setIsEditingName(false);
              }}
              className="bg-zinc-900 border border-cyan-500 rounded px-2 py-0.5 text-xs text-cyan-300 font-medium focus:outline-none w-56"
            />
            <button
              onClick={handleFinishRename}
              className="p-1 text-emerald-400 hover:bg-zinc-800 rounded"
              title="Salvar Nome"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setTempName(projectName);
              setIsEditingName(true);
            }}
            className="flex items-center gap-1.5 font-medium text-zinc-200 hover:text-cyan-300 hover:bg-zinc-900 px-2 py-1 rounded transition-colors group"
            title="Clique para editar o nome do projeto"
          >
            <span>{projectName}</span>
            <Edit2 className="w-3 h-3 text-zinc-500 group-hover:text-cyan-400 transition-colors" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onSave && (
          <button
            onClick={onSave}
            className="flex items-center gap-1.5 bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-600/30 px-2.5 py-1 rounded transition-colors font-medium"
          >
            <Save className="w-3.5 h-3.5 text-cyan-400" />
            <span>Salvar</span>
          </button>
        )}

        {onExportDXF && (
          <button
            onClick={onExportDXF}
            className="flex items-center gap-1.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-600/30 px-2.5 py-1 rounded transition-colors font-medium"
          >
            <FileCode className="w-3.5 h-3.5 text-indigo-400" />
            <span>DXF</span>
          </button>
        )}

        {handleDashboard && (
          <button
            onClick={handleDashboard}
            className="flex items-center gap-1.5 bg-zinc-900 text-zinc-200 border border-zinc-700/80 hover:bg-zinc-800 px-2.5 py-1 rounded transition-colors font-medium"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-cyan-400" />
            <span>Meus Projetos</span>
          </button>
        )}

        <button
          onClick={onOpenZoning}
          className="flex items-center gap-1.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-600/30 px-2.5 py-1 rounded transition-colors font-medium"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Zoning Inteligente</span>
        </button>

        <button
          onClick={onOpenAi}
          className="flex items-center gap-1.5 bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-600/30 px-2.5 py-1 rounded transition-colors font-medium"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Assistente IA</span>
        </button>

        <button
          onClick={onOpen3D}
          className="flex items-center gap-1.5 bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30 px-2.5 py-1 rounded transition-colors font-medium"
        >
          <Box className="w-3.5 h-3.5 text-emerald-400" />
          <span>Vista 3D / GLB</span>
        </button>

        <div className="h-4 w-px bg-zinc-800" />

        <div className="flex items-center gap-1.5 text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded">
          <User className="w-3.5 h-3.5 text-zinc-400" />
          <span>Eng. Pro</span>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            title="Sair para a Tela Inicial"
            className="flex items-center gap-1 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-600/80 border border-red-800/60 px-2.5 py-1 rounded transition-colors font-medium ml-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        )}
      </div>
    </header>
  );
};
