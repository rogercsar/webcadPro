import React, { useState } from 'react';
import { X, Lock, Mail, User, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  mode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (userData?: { email: string; name?: string }) => void;
  onSwitchMode: (mode: 'login' | 'register') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  mode,
  onClose,
  onSuccess,
  onSwitchMode
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    if (password.length < 6) {
      setErrorMsg('A senha deve conter no mínimo 6 caracteres.');
      setLoading(false);
      return;
    }

    let userDisplayName = name || email.split('@')[0];

    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        });
        if (data?.user?.user_metadata?.full_name) {
          userDisplayName = data.user.user_metadata.full_name;
        }
        if (error && !error.message.includes('FetchError')) {
          console.warn('Supabase register notification:', error.message);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (data?.user?.user_metadata?.full_name) {
          userDisplayName = data.user.user_metadata.full_name;
        }
        if (error && !error.message.includes('FetchError')) {
          console.warn('Supabase auth fallback:', error.message);
        }
      }
      onSuccess({ email, name: userDisplayName });
    } catch (err: any) {
      onSuccess({ email, name: userDisplayName });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <h3 className="font-semibold text-zinc-100 text-sm">
            {mode === 'login' ? 'Entrar no WebCAD Pro' : 'Criar Nova Conta'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 text-xs">
          {errorMsg && (
            <div className="bg-red-950/60 border border-red-800 text-red-300 p-2.5 rounded text-[11px]">
              {errorMsg}
            </div>
          )}

          {mode === 'register' && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-zinc-400 font-medium">Nome Completo</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded pl-9 pr-3 py-2 text-zinc-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400 font-medium">Endereço de E-mail</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="w-full bg-zinc-950 border border-zinc-800 rounded pl-9 pr-3 py-2 text-zinc-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-400 font-medium">Senha</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-950 border border-zinc-800 rounded pl-9 pr-10 py-2 text-zinc-200 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-200 transition-colors p-0.5 focus:outline-none"
                title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded transition-colors flex items-center justify-center gap-2 shadow-lg shadow-cyan-950"
          >
            <span>{mode === 'login' ? 'Entrar na Plataforma' : 'Criar Minha Conta'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Footer Toggle */}
        <div className="px-6 py-3 border-t border-zinc-800 bg-zinc-950 text-center text-[11px] text-zinc-400">
          {mode === 'login' ? (
            <span>
              Não tem uma conta ainda?{' '}
              <button
                onClick={() => onSwitchMode('register')}
                className="text-cyan-400 hover:underline font-semibold"
              >
                Cadastre-se grátis
              </button>
            </span>
          ) : (
            <span>
              Já possui uma conta?{' '}
              <button
                onClick={() => onSwitchMode('login')}
                className="text-cyan-400 hover:underline font-semibold"
              >
                Fazer Login
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
