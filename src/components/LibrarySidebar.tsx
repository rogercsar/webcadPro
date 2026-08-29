import React, { useState, useMemo, useEffect } from 'react';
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
  Home,
  Warehouse,
  Columns,
  Plus,
  Package,
  Trash2,
  Car,
  Truck,
  Bike,
  Mountain,
  Gamepad2,
  UserCheck,
  Target,
  Flag,
  BoxSelect,
  Copy,
  Scissors,
  ArrowRight,
  Hexagon,
  Compass,
  Crosshair,
  PenTool,
  Ruler,
  Type,
  LucideIcon
} from 'lucide-react';
import { ToolType, ProjectType } from '../lib/types';
import { ImportObjectModal, CustomImportedItem } from './ImportObjectModal';
import {
  saveCustomItemToDB,
  getCustomItemsFromDB,
  deleteCustomItemFromDB
} from '../lib/storage';

interface LibrarySidebarProps {
  currentTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  projectType?: ProjectType;
}

interface LibraryItem {
  id: ToolType;
  customId?: string;
  label: string;
  icon: LucideIcon;
  color?: string;
  isCustom?: boolean;
  glbModelUrl?: string;
}

interface LibraryCategory {
  id: string;
  title: string;
  icon: LucideIcon;
  items: LibraryItem[];
}

export const LibrarySidebar: React.FC<LibrarySidebarProps> = ({
  currentTool,
  onSelectTool,
  projectType = 'architecture'
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Load persistent custom items from IndexedDB / Storage
  const [customItems, setCustomItems] = useState<CustomImportedItem[]>([]);

  React.useEffect(() => {
    getCustomItemsFromDB().then((items) => {
      if (items && Array.isArray(items)) {
        setCustomItems(items);
      }
    });
  }, []);

  const handleAddCustomItem = (newItem: CustomImportedItem) => {
    saveCustomItemToDB(newItem);
    setCustomItems((prev) => [...prev.filter((i) => i.id !== newItem.id), newItem]);
  };

  const handleBatchImportCustomItems = (newItems: CustomImportedItem[]) => {
    newItems.forEach((item) => saveCustomItemToDB(item));
    setCustomItems((prev) => [...prev, ...newItems]);
  };

  // Base built-in categories definitions
  const categories: LibraryCategory[] = useMemo(() => {
    const baseCats: LibraryCategory[] = [
      {
        id: 'autocad_2d',
        title: 'Desenho 2D & AutoCAD',
        icon: PenTool,
        items: [
          { id: 'LINE', label: 'Linha Reta (L / LINE)', icon: PenTool, color: 'text-cyan-400' },
          { id: 'POLYLINE', label: 'Polilinha (PL / PLINE)', icon: Compass, color: 'text-cyan-300' },
          { id: 'RECTANGLE', label: 'Retângulo (REC / RECTANG)', icon: SquareDashed, color: 'text-blue-400' },
          { id: 'CIRCLE', label: 'Círculo (C / CIRCLE)', icon: Disc, color: 'text-emerald-400' },
          { id: 'ARC', label: 'Arco 3 Pontos (A / ARC)', icon: Compass, color: 'text-amber-400' },
          { id: 'HATCH', label: 'Hachuras (H / HATCH)', icon: Grid, color: 'text-zinc-300' },
          { id: 'DIMENSION_LINEAR', label: 'Cota Linear (DIM)', icon: Ruler, color: 'text-amber-400' },
          { id: 'DIMENSION_ALIGNED', label: 'Cota Alinhada (DAL)', icon: Ruler, color: 'text-amber-500' },
          { id: 'LEADER', label: 'Linha de Chamada (LEAD)', icon: ArrowRight, color: 'text-cyan-400' },
          { id: 'LEVEL_PLAN', label: 'Cota de Nível Planta (+0.15)', icon: Target, color: 'text-amber-400' },
          { id: 'SECTION_LINE', label: 'Linha de Corte A-A', icon: Scissors, color: 'text-sky-400' },
          { id: 'DRAWING_TITLE', label: 'Título com Escala', icon: Type, color: 'text-zinc-200' },
          { id: 'TRIM', label: 'Aparar / Recorte (TR / TRIM)', icon: Scissors, color: 'text-rose-400' },
          { id: 'EXTEND', label: 'Estender (EX / EXTEND)', icon: ArrowRight, color: 'text-sky-400' },
          { id: 'OFFSET', label: 'Deslocamento (O / OFFSET)', icon: Copy, color: 'text-indigo-400' },
          { id: 'FILLET', label: 'Concordância (F / FILLET)', icon: Hexagon, color: 'text-cyan-400' },
          { id: 'BREAK', label: 'Quebrar em 2 pts (BR / BREAK)', icon: Scissors, color: 'text-amber-400' }
        ]
      },
      {
        id: 'gamedev',
        title: 'Game Level & Entidades',
        icon: Gamepad2,
        items: [
          { id: 'PLAYER_SPAWN', label: 'Player Spawn (Inicial)', icon: UserCheck, color: 'text-emerald-400' },
          { id: 'ENEMY_SPAWN', label: 'Enemy Spawn (Inimigo)', icon: Target, color: 'text-red-400' },
          { id: 'CHECKPOINT', label: 'Checkpoint (Bandeira)', icon: Flag, color: 'text-amber-400' },
          { id: 'TRIGGER_BOX', label: 'Trigger Box (Colisão)', icon: BoxSelect, color: 'text-cyan-400' }
        ]
      },
      {
        id: 'terrenos',
        title: 'Terrenos & Chão Base',
        icon: Mountain,
        items: [
          { id: 'TERRAIN_GRASS', label: 'Terreno: Grama / Jardim', icon: Mountain, color: 'text-emerald-400' },
          { id: 'TERRAIN_EARTH', label: 'Terreno: Terra / Solo', icon: Mountain, color: 'text-amber-600' },
          { id: 'TERRAIN_CONCRETE', label: 'Terreno: Cimento / Calçada', icon: Mountain, color: 'text-zinc-300' },
          { id: 'TERRAIN_ASPHALT', label: 'Terreno: Asfalto / Vaga', icon: Mountain, color: 'text-zinc-500' },
          { id: 'TERRAIN_TILES', label: 'Terreno: Piso Cerâmico', icon: Grid, color: 'text-cyan-400' },
          { id: 'TERRAIN_WOOD', label: 'Terreno: Deck Madeira', icon: Grid, color: 'text-amber-500' }
        ]
      },
      {
        id: 'veiculos',
        title: 'Veículos & Garagem',
        icon: Car,
        items: [
          { id: 'CAR_SEDAN', label: 'Carro Sedã (4.5m)', icon: Car, color: 'text-cyan-400' },
          { id: 'CAR_SUV', label: 'Carro SUV (4.8m)', icon: Car, color: 'text-indigo-400' },
          { id: 'MOTORCYCLE', label: 'Motocicleta (2.0m)', icon: Bike, color: 'text-amber-400' },
          { id: 'PICKUP_TRUCK', label: 'Camionete (5.2m)', icon: Truck, color: 'text-emerald-400' },
          { id: 'BICYCLE', label: 'Bicicleta (1.8m)', icon: Bike, color: 'text-pink-400' }
        ]
      },
      {
        id: 'portoes',
        title: 'Portões & Grades',
        icon: DoorClosed,
        items: [
          { id: 'GATE_SWING_SINGLE', label: 'Portão de Abrir Simples (1.2m)', icon: DoorClosed, color: 'text-amber-400' },
          { id: 'GATE_SWING_DOUBLE', label: 'Portão de Abrir Duplo (2.4m)', icon: DoorOpen, color: 'text-amber-500' },
          { id: 'GATE_SLIDING_LARGE', label: 'Portão Deslizante (3.0m)', icon: Columns, color: 'text-zinc-300' },
          { id: 'GATE_AUTOMATIC_LARGE', label: 'Portão Automático (4.0m)', icon: Columns, color: 'text-cyan-400' }
        ]
      },
      {
        id: 'agua_piscinas',
        title: 'Água, Piscinas & Lazer',
        icon: Droplets,
        items: [
          { id: 'POOL_INGROUND_TILE', label: 'Piscina Alvenaria (Cerâmica 6x3m)', icon: Droplets, color: 'text-cyan-400' },
          { id: 'POOL_RAISED_FIBER', label: 'Piscina Fibra Elevada (Deck)', icon: Droplets, color: 'text-blue-400' },
          { id: 'POOL_ROUND_SPA', label: 'Spa / Jacuzzi Hidromassagem', icon: Droplets, color: 'text-emerald-400' },
          { id: 'RIVER_STREAM', label: 'Rio / Riacho Natural (10m)', icon: Droplets, color: 'text-sky-400' },
          { id: 'OCEAN_BEACH', label: 'Mar & Faixa de Praia (16x10m)', icon: Mountain, color: 'text-amber-400' }
        ]
      },
      {
        id: 'telhados',
        title: 'Telhados & Coberturas (Modelos)',
        icon: Home,
        items: [
          { id: 'ROOF_CAIXOTE', label: 'Telhado Caixote (Platibanda Moderna)', icon: Building, color: 'text-zinc-200' },
          { id: 'ROOF_HIPPED', label: 'Telhado 4 Águas (Colonial / 4 Slopes)', icon: Home, color: 'text-amber-500' },
          { id: 'ROOF_GABLE', label: 'Telhado 2 Águas (Gable Roof)', icon: Home, color: 'text-amber-400' },
          { id: 'ROOF_SHED', label: 'Telhado 1 Água (Meia-Água)', icon: Home, color: 'text-orange-400' },
          { id: 'ROOF_MANSARD', label: 'Telhado Mansarda Clássico', icon: Building, color: 'text-purple-400' },
          { id: 'ROOF_GLASS', label: 'Cobertura de Vidro / Pergolado', icon: Grid, color: 'text-cyan-400' }
        ]
      },
      {
        id: 'estruturas',
        title: 'Estruturas & Pilares',
        icon: Columns,
        items: [
          { id: 'SOFA', label: 'Casa Unifamiliar', icon: Home, color: 'text-indigo-400' },
          { id: 'SOFA', label: 'Edifício Residencial', icon: Building, color: 'text-cyan-400' },
          { id: 'SOFA', label: 'Galpão Estruturado', icon: Warehouse, color: 'text-amber-400' },
          { id: 'SOFA', label: 'Pilar / Coluna', icon: Columns, color: 'text-zinc-300' }
        ]
      },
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
        id: 'cad_tools',
        title: 'Ferramentas CAD Avançadas',
        icon: Columns,
        items: [
          { id: 'OFFSET', label: 'Offset Parede / Copiar Paralela', icon: Copy, color: 'text-indigo-400' },
          { id: 'TRIM', label: 'Trim / Aparar', icon: Scissors, color: 'text-rose-400' },
          { id: 'EXTEND', label: 'Extend / Estender', icon: ArrowRight, color: 'text-sky-400' },
          { id: 'POLYGON_FREEHAND', label: 'Polígono Livre / Massas 3D', icon: Hexagon, color: 'text-emerald-400' }
        ]
      },
      {
        id: 'tech_symbols',
        title: 'Símbolos Técnicos & Games',
        icon: Compass,
        items: [
          { id: 'SYMBOL_NORTH', label: 'Seta de Norte Verdadeiro', icon: Compass, color: 'text-zinc-200' },
          { id: 'SYMBOL_SECTION', label: 'Marcador de Corte / Seção', icon: Scissors, color: 'text-orange-400' },
          { id: 'SYMBOL_SPAWN', label: 'Player Spawn (Game Start)', icon: Crosshair, color: 'text-red-500' },
          { id: 'SYMBOL_LIGHT', label: 'Luz Pontual (Point Light)', icon: Lightbulb, color: 'text-yellow-400' }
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

    // Merge custom imported items into their respective categories
    if (customItems.length > 0) {
      customItems.forEach((cItem) => {
        const targetCat = baseCats.find((cat) => cat.id === cItem.category);
        const mappedItem: LibraryItem = {
          id: cItem.id,
          customId: cItem.id,
          label: cItem.label,
          icon: Package,
          color: cItem.color || 'text-cyan-400',
          isCustom: true,
          glbModelUrl: cItem.glbModelUrl
        };
        if (targetCat) {
          targetCat.items.push(mappedItem);
        } else {
          let customCat = baseCats.find((cat) => cat.id === 'importados');
          if (!customCat) {
            customCat = {
              id: 'importados',
              title: 'Objetos Importados',
              icon: Package,
              items: []
            };
            baseCats.push(customCat);
          }
          customCat.items.push(mappedItem);
        }
      });
    }

    // Sort / Prioritize categories based on projectType
    const priorityOrder: Record<ProjectType, string[]> = {
      games: ['tech_symbols', 'gamedev', 'terrenos', 'estruturas', 'veiculos', 'cad_tools', 'importados'],
      engineering: ['cad_tools', 'estruturas', 'tech_symbols', 'mep_eletrica', 'mep_hidraulica', 'veiculos', 'obra', 'terrenos', 'importados'],
      architecture: ['autocad_2d', 'cad_tools', 'estruturas', 'obra', 'pisos', 'tech_symbols', 'terrenos', 'vegetacao', 'importados'],
      interior_design: ['autocad_2d', 'pisos', 'obra', 'estruturas', 'importados']
    };

    const order = priorityOrder[projectType] || priorityOrder.architecture;
    baseCats.sort((a, b) => {
      const idxA = order.indexOf(a.id);
      const idxB = order.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });

    return baseCats;
  }, [customItems, projectType]);

  const handleRemoveCustomItem = (e: React.MouseEvent, customId?: string) => {
    e.stopPropagation();
    if (!customId) return;
    deleteCustomItemFromDB(customId);
    setCustomItems((prev) => prev.filter((item) => item.id !== customId));
  };

  // Track expanded accordion categories (by default prioritize the first category)
  const [openCategoryIds, setOpenCategoryIds] = useState<string[]>([]);

  useEffect(() => {
    if (projectType === 'games') {
      setOpenCategoryIds(['tech_symbols', 'gamedev']);
    } else if (projectType === 'engineering') {
      setOpenCategoryIds(['cad_tools', 'estruturas']);
    } else {
      setOpenCategoryIds(['autocad_2d', 'cad_tools', 'estruturas']);
    }
  }, [projectType]);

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
  }, [categories, searchQuery]);

  // Automatically close open accordion categories when clicking anywhere else on screen
  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.library-sidebar-container')) {
        setOpenCategoryIds([]);
      }
    };
    if (openCategoryIds.length > 0) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openCategoryIds]);

  const projectTypeLabels: Record<ProjectType, { label: string; color: string }> = {
    architecture: { label: 'Arquitetura', color: 'bg-emerald-950 text-emerald-300 border-emerald-800' },
    engineering: { label: 'Engenharia', color: 'bg-cyan-950 text-cyan-300 border-cyan-800' },
    games: { label: 'Games', color: 'bg-purple-950 text-purple-300 border-purple-800' },
    interior_design: { label: 'Interiores', color: 'bg-pink-950 text-pink-300 border-pink-800' }
  };

  return (
    <aside className="library-sidebar-container w-52 bg-zinc-900/95 border-l border-zinc-800 flex flex-col h-full z-10 select-none shadow-xl backdrop-blur-md">
      {/* Header Title, Search Bar & Import Object Button */}
      <div className="p-2 border-b border-zinc-800 flex flex-col gap-1.5 bg-zinc-950/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-zinc-100 font-bold text-[11px]">
            <Box className="w-3.5 h-3.5 text-cyan-400" />
            <span>Objetos CAD</span>
          </div>

          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase font-semibold border ${projectTypeLabels[projectType]?.color || 'bg-zinc-800 text-zinc-300 border-zinc-700'}`}>
            {projectTypeLabels[projectType]?.label || 'CAD'}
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

        {/* Import New Custom Object Button */}
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="w-full py-1 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 hover:border-cyan-500 text-cyan-300 rounded font-semibold text-[10px] flex items-center justify-center gap-1 transition-colors shadow-sm cursor-pointer"
          title="Importar novo objeto tipo porta, janela, móvel, piso ou planta"
        >
          <Plus className="w-3 h-3 text-cyan-400" />
          <span>Importar Novo Objeto</span>
        </button>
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
                    {cat.items.map((item, iIdx) => {
                      const IconComp = item.icon;
                      const isActive = currentTool === item.id;

                      return (
                        <div
                          key={`${item.id}_${iIdx}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectTool(item.id)}
                          className={`p-1.5 rounded flex flex-col items-center justify-center transition-all text-center border relative cursor-pointer ${
                            isActive
                              ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500 shadow-sm font-bold'
                              : 'bg-zinc-900/80 border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                          }`}
                          title={`Inserir ${item.label}`}
                        >
                          {item.isCustom && item.customId && (
                            <button
                              type="button"
                              onClick={(e) => handleRemoveCustomItem(e, item.customId)}
                              className="absolute top-0.5 right-0.5 p-0.5 hover:bg-red-950/80 text-zinc-500 hover:text-red-400 rounded transition-colors z-10"
                              title="Excluir este objeto da biblioteca"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          )}
                          <IconComp className={`w-3.5 h-3.5 mb-1 ${item.color || 'text-cyan-400'}`} />
                          <span className="text-[9px] font-medium leading-tight line-clamp-2">
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal for Importing Custom Objects */}
      <ImportObjectModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onAddItem={handleAddCustomItem}
        onBatchImport={handleBatchImportCustomItems}
      />
    </aside>
  );
};
