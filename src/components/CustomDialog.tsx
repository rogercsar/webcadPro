import React, { useState, useEffect } from 'react';
import { MessageSquare, AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface DialogOptions {
  type: 'prompt' | 'alert' | 'confirm';
  title: string;
  message: string;
  defaultValue?: string;
  onConfirm?: (val?: string) => void;
  onCancel?: () => void;
}

interface CustomDialogProps {
  dialog: DialogOptions | null;
  onClose: () => void;
}

export const CustomDialog: React.FC<CustomDialogProps> = ({ dialog, onClose }) => {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (dialog?.defaultValue) {
      setInputValue(dialog.defaultValue);
    } else {
      setInputValue('');
    }
  }, [dialog]);

  if (!dialog) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dialog.onConfirm) {
      dialog.onConfirm(dialog.type === 'prompt' ? inputValue : undefined);
    }
    onClose();
  };

  const handleCancel = () => {
    if (dialog.onCancel) dialog.onCancel();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl w-full max-w-md p-5 flex flex-col gap-4 text-zinc-100 relative">
        <button
          onClick={handleCancel}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
          {dialog.type === 'prompt' ? (
            <div className="p-2 bg-cyan-950/80 border border-cyan-800 rounded-lg text-cyan-400">
              <MessageSquare className="w-5 h-5" />
            </div>
          ) : dialog.type === 'confirm' ? (
            <div className="p-2 bg-amber-950/80 border border-amber-800 rounded-lg text-amber-400">
              <AlertCircle className="w-5 h-5" />
            </div>
          ) : (
            <div className="p-2 bg-emerald-950/80 border border-emerald-800 rounded-lg text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          )}
          <div>
            <h3 className="font-semibold text-base text-zinc-100">{dialog.title}</h3>
            <p className="text-xs text-zinc-400">{dialog.message}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {dialog.type === 'prompt' && (
            <div className="flex flex-col gap-1.5">
              <input
                type="text"
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-cyan-500 font-sans shadow-inner"
                placeholder="Digite aqui..."
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-800/80">
            {dialog.type !== 'alert' && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-medium transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold rounded-lg text-xs transition-colors shadow-md shadow-cyan-950/50"
            >
              Confirmar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
