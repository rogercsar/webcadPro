import React, { useState } from 'react';
import {
  X,
  User,
  Mail,
  Briefcase,
  MapPin,
  CreditCard,
  Check,
  Save,
  ShieldCheck,
  Phone
} from 'lucide-react';

export interface UserProfileData {
  fullName: string;
  email: string;
  phone: string;
  profession: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  plan: 'free' | 'pro' | 'enterprise';
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileData: UserProfileData;
  onSaveProfile: (updatedData: UserProfileData) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profileData,
  onSaveProfile
}) => {
  const [formData, setFormData] = useState<UserProfileData>({ ...profileData });
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field: keyof UserProfileData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formData);
    setIsSavedNotice(true);
    setTimeout(() => {
      setIsSavedNotice(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950 border border-cyan-800 rounded-lg text-cyan-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100 text-sm">Meu Perfil de Usuário</h3>
              <p className="text-xs text-zinc-400">Gerencie seus dados pessoais, profissão, endereço e plano.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto flex flex-col gap-6 text-xs">
          {/* Status notification */}
          {isSavedNotice && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-400 rounded-lg flex items-center gap-2 font-semibold animate-fade-in">
              <Check className="w-4 h-4" />
              <span>Informações do perfil salvas com sucesso!</span>
            </div>
          )}

          {/* Section 1: Personal Data */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800/80 pb-1.5">
              <User className="w-3.5 h-3.5" /> Dados Pessoais & Contato
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-zinc-400 mb-1">Nome Completo</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  placeholder="Ex: Roger Santos"
                  required
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">E-mail de Acesso</label>
                <div className="relative">
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 pl-8"
                    placeholder="roger@engsoftware.com"
                    required
                  />
                  <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Telefone / WhatsApp</label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 pl-8"
                    placeholder="(11) 99999-8888"
                  />
                  <Phone className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Profissão / Atuação</label>
                <div className="relative">
                  <select
                    value={formData.profession}
                    onChange={(e) => handleChange('profession', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 pl-8"
                  >
                    <option value="Engenheiro Civil">Engenheiro Civil</option>
                    <option value="Arquiteto / Urbanista">Arquiteto / Urbanista</option>
                    <option value="Desenvolvedor de Games">Desenvolvedor de Games</option>
                    <option value="Designer de Interiores">Designer de Interiores</option>
                    <option value="Estudante / Hobbista">Estudante / Hobbista</option>
                    <option value="Outro">Outro</option>
                  </select>
                  <Briefcase className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Address Data */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800/80 pb-1.5">
              <MapPin className="w-3.5 h-3.5" /> Endereço & Localização
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-zinc-400 mb-1">Logradouro / Endereço</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  placeholder="Av. Paulista, 1000 - Cj. 42"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">CEP</label>
                <input
                  type="text"
                  value={formData.zipCode}
                  onChange={(e) => handleChange('zipCode', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 font-mono"
                  placeholder="01310-100"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Cidade</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500"
                  placeholder="São Paulo"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Estado (UF)</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 uppercase"
                  placeholder="SP"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Plan & Subscription */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800/80 pb-1.5">
              <CreditCard className="w-3.5 h-3.5" /> Plano & Assinatura Ativa
            </h4>

            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-950 border border-indigo-800 text-indigo-400 rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-white text-xs block">
                    {formData.plan === 'pro'
                      ? 'Plano Profissional Pro (R$ 29/mês)'
                      : formData.plan === 'enterprise'
                      ? 'Plano Empresa (R$ 99/mês)'
                      : 'Plano Iniciante Grátis'}
                  </span>
                  <span className="text-zinc-500 text-[11px]">
                    {formData.plan === 'pro'
                      ? 'Acesso ilimitado a exportação DXF, GLB 3D, Zoning e IA.'
                      : 'Projetos ilimitados e suporte prioritário.'}
                  </span>
                </div>
              </div>

              <select
                value={formData.plan}
                onChange={(e) => handleChange('plan', e.target.value as UserProfileData['plan'])}
                className="bg-zinc-900 border border-cyan-800 text-cyan-300 font-semibold text-xs rounded-lg px-3 py-1.5 focus:outline-none"
              >
                <option value="free">Iniciante (Grátis)</option>
                <option value="pro">Profissional Pro (R$ 29/mês)</option>
                <option value="enterprise">Empresa (R$ 99/mês)</option>
              </select>
            </div>
          </div>

          {/* Footer Submit Button */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold rounded-lg text-xs shadow-lg shadow-cyan-950"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Alterações</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
