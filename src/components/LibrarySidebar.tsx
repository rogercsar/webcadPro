import React, { useState, useMemo } from 'react';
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
  Search,
  ChevronDown,
  ChevronRight,
  Box,
  Building,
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
  id: string;
  title: string;
  icon: LucideIcon;
  items: LibraryItem[];
}

export const LibrarySidebar: React.FC<LibrarySidebarProps> = ({
  currentTool,
  onSelectTool
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Categories definitions
  const categories: LibraryCategory[] = [
    {
      id: 'obra',
      title: 'Obra & Esquadrias',
      icon: Building,
      items: [
        { id: 'DOOR', label: 'Porta', icon: DoorClosed },
        { id: 'WINDOW', label: 'Janela Correr (1.2m)', icon: AppWindow },
        { id: 'WINDOW_DOUBLE', label: 'Janela Dupla (1.5m)', icon: AppWindow },
        { id: 'WINDOW_LARGE', label: 'Janela Vitrine (2.0m)', icon: AppWindow },
        { id: 'ARCH', label: 'Arco / Abertura', icon: SquareDashed },
        { id: 'OUTLET', label: 'Ponto Elétrico', icon: Zap, color: 'text-amber-400' }
      ]
    },
    {
      id: 'pisos',
      title: 'Revestimentos & Pisos',
      icon: Grid,
      items: [
        { id: 'FLOOR_WOOD', label: 'Piso Madeira', icon: Grid, color: 'text-amber-600' },
        { id: 'FLOOR_TILE', label: 'Piso Cerâmico', icon: Grid, color: 'text-blue-400' }
      ]
    },
    {
      id: 'movel',
      title: 'Mobiliário & Decoração',
      icon: Sofa,
      items: [
        { id: 'BED', label: 'Cama', icon: Bed },
        { id: 'WARDROBE', label: 'Guarda-Roupa', icon: DoorOpen },
        { id: 'SOFA', label: 'Sofá', icon: Sofa },
        { id: 'TV', label: 'Rack com TV', icon: Tv },
        { id: 'TABLE', label: 'Mesa de Jantar', icon: UtensilsCrossed }
      ]
    },
    {
      id: 'banho_cozinha',
      title: 'Banho & Cozinha',
      icon: Bath,
      items: [
        { id: 'TOILET', label: 'Vaso Sanitário', icon: Bath },
        { id: 'SHOWER', label: 'Box / Chuveiro', icon: ShowerHead },
        { id: 'SINK_KITCHEN', label: 'Pia de Inox', icon: Droplets },
        { id: 'STOVE', label: 'Fogão Cooktop', icon: Flame, color: 'text-orange-400' },
        { id: 'FRIDGE', label: 'Geladeira', icon: Refrigerator }
      ]
    },
    {
      id: 'eletrica',
      title: 'Instalações Elétricas',
      icon: Zap,
      items: [
        { id: 'WIRE', label: 'Fiação Elétrica', icon: Activity, color: 'text-amber-400' },
        { id: 'SWITCH', label: 'Interruptor', icon: ToggleRight, color: 'text-amber-400' },
        { id: 'SOCKET', label: 'Tomada Dupla', icon: Plug, color: 'text-amber-400' },
        { id: 'LAMP', label: 'Lâmpada / Spot', icon: Lightbulb, color: 'text-amber-300' }
      ]
    },
    {
      id: 'hidraulica',
      title: 'Tubulações & Hidráulica',
      icon: Droplets,
      items: [
        { id: 'PIPE', label: 'Tubulação Água', icon: Droplets, color: 'text-blue-400' },
        { id: 'VALVE', label: 'Registro Pressão', icon: Disc, color: 'text-blue-400' },
        { id: 'TAP', label: 'Torneira', icon: Pipette, color: 'text-blue-400' }
      ]
    },
    {
      id: 'vegetacao',
      title: 'Paisagismo & Vegetação',
      icon: Trees,
      items: [
        { id: 'TREE', label: 'Árvore (Park)', icon: Trees, color: 'text-emerald-400' },
        { id: 'FLOWER', label: 'Flor / Vaso', icon: Flower2, color: 'text-pink-400' }
      ]
    }
  ];

  // Track expanded accordion categories
  const [openCategoryIds, setOpenCategoryIds] = useState<string[]>(
    categories.map((c) => c.id)
  );

  const toggleCategory = (catId: string) => {
    setOpenCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  // Filter categories and items based on search query
  const filteredCategories = useMemo(() => {
    return categories
      .map((cat) => {
        if (!searchQuery.trim()) return cat;
        const matchingItems = cat.items.filter((item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase())
        );
        return { ...cat, items: matchingItems };
      })
      .filter((cat) => cat.items.length > 0);
  }, [searchQuery]);

  return (
    <aside className="w-52 bg-zinc-900/95 border-l border-zinc-800 flex flex-col h-full z-10 select-none shadow-xl backdrop-blur-md">
      {/* Header Title & Search Bar */}
      <div className="p-2 border-b border-zinc-800 flex flex-col gap-1.5 bg-zinc-950/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-zinc-100 font-bold text-[11px]">
            <Box className="w-3.5 h-3.5 text-cyan-400" />
            <span>Objetos CAD</span>
          </div>
          <span className="text-[9px] text-cyan-400 bg-cyan-950/80 border border-cyan-800/80 px-1 py-0.2 rounded font-mono font-semibold">
            BIM
          </span>
        </div>

        {/* Search Field */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar objeto..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-md pl-7 pr-2 py-1 text-[10px] text-zinc-200 focus:outline-none focus:border-cyan-500 placeholder-zinc-500"
          />
          <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-1.5" />
        </div>
      </div>

      {/* Accordion Categories List (Compact 2-column Grid of Objects) */}
      <div className="flex-1 overflow-y-auto p-1.5 flex flex-col gap-1.5 text-xs">
        {filteredCategories.length === 0 ? (
          <div className="p-3 text-center text-zinc-500 text-[10px]">
            Nenhum objeto encontrado.
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const isOpen = openCategoryIds.includes(cat.id) || searchQuery.trim().length > 0;
            const CatIcon = cat.icon;

            return (
              <div
                key={cat.id}
                className="bg-zinc-950/60 border border-zinc-800/80 rounded-lg overflow-hidden"
              >
                {/* Category Submenu Accordion Header */}
                <button
                  onClick={() => toggleCategory(cat.id)}
                  className="w-full px-2 py-1.5 bg-zinc-900/90 hover:bg-zinc-800/80 flex items-center justify-between text-zinc-200 font-medium text-[10px] transition-colors border-b border-zinc-800/50"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CatIcon className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    <span className="truncate">{cat.title}</span>
                    <span className="text-[8px] bg-zinc-800 text-zinc-400 px-1 py-0.2 rounded-full font-mono flex-shrink-0">
                      {cat.items.length}
                    </span>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="w-3 h-3 text-zinc-400 flex-shrink-0 ml-1" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-zinc-400 flex-shrink-0 ml-1" />
                  )}
                </button>

                {/* Submenu Grid (2 compact items per row) */}
                {isOpen && (
                  <div className="p-1 grid grid-cols-2 gap-1 bg-zinc-950/40">
                    {cat.items.map((item) => {
                      const IconComp = item.icon;
                      const isActive = currentTool === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => onSelectTool(item.id)}
                          className={`p-1.5 rounded flex flex-col items-center justify-center transition-all text-center border ${
                            isActive
                              ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500 shadow-sm font-bold'
                              : 'bg-zinc-900/80 border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                          }`}
                          title={`Inserir ${item.label}`}
                        >
                          <IconComp className={`w-3.5 h-3.5 mb-1 ${item.color || 'text-cyan-400'}`} />
                          <span className="text-[9px] font-medium leading-tight line-clamp-2">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
