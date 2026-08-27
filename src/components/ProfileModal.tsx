import React, { useState, useEffect } from 'react';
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
  Phone,
  Camera,
  Upload,
  Globe,
  Copy,
  Eye,
  Box
} from 'lucide-react';
import { SavedUserProject, getUserProjectsFromStorage, toggleProjectPortfolioStatus, saveUserProfileToDatabase } from '../lib/storage';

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
  avatarUrl?: string;
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileData: UserProfileData;
  onSaveProfile: (updatedData: UserProfileData) => void;
  onOpenPublicPortfolio?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profileData,
  onSaveProfile,
  onOpenPublicPortfolio
}) => {
  const [formData, setFormData] = useState<UserProfileData>({ ...profileData });
  const [isSavedNotice, setIsSavedNotice] = useState(false);
  const [userProjects, setUserProjects] = useState<SavedUserProject[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync state whenever modal is opened or profileData changes
  useEffect(() => {
    if (isOpen) {
      let active = { ...profileData };
      try {
        const saved = localStorage.getItem('webcad_user_profile');
        if (saved) {
          active = { ...profileData, ...JSON.parse(saved) };
        }
      } catch (e) {}
      setFormData(active);
      getUserProjectsFromStorage().then((list) => setUserProjects(list));
    }
  }, [isOpen, profileData]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanName = formData.fullName.trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
  const userSlug = encodeURIComponent(cleanName) || 'user';
  const masterPortfolioUrl = `${window.location.origin}${window.location.pathname}?portfolio=${userSlug}`;

  const handleCopyMasterLink = () => {
    navigator.clipboard.writeText(masterPortfolioUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleToggleProjectInPortfolio = async (e: React.MouseEvent, id: string, currentStatus: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    const nextStatus = !currentStatus;
    setUserProjects((prev) => prev.map((p) => (p.id === id ? { ...p, inPortfolio: nextStatus } : p)));
    await toggleProjectPortfolioStatus(id, nextStatus);
  };

  const handleChange = (field: keyof UserProfileData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 256;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.85);
            setFormData((prev) => ({ ...prev, avatarUrl: compressed }));
          } else {
            setFormData((prev) => ({ ...prev, avatarUrl: evt.target?.result as string }));
          }
        };
        img.onerror = () => {
          setFormData((prev) => ({ ...prev, avatarUrl: evt.target?.result as string }));
        };
        img.src = evt.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveUserProfileToDatabase(formData);
    onSaveProfile(formData);
    setIsSavedNotice(true);
    setTimeout(() => {
      setIsSavedNotice(false);
    }, 4000);
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div className="flex items-center gap-3">
            {formData.avatarUrl ? (
              <img
                src={formData.avatarUrl}
                alt={formData.fullName}
                className="w-9 h-9 rounded-full object-cover border border-cyan-500 shadow"
              />
            ) : (
              <div className="p-2 bg-cyan-950 border border-cyan-800 rounded-lg text-cyan-400">
                <User className="w-5 h-5" />
              </div>
            )}
            <div>
              <h3 className="font-bold text-zinc-100 text-sm">Meu Perfil de Usuário</h3>
              <p className="text-xs text-zinc-400">Gerencie seus dados pessoais, foto, endereço e plano.</p>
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

          {/* Section 0: Avatar / Foto do Usuário */}
          <div className="flex items-center gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
            <div className="relative group flex-shrink-0">
              {formData.avatarUrl ? (
                <img
                  src={formData.avatarUrl}
                  alt="Foto do Perfil"
                  className="w-16 h-16 rounded-full object-cover border-2 border-cyan-500 shadow-md"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-cyan-950 border-2 border-cyan-500 flex items-center justify-center text-cyan-400 shadow-md">
                  <User className="w-8 h-8" />
                </div>
              )}
              <label
                htmlFor="avatar-upload-file"
                className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white"
                title="Alterar Foto de Perfil"
              >
                <Camera className="w-5 h-5 text-cyan-300" />
              </label>
              <input
                type="file"
                id="avatar-upload-file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
            </div>

            <div className="flex-1 flex flex-col gap-1.5">
              <span className="font-semibold text-zinc-200 text-xs">Foto de Perfil do Usuário</span>
              <p className="text-[11px] text-zinc-400">
                Escolha um arquivo de imagem do seu dispositivo para atualizar sua foto.
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <label
                  htmlFor="avatar-upload-file"
                  className="px-3 py-1 bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 rounded text-[11px] font-medium cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Escolher Imagem...</span>
                </label>
                {formData.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, avatarUrl: '' }))}
                    className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 rounded text-[11px] transition-colors"
                  >
                    Remover Foto
                  </button>
                )}
              </div>
            </div>
          </div>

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
                    value={formData.profession || 'Desenvolvedor de Games'}
                    onChange={(e) => handleChange('profession', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-cyan-500 pl-8"
                  >
                    <option value="Desenvolvedor de Games">Desenvolvedor de Games</option>
                    <option value="Engenheiro Civil">Engenheiro Civil</option>
                    <option value="Arquiteto / Urbanista">Arquiteto / Urbanista</option>
                    <option value="Arquiteto / Engenheiro">Arquiteto / Engenheiro</option>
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

          {/* Section: Master Public Portfolio */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800/80 pb-1.5">
              <Globe className="w-3.5 h-3.5" /> Meu Portfólio Público (Link Único)
            </h4>

            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">Seu Link Público Compartilhável:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={masterPortfolioUrl}
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyMasterLink}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      copiedLink
                        ? 'bg-emerald-600 text-white'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-zinc-950 shadow-md shadow-cyan-950'
                    }`}
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'Copiado!' : 'Copiar Link'}</span>
                  </button>

                  {onOpenPublicPortfolio && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPublicPortfolio();
                      }}
                      className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 rounded-lg text-xs font-semibold flex items-center gap-1 border border-zinc-700"
                      title="Visualizar Portfólio Público"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="hidden sm:inline">Visualizar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Projects Selection List */}
              <div className="flex flex-col gap-2 border-t border-zinc-800/80 pt-3">
                <span className="text-[11px] font-semibold text-zinc-400">
                  Selecione os projetos que serão exibidos no seu Portfólio Público:
                </span>

                {userProjects.length === 0 ? (
                  <p className="text-[11px] text-zinc-500 italic">Nenhum projeto salvo no momento.</p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                    {userProjects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-zinc-700 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 truncate pr-2">
                          <Box className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                          <span className="font-semibold text-zinc-200 truncate">{p.name}</span>
                          <span className="text-[10px] text-zinc-500 font-mono flex-shrink-0">• {p.area} m²</span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleToggleProjectInPortfolio(e, p.id, !!p.inPortfolio)}
                          className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            p.inPortfolio ? 'bg-emerald-500' : 'bg-zinc-700'
                          }`}
                          title={p.inPortfolio ? 'Remover do Portfólio' : 'Exibir no Portfólio'}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              p.inPortfolio ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
          <div className="pt-2 flex items-center justify-between border-t border-zinc-800/80 mt-2">
            {isSavedNotice ? (
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-950/90 border border-emerald-800 px-3.5 py-1.5 rounded-lg animate-in fade-in">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Alterações salvas com sucesso!</span>
              </div>
            ) : <div />}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-semibold transition-colors"
              >
                Fechar
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold rounded-lg text-xs shadow-lg shadow-cyan-950 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
