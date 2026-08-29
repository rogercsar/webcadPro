import React, { useState } from 'react';
import { X, Layout, Printer, Plus, Trash2, Lock, Unlock, Eye, Check } from 'lucide-react';
import { CadCanvasEngine, PAPER_SIZES_MM } from '../engine/cadCanvasEngine';
import { SheetLayout, PaperSize, PaperOrientation } from '../lib/types';

interface SheetManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
  sheet?: SheetLayout;
  onPlotPDF: (sheet: SheetLayout) => void;
}

const SCALE_OPTIONS = [
  { value: 10, label: '1:10 (Detalhes Especiais)' },
  { value: 20, label: '1:20 (Detalhamento Arquitetônico)' },
  { value: 25, label: '1:25 (Banheiros e Cozinhas)' },
  { value: 50, label: '1:50 (Planta Baixa Padrão)' },
  { value: 75, label: '1:75 (Projetos Intermediários)' },
  { value: 100, label: '1:100 (Cortes e Fachadas)' },
  { value: 125, label: '1:125 (Implantação Detalhada)' },
  { value: 200, label: '1:200 (Implantação e Cobertura)' },
  { value: 250, label: '1:250 (Planta de Situação)' },
  { value: 500, label: '1:500 (Planta Urbanística/Situação)' }
];

export const SheetManagerModal: React.FC<SheetManagerModalProps> = ({
  isOpen,
  onClose,
  engine,
  sheet,
  onPlotPDF
}) => {
  if (!isOpen || !engine) return null;

  const targetSheet = sheet || engine.getActiveSheet() || engine.sheetLayouts[0];

  const [name, setName] = useState(targetSheet.name);
  const [size, setSize] = useState<PaperSize>(targetSheet.size);
  const [orientation, setOrientation] = useState<PaperOrientation>(targetSheet.orientation);

  // Carimbo Form Data
  const [projectTitle, setProjectTitle] = useState(targetSheet.titleBlockData.projectTitle);
  const [clientName, setClientName] = useState(targetSheet.titleBlockData.clientName);
  const [authorName, setAuthorName] = useState(targetSheet.titleBlockData.authorName);
  const [technicalReg, setTechnicalReg] = useState(targetSheet.titleBlockData.technicalReg);
  const [scaleText, setScaleText] = useState(targetSheet.titleBlockData.scaleText);
  const [dateStr, setDateStr] = useState(targetSheet.titleBlockData.date);
  const [sheetNumber, setSheetNumber] = useState(targetSheet.titleBlockData.sheetNumber);
  const [sheetTotal, setSheetTotal] = useState(targetSheet.titleBlockData.sheetTotal);
  const [contentDescription, setContentDescription] = useState(targetSheet.titleBlockData.contentDescription);

  const handleSave = () => {
    targetSheet.name = name;
    targetSheet.size = size;
    targetSheet.orientation = orientation;
    targetSheet.titleBlockData = {
      projectTitle,
      clientName,
      authorName,
      technicalReg,
      scaleText,
      date: dateStr,
      sheetNumber,
      sheetTotal,
      contentDescription
    };

    engine.saveStateToHistory();
    engine.render();
    onClose();
  };

  const handleAddViewport = (scaleRatio: number = 50) => {
    engine.addViewportToCurrentSheet(scaleRatio);
  };

  const handleRemoveViewport = (vpId: string) => {
    targetSheet.viewports = targetSheet.viewports.filter((v) => v.id !== vpId);
    engine.saveStateToHistory();
    engine.render();
  };

  const handleToggleLock = (vpId: string) => {
    const vp = targetSheet.viewports.find((v) => v.id === vpId);
    if (vp) {
      vp.locked = !vp.locked;
      engine.saveStateToHistory();
      engine.render();
    }
  };

  const handleScaleChange = (vpId: string, newRatio: number) => {
    engine.setViewportScale(vpId, newRatio);
  };

  const paperDims = PAPER_SIZES_MM[size];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Layout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-100">Configuração de Prancha & Selo ABNT</h2>
              <p className="text-xs text-zinc-400">Padrões de folha, carimbo técnico e viewports com escala métrica</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {/* Section 1: Sheet Format & Orientation */}
          <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              1. Formato da Folha & Padrão ABNT
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Nome da Prancha</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Formato da Folha</label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as PaperSize)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="A0">A0 (1189 × 841 mm)</option>
                  <option value="A1">A1 (841 × 594 mm) - Mais Usado</option>
                  <option value="A2">A2 (594 × 420 mm)</option>
                  <option value="A3">A3 (420 × 297 mm)</option>
                  <option value="A4">A4 (210 × 297 mm)</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Orientação</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOrientation('LANDSCAPE')}
                    className={`flex-1 py-2 rounded-lg font-medium border transition ${
                      orientation === 'LANDSCAPE'
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    Paisagem
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrientation('PORTRAIT')}
                    className={`flex-1 py-2 rounded-lg font-medium border transition ${
                      orientation === 'PORTRAIT'
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                    }`}
                  >
                    Retrato
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Viewports Management */}
          <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                2. Janelas de Visualização (Viewports & Escalas)
              </h3>
              <button
                onClick={() => handleAddViewport(50)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded-lg hover:bg-cyan-500/30 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Viewport 1:50</span>
              </button>
            </div>

            <div className="space-y-2">
              {targetSheet.viewports.map((vp, index) => (
                <div
                  key={vp.id}
                  className="flex items-center justify-between bg-zinc-900/90 border border-zinc-800 rounded-lg p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-amber-400">Viewport #{index + 1}</span>
                    <span className="text-zinc-500">
                      Dimensões: {vp.width} × {vp.height} mm
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-400">Escala:</span>
                      <select
                        value={vp.scaleRatio}
                        onChange={(e) => handleScaleChange(vp.id, Number(e.target.value))}
                        className="bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1 text-zinc-100 focus:outline-none focus:border-cyan-500 font-bold"
                      >
                        {SCALE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={() => handleToggleLock(vp.id)}
                      className={`p-1.5 rounded transition ${
                        vp.locked
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'text-zinc-400 hover:bg-zinc-800'
                      }`}
                      title={vp.locked ? 'Viewport Travada (Display Lock)' : 'Viewport Destravada'}
                    >
                      {vp.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => handleRemoveViewport(vp.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded transition"
                      title="Excluir Viewport"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Carimbo / Selo Técnico ABNT */}
          <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              3. Selo Técnico & Carimbo ABNT (Dados do Projeto)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Título da Obra / Projeto</label>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Nome do Cliente / Proprietário</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Autor / Responsável Técnico</label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Registro Profissional (CAU / CREA)</label>
                <input
                  type="text"
                  value={technicalReg}
                  onChange={(e) => setTechnicalReg(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-zinc-400 mb-1 font-medium">Conteúdo da Prancha (Desenhos Contidos)</label>
                <input
                  type="text"
                  value={contentDescription}
                  onChange={(e) => setContentDescription(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-medium">Escalas Indicadas</label>
                <input
                  type="text"
                  value={scaleText}
                  onChange={(e) => setScaleText(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Data</label>
                  <input
                    type="text"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Nº Prancha</label>
                  <input
                    type="text"
                    value={sheetNumber}
                    onChange={(e) => setSheetNumber(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Total</label>
                  <input
                    type="text"
                    value={sheetTotal}
                    onChange={(e) => setSheetTotal(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800 bg-zinc-950/80">
          <button
            onClick={() => onPlotPDF(targetSheet)}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-medium rounded-xl transition border border-amber-500/30"
          >
            <Printer className="w-4 h-4" />
            <span>Plotar Prancha em PDF (1:1)</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-zinc-400 hover:text-zinc-200 font-medium rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-zinc-950 font-bold rounded-xl shadow-lg transition"
            >
              <Check className="w-4 h-4" />
              <span>Salvar Alterações</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
