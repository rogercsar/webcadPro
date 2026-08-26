import React from 'react';
import {
  DoorClosed,
  AppWindow,
  SquareDashed,
  Zap,
  Grid,
  Bed,
  DoorOpen,
  Sofa,
  Tv,
  UtensilsCrossed,
  Bath,
  ShowerHead,
  Flame,
  Refrigerator,
  Activity,
  ToggleRight,
  Plug,
  Lightbulb,
  Droplets,
  Disc,
  Pipette,
  Trees,
  Flower2,
  LucideIcon
} from 'lucide-react';
import { ToolType } from '../lib/types';

interface LibrarySidebarProps {
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
}

interface LibraryItem {
  id: ToolType;
  label: string;
  icon: LucideIcon;
  color?: string;
}

interface LibraryCategory {
  title: string;
  items: LibraryItem[];
}

export const LibrarySidebar: React.FC<LibrarySidebarProps> = ({
  currentTool,
  onSelectTool
}) => {
  const categories: LibraryCategory[] = [
    {
      title: 'Obra',
      items: [
        { id: 'DOOR', label: 'Porta', icon: DoorClosed },
        { id: 'WINDOW', label: 'Janela de Correr (1.2m)', icon: AppWindow },
        { id: 'WINDOW_DOUBLE', label: 'Janela Dupla (1.5m)', icon: AppWindow },
        { id: 'WINDOW_LARGE', label: 'Janela Vitrine (2.0m)', icon: AppWindow },
        { id: 'ARCH', label: 'Arco / Abertura', icon: SquareDashed },
        { id: 'OUTLET', label: 'Ponto Elétrico', icon: Zap, color: 'text-amber-400' }
      ]
    },
    {
      title: 'Pisos',
      items: [
        { id: 'FLOOR_WOOD', label: 'Piso Madeira', icon: Grid, color: 'text-amber-600' },
        { id: 'FLOOR_TILE', label: 'Piso Frio', icon: Grid, color: 'text-blue-400' }
      ]
    },
    {
      title: 'Móvel',
      items: [
        { id: 'BED', label: 'Cama', icon: Bed },
        { id: 'WARDROBE', label: 'Guarda-Roupa', icon: DoorOpen },
        { id: 'SOFA', label: 'Sofá', icon: Sofa },
        { id: 'TV', label: 'Rack com TV', icon: Tv },
        { id: 'TABLE', label: 'Mesa', icon: UtensilsCrossed }
      ]
    },
    {
      title: 'Banho & Cozinha',
      items: [
        { id: 'TOILET', label: 'Vaso Sanitário', icon: Bath },
        { id: 'SHOWER', label: 'Box / Chuveiro', icon: ShowerHead },
        { id: 'SINK_KITCHEN', label: 'Pia', icon: Droplets },
        { id: 'STOVE', label: 'Fogão', icon: Flame, color: 'text-orange-400' },
        { id: 'FRIDGE', label: 'Geladeira', icon: Refrigerator }
      ]
    },
    {
      title: 'Elétrica',
      items: [
        { id: 'WIRE', label: 'Fiação', icon: Activity, color: 'text-amber-400' },
        { id: 'SWITCH', label: 'Interruptor', icon: ToggleRight, color: 'text-amber-400' },
        { id: 'SOCKET', label: 'Tomada', icon: Plug, color: 'text-amber-400' },
        { id: 'LAMP', label: 'Lâmpada', icon: Lightbulb, color: 'text-amber-300' }
      ]
    },
    {
      title: 'Hidráulica',
      items: [
        { id: 'PIPE', label: 'Tubulação', icon: Droplets, color: 'text-blue-400' },
        { id: 'VALVE', label: 'Registro', icon: Disc, color: 'text-blue-400' },
        { id: 'TAP', label: 'Torneira', icon: Pipette, color: 'text-blue-400' }
      ]
    },
    {
      title: 'Vegetação',
      items: [
        { id: 'TREE', label: 'Árvore (Park)', icon: Trees, color: 'text-emerald-400' },
        { id: 'FLOWER', label: 'Flor (Florist)', icon: Flower2, color: 'text-pink-400' }
      ]
    }
  ];

  return (
    <aside className="w-20 bg-zinc-900/95 border-l border-zinc-800 flex flex-col items-center py-3 overflow-y-auto z-10 select-none">
      {categories.map((cat, cIdx) => (
        <div key={cIdx} className="w-full flex flex-col items-center mb-4">
          <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold mb-1 text-center px-1">
            {cat.title}
          </span>
          <div className="flex flex-col gap-1 w-full px-1.5">
            {cat.items.map((item) => {
              const IconComp = item.icon;
              const isActive = currentTool === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTool(item.id)}
                  className={`w-full py-1.5 px-1 rounded flex flex-col items-center justify-center transition-all ${
                    isActive
                      ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/50 shadow-lg shadow-cyan-900/20'
                      : 'hover:bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                  }`}
                  title={`Inserir ${item.label}`}
                >
                  <IconComp className={`w-4 h-4 ${item.color || ''}`} />
                  <span className="text-[8px] font-medium mt-1 truncate max-w-full text-center leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
          {cIdx < categories.length - 1 && (
            <div className="w-10 h-px bg-zinc-800/80 my-2" />
          )}
        </div>
      ))}
    </aside>
  );
};
