import React, { useState } from 'react';
import { ItemObject, FloorPolygon, BimMetadata, Layer } from '../lib/types';
import { Sliders, Layers, Tag, DollarSign, Box, Type, Palette, Upload } from 'lucide-react';

import { uploadToSupabaseBucket } from '../lib/storage';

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
  selectedItem?: ItemObject;
  selectedFloor?: FloorPolygon;
  selectedWall?: SelectedWallInfo;
  selectedText?: SelectedTextInfo;
  layers?: Layer[];
  onUpdateBim?: (metadata: BimMetadata) => void;
  onUpdateLayer?: (layerId: string) => void;
  onUpdateText?: (label: string) => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedItem,
  selectedFloor,
  selectedWall,
  selectedText,
  layers = [],
  onUpdateBim,
  onUpdateLayer,
  onUpdateText
}) => {
  const [projectVal, setProjectVal] = useState('RESIDÊNCIA UNIFAMILIAR');
  const [contentVal, setContentVal] = useState('PLANTA BAIXA - LAYOUT');
  const [authorVal, setAuthorVal] = useState('ARQ. VOCÊ');
  const [dateVal, setDateVal] = useState('HOJE');
  const [scaleVal, setScaleVal] = useState('1:50');
  const [sheetVal, setSheetVal] = useState('01/01');

  const hasSelection = selectedItem || selectedFloor || selectedWall || selectedText;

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
    <div className="w-64 bg-zinc-900/90 border-r border-zinc-800 p-4 text-xs text-zinc-300 flex flex-col justify-between gap-4 select-none overflow-y-auto">
      {/* Top Section: Properties or Empty Selection Message */}
      <div className="flex flex-col gap-4">
        {!hasSelection ? (
          <div className="py-6 text-xs text-zinc-500 flex flex-col items-center justify-center text-center select-none">
            <Sliders className="w-8 h-8 mb-2 opacity-30 text-zinc-400" />
            <span>Selecione uma parede, texto, mobiliário ou piso para ver e editar suas propriedades.</span>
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
                      readOnly
                      value={selectedWall.height}
                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-200 font-mono w-full"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 font-medium">Espessura (m)</label>
                    <input
                      type="number"
                      readOnly
                      value={selectedWall.thickness}
                      className="bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-200 font-mono w-full"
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
          </>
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
