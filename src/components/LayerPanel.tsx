import React from 'react';
import {
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Plus,
  X,
  Maximize2
} from 'lucide-react';
import { Layer } from '../lib/types';

interface LayerPanelProps {
  isOpen: boolean;
  onClose: () => void;
  layers: Layer[];
  activeLayerId: string;
  onSelectLayer: (layerId: string) => void;
  onToggleVisibility: (layerId: string) => void;
  onToggleLock: (layerId: string) => void;
  onChangeColor: (layerId: string, color: string) => void;
  onAddLayer: () => void;
  onResetView?: () => void;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({
  isOpen,
  onClose,
  layers,
  activeLayerId,
  onSelectLayer,
  onToggleVisibility,
  onToggleLock,
  onChangeColor,
  onAddLayer,
  onResetView
}) => {
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.layer-panel-container') && !target.closest('.layer-panel-toggle-btn')) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="layer-panel-container absolute right-20 top-16 w-64 bg-zinc-900/95 border border-zinc-700/80 rounded-xl shadow-2xl backdrop-blur-md z-40 p-3 select-none flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2 font-bold text-xs text-white">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Camadas (Layers)</span>
        </div>

        <div className="flex items-center gap-1">
          {onResetView && (
            <button
              onClick={onResetView}
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white"
              title="Centralizar Enquadramento"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white"
            title="Fechar Painel de Camadas"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Layer List */}
      <div className="max-h-64 overflow-y-auto flex flex-col gap-1 pr-1">
        {layers.map((layer) => {
          const isActive = layer.id === activeLayerId;
          return (
            <div
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`flex items-center justify-between p-2 rounded text-xs transition-colors cursor-pointer border ${
                isActive
                  ? 'bg-cyan-950/80 border-cyan-500 text-white font-semibold'
                  : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {/* Visibility Toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(layer.id);
                  }}
                  className={`p-0.5 rounded hover:bg-zinc-800 ${
                    layer.visible ? 'text-zinc-200' : 'text-zinc-600'
                  }`}
                  title={layer.visible ? 'Ocultar Camada' : 'Exibir Camada'}
                >
                  {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>

                {/* Lock Toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(layer.id);
                  }}
                  className={`p-0.5 rounded hover:bg-zinc-800 ${
                    layer.locked ? 'text-amber-400' : 'text-zinc-500'
                  }`}
                  title={layer.locked ? 'Bloqueado' : 'Desbloqueado'}
                >
                  {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>

                {/* Color Picker */}
                <input
                  type="color"
                  value={layer.color}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onChangeColor(layer.id, e.target.value)}
                  className="w-4 h-4 rounded cursor-pointer border-none bg-transparent"
                  title="Alterar Cor da Camada"
                />

                {/* Layer Name */}
                <span className="truncate text-[11px]">{layer.name}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add New Layer Button */}
      <button
        onClick={onAddLayer}
        className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs font-medium transition-colors border border-zinc-700/80"
      >
        <Plus className="w-3.5 h-3.5 text-cyan-400" />
        <span>Nova Camada</span>
      </button>
    </div>
  );
};
