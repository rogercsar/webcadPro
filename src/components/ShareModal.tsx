import React, { useState } from 'react';
import { X, Share2, Copy, Check, ExternalLink, Globe, Lock, ShieldCheck, Eye } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string | null;
  projectName: string;
  inPortfolio: boolean;
  onTogglePortfolio: (inPortfolio: boolean) => Promise<void> | void;
  onOpenPublicViewer?: (projectId: string) => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  projectId,
  projectName,
  inPortfolio,
  onTogglePortfolio,
  onOpenPublicViewer
}) => {
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!isOpen) return null;

  const validId = projectId || `proj_${Date.now()}`;
  const shareUrl = `${window.location.origin}${window.location.pathname}?share=${validId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleToggle = async () => {
    setIsUpdating(true);
    await onTogglePortfolio(!inPortfolio);
    setIsUpdating(false);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-150 select-none">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-cyan-950 border border-cyan-800/80 rounded-xl text-cyan-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100 text-sm tracking-tight">Portfólio & Compartilhamento</h3>
              <p className="text-[11px] text-zinc-400">Gerencie a visibilidade pública de <b>{projectName}</b></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-6">
          {/* Portfolio Toggle Card */}
          <div className={`p-4 rounded-xl border transition-all ${
            inPortfolio
              ? 'bg-emerald-950/20 border-emerald-500/40'
              : 'bg-zinc-950/60 border-zinc-800'
          }`}>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-lg border ${
                  inPortfolio
                    ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                }`}>
                  {inPortfolio ? <Globe className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <span>Exibir no meu Portfólio Público</span>
                    {inPortfolio && (
                      <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-mono uppercase">
                        Público
                      </span>
                    )}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-0.5 max-w-xs">
                    {inPortfolio
                      ? 'Este projeto está visível publicamente no modo Viewer 3D.'
                      : 'Ative para permitir que clientes e recrutadores visualizem este projeto.'}
                  </p>
                </div>
              </div>

              {/* Custom Switch Component */}
              <button
                disabled={isUpdating}
                onClick={handleToggle}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  inPortfolio ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    inPortfolio ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Link Generator Box */}
          {inPortfolio ? (
            <div className="flex flex-col gap-2.5">
              <label className="text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Link Público do Projeto:</span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none select-all"
                />

                <button
                  onClick={handleCopy}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-zinc-950 shadow-md shadow-cyan-950'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Somente leitura para convidados
                </span>
                {onOpenPublicViewer && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenPublicViewer(validId);
                    }}
                    className="text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visualizar Como Público</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-zinc-950/40 border border-dashed border-zinc-800 rounded-xl p-4 text-center flex flex-col items-center gap-2 text-xs text-zinc-400">
              <Lock className="w-5 h-5 text-zinc-600 mb-1" />
              <span>O projeto está em modo privado</span>
              <p className="text-[11px] text-zinc-500">
                Ligue a chave acima para gerar um link compartilhável e exibir este desenho no seu portfólio.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-zinc-800 bg-zinc-950 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-medium transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
