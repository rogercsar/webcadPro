import React, { useState } from 'react';
import { X, Sparkles, Send, Mic, Bot } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { processAiPrompt } from '../engine/aiEngine';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  engine
}) => {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: 'Olá! Sou o Assistente de Inteligência Artificial do WebCAD Pro. Como posso ajudar a criar a sua planta? Tente digitar: "Sala 5x4, Quarto 4x3, Cozinha 3x3" ou "Adicionar Árvore".'
    }
  ]);
  const [inputText, setInputText] = useState('');

  if (!isOpen || !engine) return null;

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMsg = inputText.trim();
    setMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setInputText('');

    setTimeout(() => {
      const res = processAiPrompt(userMsg, engine);
      setMessages((prev) => [...prev, { sender: 'ai', text: res.message }]);
    }, 400);
  };

  return (
    <div className="fixed bottom-6 right-6 w-96 glass-panel border border-zinc-700/80 rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-zinc-950/80 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold text-xs text-zinc-100">Assistente IA de Planta CAD</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="p-4 flex-1 h-64 overflow-y-auto flex flex-col gap-2.5 text-xs">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex items-start gap-2 ${
              m.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {m.sender === 'ai' && (
              <div className="p-1 bg-cyan-950 border border-cyan-800 rounded text-cyan-400">
                <Bot className="w-3.5 h-3.5" />
              </div>
            )}
            <div
              className={`p-2.5 rounded-lg max-w-[85%] leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-cyan-600 text-white rounded-br-none'
                  : 'bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-bl-none'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>

      {/* Input Form */}
      <div className="p-3 bg-zinc-950/80 border-t border-zinc-800 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ex: Planta com Sala 6x4, Quarto 4x4..."
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-cyan-500"
        />
        <button
          onClick={handleSend}
          className="p-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
