import React, { useState } from 'react';
import { ItemObject, FloorPolygon, RoofPolygon, RoofType, BimMetadata, Layer } from '../lib/types';
import {
  Sliders,
  Layers,
  Tag,
  DollarSign,
  Box,
  Type,
  Palette,
  Upload,
  AlignLeft,
  AlignCenter,
  AlignRight,
  MoveHorizontal,
  MoveVertical,
  Group,
  Ungroup,
  Trash2,
  Home,
  ListTree,
  Search,
  Zap,
  Droplets,
  DoorOpen,
  Boxes,
  Trees,
  Footprints,
  FileText,
  ChevronRight,
  Eye,
  CheckCircle2
} from 'lucide-react';

import { uploadToSupabaseBucket } from '../lib/storage';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';

interface SelectedWallInfo {
  index: number;
  length: number;
  height: number;
  thickness: number;
  texture?: string;
  layerId?: string;
}

interface SelectedTextInfo {
  id: string;
  label: string;
  x: number;
  y: number;
  layerId?: string;
}

interface PropertiesPanelProps {
  engine?: CadCanvasEngine | null;
  selectedItem?: ItemObject;
  selectedFloor?: FloorPolygon;
  selectedWall?: SelectedWallInfo;
  selectedText?: SelectedTextInfo;
  selectedRoof?: RoofPolygon;
  selectedCount?: number;
  layers?: Layer[];
  onUpdateBim?: (metadata: BimMetadata) => void;
  onUpdateLayer?: (layerId: string) => void;
  onUpdateText?: (label: string) => void;
  onUpdateWallProperties?: (height: number, thickness: number) => void;
  onUpdateRoofProperties?: (roofType: RoofType, pitch: number, overhang: number) => void;
  onAlign?: (type: 'left' | 'right' | 'top' | 'bottom' | 'h-center' | 'v-center') => void;
  onDistribute?: (direction: 'horizontal' | 'vertical') => void;
  onGroup?: () => void;
  onUngroup?: () => void;
  onDeleteSelection?: () => void;
  onSelectEntity?: (type: 'item' | 'wall' | 'roof' | 'floor' | 'hosted' | 'line' | 'text' | 'dim', index: number) => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  engine,
  selectedItem,
  selectedFloor,
  selectedWall,
  selectedText,
  selectedRoof,
  selectedCount = 0,
  layers = [],
  onUpdateBim,
  onUpdateLayer,
  onUpdateText,
  onUpdateWallProperties,
  onUpdateRoofProperties,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onDeleteSelection,
  onSelectEntity
}) => {
  const [activeTab, setActiveTab] = useState<'properties' | 'scene_objects'>('properties');
  const [searchFilter, setSearchFilter] = useState('');
  const [projectVal, setProjectVal] = useState('RESIDÊNCIA UNIFAMILIAR');
  const [contentVal, setContentVal] = useState('PLANTA BAIXA - LAYOUT');
  const [authorVal, setAuthorVal] = useState('ARQ. VOCÊ');
  const [dateVal, setDateVal] = useState('HOJE');
  const [scaleVal, setScaleVal] = useState('1:50');
  const [sheetVal, setSheetVal] = useState('01/01');

  const hasSelection = selectedItem || selectedFloor || selectedWall || selectedText || selectedRoof;

  // Total scene count
  const totalSceneCount =
    (engine?.chains.length || 0) +
    (engine?.hostedObjs.length || 0) +
    (engine?.roofs.length || 0) +
    (engine?.floors.length || 0) +
    (engine?.items.length || 0) +
    (engine?.lines.length || 0) +
    (engine?.texts.length || 0) +
    (engine?.dimensions.length || 0);

  const currentLayerId =
    selectedItem?.layerId ||
    selectedFloor?.layerId ||
    selectedWall?.layerId ||
    selectedText?.layerId ||
    'layer-alvenaria';
  const targetBim = selectedItem?.bimData || selectedFloor?.bimData || (selectedWall ? { texture: selectedWall.texture } : {});

  const handleCustomTextureFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const publicUrl = await uploadToSupabaseBucket(file, file.name);
      if (publicUrl) {
        onUpdateBim?.({
          ...targetBim,
          texture: publicUrl,
          textureRepeatX: targetBim.textureRepeatX || 4,
          textureRepeatY: targetBim.textureRepeatY || 4
        });
        return;
      }
    } catch (err) {
      console.warn('Supabase texture upload notice:', err);
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      if (evt.target?.result) {
        onUpdateBim?.({
          ...targetBim,
          texture: evt.target.result as string,
          textureRepeatX: targetBim.textureRepeatX || 4,
          textureRepeatY: targetBim.textureRepeatY || 4
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-64 bg-zinc-900/90 border-r border-zinc-800 p-3 text-xs text-zinc-300 flex flex-col justify-between gap-3 select-none overflow-y-auto">
      {/* Top Header & View Tabs */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
          <button
            onClick={() => setActiveTab('properties')}
            className={`py-1.5 px-2 rounded-md font-semibold text-[10px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'properties'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Propriedades</span>
          </button>
          <button
            onClick={() => setActiveTab('scene_objects')}
            className={`py-1.5 px-2 rounded-md font-semibold text-[10px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'scene_objects'
                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            <span>Cena ({totalSceneCount})</span>
          </button>
        </div>

        {/* Tab 2: Scene Objects (Outliner) */}
        {activeTab === 'scene_objects' ? (
          <div className="flex flex-col gap-2.5">
            {/* Search filter input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-zinc-500" />
              <input
                type="text"
                placeholder="Buscar na cena (tomada, parede, telhado...)"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-8 pr-2.5 py-1 text-zinc-200 placeholder-zinc-500 text-[11px] focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* List of Scene Objects Grouped */}
            <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
              {/* 1. Walls Group */}
              {engine && engine.chains.length > 0 && (
                <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                    <Box className="w-3 h-3 text-cyan-400" /> Paredes ({engine.chains.length})
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {engine.chains.map((chain, cIdx) => {
                      const len = chain.reduce((acc, pt, i) => (i > 0 ? acc + Math.hypot(pt.x - chain[i - 1].x, pt.y - chain[i - 1].y) : 0), 0);
                      const isSelected = engine.state.selectedChainIndex === cIdx;
                      const label = `Parede #${cIdx + 1} (${len.toFixed(2)}m)`;
                      if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                      return (
                        <div
                          key={`wall_${cIdx}`}
                          onClick={() => {
                            onSelectEntity?.('wall', cIdx);
                            setActiveTab('properties');
                          }}
                          className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                            isSelected
                              ? 'bg-cyan-950/80 text-cyan-300 border-cyan-600 font-bold'
                              : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          <span className="text-[9px] text-zinc-500 font-mono">
                            H: {engine.chainProperties[cIdx]?.height || 2.8}m
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. Roofs Group */}
              {engine && engine.roofs.length > 0 && (
                <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <Home className="w-3 h-3 text-amber-400" /> Coberturas & Telhados ({engine.roofs.length})
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {engine.roofs.map((rf, rIdx) => {
                      const isSelected = engine.state.selectedRoofIndex === rIdx;
                      const label = `Telhado ${rf.roofType || '4 Águas'} (${rf.pitch || 30}%)`;
                      if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                      return (
                        <div
                          key={`roof_${rIdx}`}
                          onClick={() => {
                            onSelectEntity?.('roof', rIdx);
                            setActiveTab('properties');
                          }}
                          className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                            isSelected
                              ? 'bg-amber-950/80 text-amber-300 border-amber-600 font-bold'
                              : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          <span className="text-[9px] text-amber-400 font-mono">
                            Beiral: {rf.overhang || 0.5}m
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Floors Group */}
              {engine && engine.floors.length > 0 && (
                <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                    <Footprints className="w-3 h-3 text-indigo-400" /> Pisos & Ambientes ({engine.floors.length})
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {engine.floors.map((fl, fIdx) => {
                      const isSelected = engine.state.selectedFloorIndex === fIdx;
                      const label = fl.label ? `${fl.label} (${fl.type})` : `Piso #${fIdx + 1} (${fl.type})`;
                      if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                      return (
                        <div
                          key={`floor_${fIdx}`}
                          onClick={() => {
                            onSelectEntity?.('floor', fIdx);
                            setActiveTab('properties');
                          }}
                          className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                            isSelected
                              ? 'bg-indigo-950/80 text-indigo-300 border-indigo-600 font-bold'
                              : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          <span className="text-[9px] text-indigo-400 font-mono uppercase">{fl.zone || 'social'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Hosted Doors & Windows */}
              {engine && engine.hostedObjs.length > 0 && (
                <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                  <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1">
                    <DoorOpen className="w-3 h-3 text-sky-400" /> Esquadrias ({engine.hostedObjs.length})
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {engine.hostedObjs.map((h, hIdx) => {
                      const isSelected = engine.state.selectedHostedIndex === hIdx;
                      const label = `${h.type.replace(/_/g, ' ')} #${hIdx + 1}`;
                      if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                      return (
                        <div
                          key={`hosted_${hIdx}`}
                          onClick={() => {
                            onSelectEntity?.('hosted', hIdx);
                            setActiveTab('properties');
                          }}
                          className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                            isSelected
                              ? 'bg-sky-950/80 text-sky-300 border-sky-600 font-bold'
                              : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          <span className="text-[9px] text-sky-400 font-mono">Parede #{h.chainIdx + 1}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. Electrical & Hydraulic MEP Items */}
              {engine &&
                engine.items.filter((it) =>
                  ['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) =>
                    it.type.includes(k)
                  )
                ).length > 0 && (
                  <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-400" /> Instalações MEP ({engine.items.filter((it) => ['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) => it.type.includes(k))).length})
                    </span>
                    <div className="flex flex-col gap-1 mt-0.5">
                      {engine.items.map((it, itIdx) => {
                        const isMep = ['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) =>
                          it.type.includes(k)
                        );
                        if (!isMep) return null;
                        const isSelected = engine.state.selectedItemIndex === itIdx;
                        const label = `${it.type.replace(/_/g, ' ')}`;
                        if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                        const isElec = ['SWITCH', 'SOCKET', 'LAMP', 'WIRE', 'BREAKER_BOX'].some((k) => it.type.includes(k));

                        return (
                          <div
                            key={`mep_${itIdx}`}
                            onClick={() => {
                              onSelectEntity?.('item', itIdx);
                              setActiveTab('properties');
                            }}
                            className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                              isSelected
                                ? 'bg-amber-950/80 text-amber-300 border-amber-600 font-bold'
                                : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              {isElec ? <Zap className="w-3 h-3 text-amber-400 flex-shrink-0" /> : <Droplets className="w-3 h-3 text-blue-400 flex-shrink-0" />}
                              {label}
                            </span>
                            <span className="text-[9px] text-zinc-500 font-mono">
                              ({it.x.toFixed(1)}, {it.y.toFixed(1)})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* 6. Other Furniture, Blocks & Terrains */}
              {engine &&
                engine.items.filter(
                  (it) =>
                    !['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) =>
                      it.type.includes(k)
                    )
                ).length > 0 && (
                  <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                      <Boxes className="w-3 h-3 text-emerald-400" /> Mobiliário & Terrenos ({engine.items.filter((it) => !['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) => it.type.includes(k))).length})
                    </span>
                    <div className="flex flex-col gap-1 mt-0.5">
                      {engine.items.map((it, itIdx) => {
                        const isMep = ['SWITCH', 'SOCKET', 'LAMP', 'VALVE', 'TAP', 'PIPE', 'WIRE', 'BREAKER_BOX'].some((k) =>
                          it.type.includes(k)
                        );
                        if (isMep) return null;
                        const isSelected = engine.state.selectedItemIndex === itIdx;
                        const label = `${it.type.replace(/_/g, ' ')}`;
                        if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                        return (
                          <div
                            key={`item_${itIdx}`}
                            onClick={() => {
                              onSelectEntity?.('item', itIdx);
                              setActiveTab('properties');
                            }}
                            className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                              isSelected
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600 font-bold'
                                : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                            }`}
                          >
                            <span className="truncate">{label}</span>
                            <span className="text-[9px] text-zinc-500 font-mono">
                              ({it.x.toFixed(1)}, {it.y.toFixed(1)})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* 7. CAD 2D Lines & Annotations */}
              {engine && (engine.lines.length > 0 || engine.texts.length > 0 || engine.dimensions.length > 0) && (
                <div className="flex flex-col gap-1 bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                    <FileText className="w-3 h-3 text-zinc-400" /> Desenho 2D & Cotas ({engine.lines.length + engine.texts.length + engine.dimensions.length})
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {engine.lines.map((l, lIdx) => {
                      const isSelected = engine.state.selectedLineIndex === lIdx;
                      const label = `Linha #${lIdx + 1} (${Math.hypot(l.x2 - l.x1, l.y2 - l.y1).toFixed(2)}m)`;
                      if (searchFilter && !label.toLowerCase().includes(searchFilter.toLowerCase())) return null;

                      return (
                        <div
                          key={`line_${lIdx}`}
                          onClick={() => {
                            onSelectEntity?.('line', lIdx);
                            setActiveTab('properties');
                          }}
                          className={`px-2 py-1.5 rounded flex items-center justify-between text-[10px] font-medium transition-colors cursor-pointer border ${
                            isSelected
                              ? 'bg-cyan-950/80 text-cyan-300 border-cyan-600 font-bold'
                              : 'bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 border-zinc-800/60'
                          }`}
                        >
                          <span className="truncate">{label}</span>
                          <span className="text-[9px] text-zinc-500 font-mono">2D</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {totalSceneCount === 0 && (
                <div className="py-8 text-center text-zinc-500 text-xs flex flex-col items-center justify-center gap-1">
                  <Boxes className="w-6 h-6 opacity-30 text-zinc-400" />
                  <span>Nenhum objeto adicionado ao desenho ainda.</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab 1: Properties Editor View */
          <div className="flex flex-col gap-4">
            {!hasSelection ? (
              <div className="py-6 text-xs text-zinc-500 flex flex-col items-center justify-center text-center select-none">
                <Sliders className="w-8 h-8 mb-2 opacity-30 text-zinc-400" />
                <span>Selecione uma parede, texto, tomada ou piso para ver e editar suas propriedades.</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 text-zinc-100 font-semibold">
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  <span>Propriedades BIM & Camada</span>
                </div>

                {/* Layer Selector */}
                {layers.length > 0 && (
                  <div className="flex flex-col gap-1 bg-zinc-950 p-2.5 rounded border border-zinc-800">
                    <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-semibold uppercase tracking-wider">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" /> Camada (Layer)
                    </label>
                    <select
                      value={currentLayerId}
                      onChange={(e) => onUpdateLayer?.(e.target.value)}
                      className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-cyan-300 font-medium text-xs focus:outline-none focus:border-cyan-500"
                    >
                      {layers.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Per-Object 3D Texture Selector */}
                {(selectedItem || selectedFloor || selectedWall) && (
                  <div className="flex flex-col gap-2 bg-zinc-950 p-2.5 rounded border border-zinc-800">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-semibold uppercase tracking-wider">
                        <Palette className="w-3.5 h-3.5 text-cyan-400" /> Textura 3D do Objeto
                      </label>
                      <label
                        htmlFor="custom-texture-file-input"
                        className="cursor-pointer text-[10px] text-cyan-400 hover:underline flex items-center gap-1 font-medium"
                        title="Carregar Foto/Imagem de Textura"
                      >
                        <Upload className="w-3 h-3" /> Foto...
                      </label>
                      <input
                        type="file"
                        id="custom-texture-file-input"
                        accept="image/*"
                        onChange={handleCustomTextureFile}
                        className="hidden"
                      />
                    </div>

                    <select
                      value={targetBim.texture || 'default'}
                      onChange={(e) => onUpdateBim?.({ ...targetBim, texture: e.target.value })}
                      className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-cyan-300 font-medium text-xs focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="default">Textura: Padrão (Sem Textura)</option>
                      <option value="wood">Piso / Móvel Madeira</option>
                      <option value="tile">Piso Cerâmico / Azulejo</option>
                      <option value="brick">Tijolo / Alvenaria</option>
                      <option value="marble">Mármore Nobre</option>
                      <option value="grass">Grama / Paisagismo</option>
                      {targetBim.texture && targetBim.texture.startsWith('data:') && (
                        <option value={targetBim.texture}>Imagem Customizada (Foto)</option>
                      )}
                    </select>

                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <div>
                        <label className="text-[9px] text-zinc-400 font-medium">Repetição X</label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={targetBim.textureRepeatX || 4}
                          onChange={(e) =>
                            onUpdateBim?.({
                              ...targetBim,
                              textureRepeatX: parseInt(e.target.value) || 4
                            })
                          }
                          className="bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 font-mono text-[11px] w-full"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-zinc-400 font-medium">Repetição Y</label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={targetBim.textureRepeatY || 4}
                          onChange={(e) =>
                            onUpdateBim?.({
                              ...targetBim,
                              textureRepeatY: parseInt(e.target.value) || 4
                            })
                          }
                          className="bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 font-mono text-[11px] w-full"
                        />
                      </div>
                    </div>
                  </div>
                )}

            {/* Selected Text Properties */}
            {selectedText && (
              <div className="flex flex-col gap-3">
                <div className="bg-zinc-800/50 p-2.5 rounded border border-zinc-800 flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Anotação Textual</span>
                  <span className="font-medium text-cyan-300 text-sm flex items-center gap-1">
                    <Type className="w-4 h-4 text-cyan-400" /> Texto CAD
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 font-medium">Conteúdo do Texto</label>
                  <input
                    type="text"
                    value={selectedText.label}
                    onChange={(e) => onUpdateText?.(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-zinc-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Posição X</label>
                    <input
                      type="text"
                      readOnly
                      value={selectedText.x.toFixed(2)}
                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-400 font-mono w-full"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Posição Y</label>
                    <input
                      type="text"
                      readOnly
                      value={selectedText.y.toFixed(2)}
                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-400 font-mono w-full"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Multi-Selection & Alignment / Distribution / Grouping Tools */}
            {(selectedCount > 1 || selectedItem || selectedWall || selectedFloor) && (
              <div className="bg-zinc-950 p-2.5 rounded border border-zinc-800 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                  <span>Ferramentas de Seleção</span>
                  {selectedCount > 1 && (
                    <span className="bg-cyan-950 text-cyan-400 border border-cyan-800 px-1.5 py-0.5 rounded font-mono">
                      {selectedCount} selecionados
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1">
                  <button
                    onClick={() => onAlign?.('left')}
                    title="Alinhar à Esquerda"
                    className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-cyan-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onAlign?.('h-center')}
                    title="Centralizar Horizontal"
                    className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-cyan-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onAlign?.('right')}
                    title="Alinhar à Direita"
                    className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-cyan-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDistribute?.('horizontal')}
                    title="Distribuir Horizontalmente (Espaço Igual)"
                    className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-cyan-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <MoveHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => onGroup?.()}
                    title="Agrupar Objetos Selecionados"
                    className="py-1 px-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-cyan-300 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Group className="w-3 h-3 text-cyan-400" />
                    <span>Agrupar</span>
                  </button>
                  <button
                    onClick={() => onUngroup?.()}
                    title="Desagrupar"
                    className="py-1 px-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 rounded text-zinc-300 hover:text-zinc-100 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Ungroup className="w-3 h-3 text-amber-400" />
                    <span>Desagrupar</span>
                  </button>
                  <button
                    onClick={() => onDeleteSelection?.()}
                    title="Deletar Selecionados (Del)"
                    className="py-1 px-1.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900/60 hover:border-rose-500 rounded text-rose-300 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3 h-3 text-rose-400" />
                    <span>Deletar</span>
                  </button>
                </div>
              </div>
            )}

            {/* Selected Wall Properties */}
            {selectedWall && (
              <div className="flex flex-col gap-3">
                <div className="bg-zinc-800/50 p-2.5 rounded border border-zinc-800 flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Elemento Estrutural</span>
                  <span className="font-medium text-cyan-300 text-sm flex items-center gap-1">
                    <Box className="w-4 h-4 text-cyan-400" /> Parede #{selectedWall.index + 1}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">Comprimento: {selectedWall.length.toFixed(2)}m</span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-medium">
                    <Tag className="w-3 h-3 text-cyan-400" /> Classe IFC
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="IfcWallStandardCase"
                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-zinc-300 font-mono text-[11px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Altura (m)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      max="20"
                      value={selectedWall.height}
                      onChange={(e) => {
                        const h = parseFloat(e.target.value) || 2.8;
                        onUpdateWallProperties?.(h, selectedWall.thickness);
                      }}
                      className="bg-zinc-950 border border-zinc-700 hover:border-cyan-500 focus:border-cyan-400 rounded px-2 py-1 text-cyan-300 font-mono w-full text-xs font-semibold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Largura (m)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.05"
                      max="5"
                      value={selectedWall.thickness}
                      onChange={(e) => {
                        const th = parseFloat(e.target.value) || 0.2;
                        onUpdateWallProperties?.(selectedWall.height, th);
                      }}
                      className="bg-zinc-950 border border-zinc-700 hover:border-cyan-500 focus:border-cyan-400 rounded px-2 py-1 text-cyan-300 font-mono w-full text-xs font-semibold focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Selected Item Properties */}
            {selectedItem && (
              <div className="flex flex-col gap-3">
                <div className="bg-zinc-800/50 p-2.5 rounded border border-zinc-800 flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Elemento 2D/3D</span>
                  <span className="font-medium text-cyan-300 text-sm">{selectedItem.type}</span>
                  <span className="text-[10px] text-zinc-500 font-mono">ID: {selectedItem.id}</span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-medium">
                    <Tag className="w-3 h-3 text-cyan-400" /> Tipo IFC
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={targetBim.bimType || 'IfcFurnishingElement'}
                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-zinc-300 font-mono text-[11px]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-medium">
                    <Layers className="w-3 h-3 text-cyan-400" /> Material BIM
                  </label>
                  <input
                    type="text"
                    value={targetBim.material || 'Padrão'}
                    onChange={(e) =>
                      onUpdateBim?.({ ...targetBim, material: e.target.value })
                    }
                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-zinc-200"
                  />
                </div>

                {/* 3D Dimensions & Pool Depth Controls */}
                <div className="bg-zinc-950/80 p-2.5 rounded border border-zinc-800 flex flex-col gap-2">
                  <span className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                    <Box className="w-3 h-3" /> Dimensões do Objeto (m)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] text-zinc-400 font-medium">Largura (m)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="50"
                        value={targetBim.width || (selectedItem.type === 'POOL_INGROUND_TILE' ? 4.0 : selectedItem.type === 'POOL_RAISED_FIBER' ? 2.6 : 2.0)}
                        onChange={(e) =>
                          onUpdateBim?.({ ...targetBim, width: parseFloat(e.target.value) || 4.0 })
                        }
                        className="bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 font-mono text-[11px] w-full"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-zinc-400 font-medium">Comprimento (m)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="100"
                        value={targetBim.depth || (selectedItem.type === 'POOL_INGROUND_TILE' ? 8.0 : selectedItem.type === 'POOL_RAISED_FIBER' ? 5.0 : 2.0)}
                        onChange={(e) =>
                          onUpdateBim?.({ ...targetBim, depth: parseFloat(e.target.value) || 8.0 })
                        }
                        className="bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 font-mono text-[11px] w-full"
                      />
                    </div>
                  </div>

                  {(selectedItem.type.startsWith('POOL') || selectedItem.type === 'RIVER_STREAM') && (
                    <div>
                      <label className="text-[9px] text-cyan-300 font-medium">Profundidade da Água (m)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.3"
                        max="10"
                        value={targetBim.poolDepth || (selectedItem.type === 'POOL_INGROUND_TILE' ? 1.5 : 1.2)}
                        onChange={(e) =>
                          onUpdateBim?.({ ...targetBim, poolDepth: parseFloat(e.target.value) || 1.5 })
                        }
                        className="bg-zinc-900 border border-cyan-800 rounded px-2 py-0.5 text-cyan-200 font-mono text-[11px] w-full"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 flex items-center gap-1 font-medium">
                    <DollarSign className="w-3 h-3 text-emerald-400" /> Custo Unitário (R$)
                  </label>
                  <input
                    type="number"
                    value={targetBim.cost || 0}
                    onChange={(e) =>
                      onUpdateBim?.({ ...targetBim, cost: parseFloat(e.target.value) || 0 })
                    }
                    className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-emerald-400 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Selected Floor Properties */}
            {selectedFloor && (
              <div className="flex flex-col gap-3">
                <div className="bg-zinc-800/50 p-2.5 rounded border border-zinc-800 flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Piso / Cômodo</span>
                  <span className="font-medium text-indigo-300 text-sm">{selectedFloor.label || 'Piso'}</span>
                  <span className="text-[10px] text-zinc-500 font-mono">Tipo: {selectedFloor.type}</span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 font-medium">Zona do Projeto</label>
                  <span className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-indigo-400 font-mono uppercase">
                    {selectedFloor.zone || 'social'}
                  </span>
                </div>
              </div>
            )}

            {/* Selected Roof Properties */}
            {selectedRoof && (
              <div className="flex flex-col gap-3">
                <div className="bg-zinc-800/50 p-2.5 rounded border border-zinc-800 flex flex-col gap-1">
                  <span className="text-[10px] text-amber-400 uppercase font-semibold">Cobertura / Telhado</span>
                  <span className="font-medium text-amber-300 text-sm flex items-center gap-1">
                    <Home className="w-4 h-4 text-amber-400" /> Telhado 3D
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">ID: {selectedRoof.id}</span>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-zinc-400 font-medium">Tipo de Telhado</label>
                  <select
                    value={selectedRoof.roofType || 'HIPPED'}
                    onChange={(e) =>
                      onUpdateRoofProperties?.(
                        e.target.value as RoofType,
                        selectedRoof.pitch || 30,
                        selectedRoof.overhang || 0.5
                      )
                    }
                    className="bg-zinc-950 border border-zinc-700 hover:border-amber-500 focus:border-amber-400 rounded px-2.5 py-1 text-amber-300 font-medium text-xs focus:outline-none"
                  >
                    <option value="HIPPED">4 Águas (Hipped Roof)</option>
                    <option value="GABLE">2 Águas (Gable Roof)</option>
                    <option value="SHED">1 Água / Shed</option>
                    <option value="CAIXOTE">Platibanda / Embutido</option>
                    <option value="MANSARD">Mansarda</option>
                    <option value="GLASS">Vidro / Pergola</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Inclinação (Pitch %)</label>
                    <input
                      type="number"
                      step="5"
                      min="5"
                      max="100"
                      value={selectedRoof.pitch || 30}
                      onChange={(e) =>
                        onUpdateRoofProperties?.(
                          selectedRoof.roofType || 'HIPPED',
                          parseFloat(e.target.value) || 30,
                          selectedRoof.overhang || 0.5
                        )
                      }
                      className="bg-zinc-950 border border-zinc-700 hover:border-amber-500 rounded px-2 py-1 text-amber-300 font-mono w-full text-xs font-semibold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Beiral (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="3"
                      value={selectedRoof.overhang || 0.5}
                      onChange={(e) =>
                        onUpdateRoofProperties?.(
                          selectedRoof.roofType || 'HIPPED',
                          selectedRoof.pitch || 30,
                          parseFloat(e.target.value) || 0.5
                        )
                      }
                      className="bg-zinc-950 border border-zinc-700 hover:border-amber-500 rounded px-2 py-1 text-amber-300 font-mono w-full text-xs font-semibold focus:outline-none"
                    />
                  </div>
                </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>

      {/* Bottom Section: Title Block (Carimbo de Prancha CAD) */}
      <div id="title-block" className="mt-auto border-t border-zinc-800/80 pt-3 flex flex-col gap-2">
        <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Prancha CAD / Carimbo</span>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <div className="tb-cell full col-span-2 bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Projeto</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-project"
              value={projectVal}
              onChange={(e) => setProjectVal(e.target.value)}
            />
          </div>
          <div className="tb-cell full col-span-2 bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Conteúdo</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-content"
              value={contentVal}
              onChange={(e) => setContentVal(e.target.value)}
            />
          </div>
          <div className="tb-cell bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Autor</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-author"
              value={authorVal}
              onChange={(e) => setAuthorVal(e.target.value)}
            />
          </div>
          <div className="tb-cell bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Data</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-date"
              value={dateVal}
              onChange={(e) => setDateVal(e.target.value)}
            />
          </div>
          <div className="tb-cell bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Escala</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-scale"
              value={scaleVal}
              onChange={(e) => setScaleVal(e.target.value)}
            />
          </div>
          <div className="tb-cell bg-zinc-950/80 border border-zinc-800 rounded p-1.5 flex flex-col gap-0.5">
            <span className="tb-label text-[9px] text-zinc-400 font-semibold uppercase">Folha</span>
            <input
              type="text"
              className="tb-input bg-transparent text-zinc-100 font-medium text-xs border-none outline-none w-full"
              id="tb-sheet"
              value={sheetVal}
              onChange={(e) => setSheetVal(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
