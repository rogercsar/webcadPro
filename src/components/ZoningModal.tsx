import React, { useState } from 'react';
import { X, Sparkles, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { RoomInput, RoomZone } from '../lib/types';
import { generateZonedLayout, convertZonedLayoutToCADData } from '../engine/zoningEngine';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';

interface ZoningModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
}

export const ZoningModal: React.FC<ZoningModalProps> = ({ isOpen, onClose, engine }) => {
  const [rooms, setRooms] = useState<RoomInput[]>([
    { id: '1', name: 'Sala de Estar', width: 6, height: 4, zone: 'social' },
    { id: '2', name: 'Sala de Jantar', width: 4, height: 3.5, zone: 'social' },
    { id: '3', name: 'Quarto Suíte', width: 4.5, height: 4, zone: 'private' },
    { id: '4', name: 'Quarto Solteiro', width: 3.5, height: 3, zone: 'private' },
    { id: '5', name: 'Cozinha', width: 4, height: 3, zone: 'service' },
    { id: '6', name: 'Banheiro Social', width: 2.5, height: 2, zone: 'service' }
  ]);

  if (!isOpen) return null;

  const handleAddRoom = () => {
    setRooms([
      ...rooms,
      {
        id: `rm-${Date.now()}`,
        name: 'Novo Cômodo',
        width: 4,
        height: 3,
        zone: 'social'
      }
    ]);
  };

  const handleRemoveRoom = (id: string) => {
    setRooms(rooms.filter((r) => r.id !== id));
  };

  const handleUpdateRoom = (id: string, field: keyof RoomInput, value: any) => {
    setRooms(
      rooms.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleGenerateLayout = () => {
    if (!engine) return;

    // Execute Intelligent Room Zoning Layout Engine!
    const layoutResult = generateZonedLayout(rooms);
    const cadData = convertZonedLayoutToCADData(layoutResult);

    engine.loadProjectData({
      chains: cadData.chains,
      floors: cadData.floors
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600/20 border border-indigo-500/30 rounded-lg">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100 text-sm">Engine de Zoning & Layout Inteligente</h3>
              <p className="text-xs text-zinc-400">
                Organiza cômodos por zonas de prioridade (Social → Privada → Serviço) sem colisão.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content - Dynamic Room Inputs */}
        <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wide">
              Lista de Cômodos ({rooms.length})
            </span>
            <button
              onClick={handleAddRoom}
              className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
            >
              <Plus className="w-4 h-4" /> Adicionar Cômodo
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="bg-zinc-950 border border-zinc-800 p-3 rounded-lg flex items-center gap-3 text-xs"
              >
                {/* Zone Color Indicator */}
                <div
                  className={`w-3 h-8 rounded-full ${
                    room.zone === 'social'
                      ? 'bg-blue-500'
                      : room.zone === 'private'
                      ? 'bg-purple-500'
                      : 'bg-emerald-500'
                  }`}
                  title={`Zona: ${room.zone}`}
                />

                <div className="flex-1 grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-4">
                    <label className="text-[10px] text-zinc-500 block">Nome do Cômodo</label>
                    <input
                      type="text"
                      value={room.name}
                      onChange={(e) => handleUpdateRoom(room.id!, 'name', e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-[10px] text-zinc-500 block">Largura (m)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={room.width}
                      onChange={(e) =>
                        handleUpdateRoom(room.id!, 'width', parseFloat(e.target.value) || 1)
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200 font-mono text-center"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-[10px] text-zinc-500 block">Compr. (m)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={room.height}
                      onChange={(e) =>
                        handleUpdateRoom(room.id!, 'height', parseFloat(e.target.value) || 1)
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200 font-mono text-center"
                    />
                  </div>

                  <div className="col-span-4">
                    <label className="text-[10px] text-zinc-500 block">Zona Funcional</label>
                    <select
                      value={room.zone}
                      onChange={(e) =>
                        handleUpdateRoom(room.id!, 'zone', e.target.value as RoomZone)
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200 font-medium"
                    >
                      <option value="social">1. Social (Estar/Jantar)</option>
                      <option value="private">2. Privada (Quartos)</option>
                      <option value="service">3. Serviço (Cozinha/Banheiro)</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => handleRemoveRoom(room.id!)}
                  className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-900 rounded"
                  title="Remover Cômodo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Social
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" /> Privado
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Serviço
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={handleGenerateLayout}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold shadow-lg shadow-indigo-900/30"
            >
              <CheckCircle2 className="w-4 h-4" /> Gerar Planta Zoned
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
