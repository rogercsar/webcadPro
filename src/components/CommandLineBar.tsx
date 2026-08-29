import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Send, HelpCircle } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';

interface CommandLineBarProps {
  engine: CadCanvasEngine | null;
}

const COMMON_COMMANDS = [
  { cmd: 'L', name: 'Linha (LINE)', desc: 'Desenha linhas retas com precisão' },
  { cmd: 'PL', name: 'Polilinha (PLINE)', desc: 'Cria segmentos contínuos' },
  { cmd: 'REC', name: 'Retângulo (RECTANG)', desc: 'Desenha retângulo por dois cantos' },
  { cmd: 'C', name: 'Círculo (CIRCLE)', desc: 'Cria círculo por centro e raio' },
  { cmd: 'A', name: 'Arco (ARC)', desc: 'Desenha arco por 3 pontos' },
  { cmd: 'H', name: 'Hachura (HATCH)', desc: 'Aplica hachuras arquitetônicas' },
  { cmd: 'DIM', name: 'Cota Linear (DIMLINEAR)', desc: 'Cria cota com medidas exatas' },
  { cmd: 'TR', name: 'Aparar (TRIM)', desc: 'Corta segmentos em interseções' },
  { cmd: 'EX', name: 'Estender (EXTEND)', desc: 'Prolonga linhas até limites' },
  { cmd: 'O', name: 'Deslocamento (OFFSET)', desc: 'Cria paralelas com distância métrica' },
  { cmd: 'F', name: 'Concordância (FILLET)', desc: 'Arredonda ou une cantos' },
  { cmd: 'CHA', name: 'Chanfro (CHAMFER)', desc: 'Chanfra quinas' },
  { cmd: 'BR', name: 'Quebrar (BREAK)', desc: 'Recorta e abre vão em linha' },
  { cmd: 'M', name: 'Mover (MOVE)', desc: 'Move elementos' },
  { cmd: 'CO', name: 'Copiar (COPY)', desc: 'Duplica elementos selecionados' },
  { cmd: 'RO', name: 'Rotacionar (ROTATE)', desc: 'Gira objetos em 90°' },
  { cmd: 'X', name: 'Explodir (EXPLODE)', desc: 'Decompõe polilinhas em linhas' },
  { cmd: 'ORTHO', name: 'Modo Ortogonal (F8)', desc: 'Trava o cursor em 90 graus' },
  { cmd: 'OSNAP', name: 'Snaps Magnéticos (F3)', desc: 'Ativa atração por extremidades/centros' },
  { cmd: 'PRANCHA', name: 'Espaço do Papel (Layout)', desc: 'Alterna para pranchas de projeto' },
  { cmd: 'MODELO', name: 'Espaço do Modelo (Model)', desc: 'Alterna para espaço de desenho infinito' },
  { cmd: 'VP', name: 'Nova Viewport', desc: 'Insere uma janela de viewport na folha' },
  { cmd: 'ZE', name: 'Zoom Extents', desc: 'Enquadra todo o projeto na tela' }
];

export const CommandLineBar: React.FC<CommandLineBarProps> = ({ engine }) => {
  const [inputVal, setInputVal] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const promptText = engine?.commandPromptText || 'Comando: Digite um comando ou atalho (L, REC, C, TRIM, DIM...)';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!inputVal.trim()) return;

      if (engine) {
        engine.executeCommand(inputVal);
      }
      setInputVal('');
      setHistoryIndex(-1);
      setShowSuggestions(false);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (engine && engine.commandHistory.length > 0) {
        const newIdx = historyIndex === -1 ? engine.commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIdx);
        setInputVal(engine.commandHistory[newIdx] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (engine && engine.commandHistory.length > 0) {
        const newIdx = Math.min(engine.commandHistory.length - 1, historyIndex + 1);
        setHistoryIndex(newIdx);
        setInputVal(engine.commandHistory[newIdx] || '');
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      if (engine) {
        engine.cancelCurrentTool();
      }
    }
  };

  const filteredCommands = inputVal.trim()
    ? COMMON_COMMANDS.filter(
        (c) =>
          c.cmd.toLowerCase().startsWith(inputVal.trim().toLowerCase()) ||
          c.name.toLowerCase().includes(inputVal.trim().toLowerCase())
      )
    : [];

  return (
    <div className="relative w-full bg-zinc-950/95 border-t border-zinc-800/80 px-3 py-1.5 flex items-center gap-2 font-mono text-xs shadow-2xl z-20 backdrop-blur select-none">
      {/* Suggestions Popup */}
      {showSuggestions && filteredCommands.length > 0 && (
        <div className="absolute bottom-full left-3 mb-1 w-80 bg-zinc-900 border border-zinc-700/80 rounded-lg shadow-2xl max-h-48 overflow-y-auto p-1 z-30 divide-y divide-zinc-800">
          {filteredCommands.map((c) => (
            <button
              key={c.cmd}
              onClick={() => {
                if (engine) engine.executeCommand(c.cmd);
                setInputVal('');
                setShowSuggestions(false);
              }}
              className="w-full text-left px-2.5 py-1.5 hover:bg-cyan-500/20 hover:text-cyan-300 rounded flex items-center justify-between transition-colors text-zinc-300 group"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-cyan-400 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-700">
                  {c.cmd}
                </span>
                <span className="text-[11px] font-sans">{c.name}</span>
              </div>
              <span className="text-[10px] text-zinc-500 group-hover:text-zinc-400">{c.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Terminal Icon & Prompt Label */}
      <div className="flex items-center gap-1.5 text-cyan-400 whitespace-nowrap font-medium text-[11px]">
        <Terminal className="w-3.5 h-3.5" />
        <span className="text-zinc-400 max-w-md truncate">{promptText}</span>
      </div>

      {/* Input Field */}
      <div className="flex-1 relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={handleKeyDown}
          placeholder="Digite um comando (ex: L, REC, C, TRIM, O, DIM, PRANCHA)..."
          className="w-full bg-zinc-900/80 text-zinc-100 border border-zinc-800 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/40 transition-all font-mono"
        />
        {inputVal && (
          <button
            onClick={() => {
              if (engine && inputVal.trim()) {
                engine.executeCommand(inputVal);
              }
              setInputVal('');
              setShowSuggestions(false);
            }}
            className="absolute right-1 text-cyan-400 hover:text-cyan-300 p-1 hover:bg-zinc-800 rounded transition"
            title="Executar comando"
          >
            <Send className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Quick AutoCAD Status Badges */}
      <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-800 text-[10px]">
        <button
          onClick={() => engine?.toggleOrtho()}
          className={`px-2 py-0.5 rounded font-bold transition ${
            engine?.state.orthoEnabled
              ? 'bg-cyan-500 text-zinc-950 shadow-sm'
              : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
          }`}
          title="Modo Ortogonal (F8) - Trava em 90°"
        >
          ORTHO {engine?.state.orthoEnabled ? 'ON' : 'OFF'}
        </button>

        <button
          onClick={() => engine?.toggleOsnap()}
          className={`px-2 py-0.5 rounded font-bold transition ${
            engine?.state.osnapEnabled
              ? 'bg-emerald-500 text-zinc-950 shadow-sm'
              : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
          }`}
          title="Snaps Magnéticos OSNAP (F3)"
        >
          OSNAP {engine?.state.osnapEnabled ? 'ON' : 'OFF'}
        </button>

        <button
          onClick={() => engine?.toggleGrid()}
          className={`px-2 py-0.5 rounded font-bold transition ${
            engine?.state.gridVisible
              ? 'bg-zinc-800 text-zinc-200'
              : 'bg-zinc-900 text-zinc-500 border border-zinc-800'
          }`}
          title="Grade de Fundo (Grid)"
        >
          GRID
        </button>
      </div>
    </div>
  );
};
