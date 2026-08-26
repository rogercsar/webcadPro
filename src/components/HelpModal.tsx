import React from 'react';
import { X, HelpCircle } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Botão Meio (Scroll)', category: 'Navegação', action: 'Mover (Pan) no Canvas' },
    { key: 'Roda do Mouse', category: 'Navegação', action: 'Zoom In / Out' },
    { key: 'Shift + Clique', category: 'Seleção', action: 'Seleção Múltipla' },
    { key: 'Teclas de Setas (↑ ↓ ← →)', category: 'Manipulação', action: 'Mover Objetos (Shift para ajuste fino)' },
    { key: 'R', category: 'Manipulação', action: 'Girar Seleção 90°' },
    { key: 'Delete / Backspace', category: 'Manipulação', action: 'Deletar Seleção' },
    { key: 'Ctrl + C / Ctrl + V', category: 'Edição', action: 'Copiar / Colar' },
    { key: 'Ctrl + G', category: 'Edição', action: 'Agrupar Objetos' },
    { key: 'Ctrl + Shift + G', category: 'Edição', action: 'Desagrupar Objetos' },
    { key: 'Ctrl + Z / Ctrl + Y', category: 'Edição', action: 'Desfazer / Refazer' },
    { key: 'Ctrl + S', category: 'Edição', action: 'Salvar Projeto' },
    { key: 'Escape (ESC)', category: 'Produtividade', action: 'Cancelar Ferramenta (Voltar para Seleção)' },
    { key: 'B', category: 'Produtividade', action: 'Ocultar / Exibir Barra de Objetos' }
  ];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="font-semibold text-zinc-100 text-sm">Central de Ajuda & Atalhos</h3>
              <p className="text-xs text-zinc-400">Todos os comandos e atalhos para otimizar seu fluxo de trabalho.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shortcut List */}
        <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-2 text-xs">
          {shortcuts.map((s, i) => (
            <div
              key={i}
              className="flex items-center justify-between py-2 px-3 bg-zinc-950/60 border border-zinc-800/80 rounded hover:border-zinc-700 transition-colors"
            >
              <div className="flex flex-col">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">{s.category}</span>
                <span className="text-zinc-200 font-medium">{s.action}</span>
              </div>
              <kbd className="px-2.5 py-1 bg-zinc-900 border border-zinc-700 rounded font-mono text-[11px] text-indigo-300 shadow-inner">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-zinc-800 bg-zinc-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold shadow-lg shadow-indigo-950"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
