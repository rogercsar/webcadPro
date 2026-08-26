import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { X, Plus, Upload, Building, Sofa, Bath, Grid, Trees, Zap, Box, Check, FileCode, Layers } from 'lucide-react';
import { ToolType } from '../lib/types';

export interface CustomImportedItem {
  id: string;
  label: string;
  category: 'estruturas' | 'obra' | 'pisos' | 'movel' | 'banho_cozinha' | 'eletrica' | 'hidraulica' | 'vegetacao' | 'importados';
  baseTool: ToolType;
  color?: string;
  glbModelUrl?: string;
  dimensions?: { width: number; height: number };
}

interface ImportObjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItem: (item: CustomImportedItem) => void;
  onBatchImport?: (items: CustomImportedItem[]) => void;
}

export const ImportObjectModal: React.FC<ImportObjectModalProps> = ({
  isOpen,
  onClose,
  onAddItem,
  onBatchImport
}) => {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<CustomImportedItem['category']>('obra');
  const [baseTool, setBaseTool] = useState<ToolType>('DOOR');
  const [width, setWidth] = useState('1.2');
  const [height, setHeight] = useState('2.1');
  const [color, setColor] = useState('#06b6d4');
  const [glbFileName, setGlbFileName] = useState<string | null>(null);
  const [glbDataUrl, setGlbDataUrl] = useState<string | undefined>(undefined);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const jsonBatchInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleGlbFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
    setGlbFileName(file.name);
    setBaseTool('NONE' as any);
    if (!label.trim()) {
      setLabel(rawName);
    }

    try {
      const buffer = await file.arrayBuffer();
      const loader = new GLTFLoader();
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      loader.setDRACOLoader(dracoLoader);
      loader.parse(buffer, '', (gltf) => {
        const scene = gltf.scene;
        const bbox = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        bbox.getSize(size);

        if (size.x > 0) setWidth(size.x.toFixed(2));
        if (size.z > 0) setHeight(size.z.toFixed(2));
        else if (size.y > 0) setHeight(size.y.toFixed(2));
      });

      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          setGlbDataUrl(evt.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Erro ao ler modelo GLB:', err);
    }
  };

  const handleJsonBatchUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        const itemsArray: CustomImportedItem[] = Array.isArray(parsed) ? parsed : [parsed];
        if (itemsArray.length > 0 && onBatchImport) {
          onBatchImport(itemsArray);
          setImportNotice(`${itemsArray.length} novos objetos importados com sucesso!`);
          setTimeout(() => {
            setImportNotice(null);
            onClose();
          }, 1500);
        }
      } catch (err) {
        setImportNotice('Erro ao ler arquivo JSON de objetos.');
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    const newItem: CustomImportedItem = {
      id: `CUSTOM_${Date.now()}_${label.trim().toUpperCase().replace(/\s+/g, '_')}`,
      label: label.trim(),
      category,
      baseTool,
      color,
      glbModelUrl: glbDataUrl,
      dimensions: {
        width: parseFloat(width) || 1.0,
        height: parseFloat(height) || 1.0
      }
    };

    onAddItem(newItem);
    setImportNotice(`Objeto "${newItem.label}" adicionado à biblioteca!`);
    setTimeout(() => {
      setImportNotice(null);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col text-xs text-zinc-200 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-4 py-3 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-cyan-400">
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Importar Novo Objeto para a Biblioteca</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Notice Toast */}
        {importNotice && (
          <div className="m-3 p-2.5 bg-cyan-950/80 border border-cyan-800 text-cyan-300 rounded font-semibold flex items-center gap-2 animate-pulse text-[11px]">
            <Check className="w-4 h-4 text-cyan-400" />
            <span>{importNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3 overflow-y-auto max-h-[80vh]">
          {/* Nome do Objeto */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
              Nome do Objeto / Elemento *
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex: Porta Pivotante Dupla, Sofá L, Janela Baeta, Palmeira..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 focus:outline-none focus:border-cyan-500 font-medium"
            />
          </div>

          {/* Categoria */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
              Categoria na Biblioteca
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-cyan-300 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
            >
              <option value="estruturas">Estruturas & Edificações (Casas, Prédios, Vigas/Pilares)</option>
              <option value="obra">Obra & Esquadrias (Portas, Janelas)</option>
              <option value="pisos">Revestimentos & Pisos</option>
              <option value="movel">Mobiliário & Decoração</option>
              <option value="banho_cozinha">Banho & Cozinha</option>
              <option value="eletrica">Instalações Elétricas</option>
              <option value="hidraulica">Tubulações & Hidráulica</option>
              <option value="vegetacao">Paisagismo & Vegetação</option>
              <option value="importados">Objetos Importados Customizados</option>
            </select>
          </div>

          {/* Comportamento Base */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
              Comportamento do Objeto no CAD
            </label>
            <select
              value={baseTool}
              onChange={(e) => setBaseTool(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-cyan-300 font-semibold focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="NONE">Bloco Independente 3D (Apenas Modelo GLB)</option>
              <option value="DOOR">Porta (Encaixa na Parede)</option>
              <option value="WINDOW">Janela (Encaixa na Parede)</option>
              <option value="WINDOW_DOUBLE">Janela Dupla (Encaixa na Parede)</option>
              <option value="WINDOW_LARGE">Janela Vitrine (Encaixa na Parede)</option>
              <option value="SOFA">Móvel / Decoração (Posição Livre)</option>
              <option value="BED">Cama / Dormitório (Posição Livre)</option>
              <option value="TABLE">Mesa / Sala de Jantar (Posição Livre)</option>
              <option value="FLOOR_WOOD">Piso / Revestimento de Madeira</option>
              <option value="FLOOR_TILE">Piso / Cerâmico Frio</option>
              <option value="TREE">Árvore / Planta Grande</option>
              <option value="FLOWER">Flor / Vaso de Decoração</option>
              <option value="LAMP">Ponto Elétrico / Iluminação</option>
            </select>
          </div>

          {/* Dimensões Padrão */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-400 font-medium">Largura / Comprimento (m)</label>
              <input
                type="number"
                step="0.1"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-400 font-medium">Altura / Profundidade (m)</label>
              <input
                type="number"
                step="0.1"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 font-mono"
              />
            </div>
          </div>

          {/* Upload de Modelo 3D Customizado (.glb/.gltf/.obj opcional) */}
          <div className="flex flex-col gap-1 mt-1">
            <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider flex items-center justify-between">
              <span>Modelo 3D Customizado (.glb / .gltf / .obj opcional)</span>
              {glbFileName && <span className="text-cyan-400 font-mono truncate max-w-[150px]">{glbFileName}</span>}
            </label>
            <input
              type="file"
              ref={glbInputRef}
              accept=".glb,.gltf,.obj"
              onChange={handleGlbFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => glbInputRef.current?.click()}
              className="w-full py-2 bg-zinc-950 border border-dashed border-zinc-700 hover:border-cyan-500 rounded flex items-center justify-center gap-2 text-zinc-400 hover:text-cyan-300 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{glbFileName ? `Modelo Carregado: ${glbFileName}` : 'Anexar Modelo 3D (.glb / .obj)'}</span>
            </button>
          </div>

          {/* Importação em Lote via Arquivo JSON */}
          <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
            <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider flex items-center justify-between">
              <span>Ou Importar Lista em Lote (.json)</span>
            </label>
            <input
              type="file"
              ref={jsonBatchInputRef}
              accept=".json"
              onChange={handleJsonBatchUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonBatchInputRef.current?.click()}
              className="w-full py-1.5 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 rounded flex items-center justify-center gap-2 text-indigo-300 font-medium transition-colors"
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-400" />
              <span>Carregar Biblioteca JSON Externa</span>
            </button>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 hover:bg-zinc-800 text-zinc-300 rounded font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-zinc-950 font-bold rounded shadow-lg shadow-cyan-950 transition-colors"
            >
              Salvar Objeto na Biblioteca
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
