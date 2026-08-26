import React, { useState, useEffect } from 'react';
import {
  Box,
  Plus,
  Folder,
  Clock,
  Trash2,
  Sparkles,
  LogOut,
  Building,
  User,
  ArrowRight,
  ShieldCheck,
  Edit3
} from 'lucide-react';
import { CadProject } from '../lib/types';
import { generateZonedLayout, convertZonedLayoutToCADData } from '../engine/zoningEngine';
import { ProfileModal, UserProfileData } from './ProfileModal';
import { getUserProjectsFromStorage, deleteUserProjectFromStorage, SavedUserProject } from '../lib/storage';

interface DashboardProps {
  userProfile?: UserProfileData;
  onUpdateUserProfile?: (updated: UserProfileData) => void;
  onOpenProject: (projectData?: Partial<CadProject>, name?: string, id?: string) => void;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  userProfile: propUserProfile,
  onUpdateUserProfile,
  onOpenProject,
  onLogout
}) => {
  const [localProfile, setLocalProfile] = useState<UserProfileData>({
    fullName: 'Usuário WebCAD',
    email: 'usuario@exemplo.com',
    phone: '',
    profession: 'Arquiteto / Engenheiro',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    plan: 'enterprise'
  });

  const userProfile = propUserProfile || localProfile;

  const handleSaveProfile = (updated: UserProfileData) => {
    setLocalProfile(updated);
    onUpdateUserProfile?.(updated);
  };

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [projects, setProjects] = useState<SavedUserProject[]>([]);

  useEffect(() => {
    getUserProjectsFromStorage().then((list) => {
      setProjects(list);
    });
  }, []);

  const handleCreateNewProject = (templateType: 'empty' | 'zoned') => {
    if (templateType === 'zoned') {
      const zonedData = convertZonedLayoutToCADData(
        generateZonedLayout([
          { name: 'Living Room', width: 6, height: 4, zone: 'social' },
          { name: 'Bedroom', width: 4, height: 3.5, zone: 'private' },
          { name: 'Kitchen', width: 4, height: 3, zone: 'service' }
        ])
      );
      onOpenProject(zonedData, 'Projeto Zoned IA');
    } else {
      onOpenProject({}, 'Novo Projeto CAD');
    }
  };

  const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteUserProjectFromStorage(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="w-full h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col select-none overflow-y-auto">
      {/* Dashboard Header Topbar */}
      <header className="h-14 bg-zinc-900 border-b border-zinc-800 px-6 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-bold text-cyan-400 text-base tracking-wide">
            <Box className="w-6 h-6 text-cyan-400" />
            <span>WebCAD<span className="text-white">Pro</span></span>
          </div>
          <span className="text-xs text-zinc-500 font-mono">| Painel do Projetista</span>
        </div>

        <div className="flex items-center gap-4 text-xs">
          {/* User Profile Button */}
          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 hover:border-cyan-500/60 px-3 py-1.5 rounded-lg text-zinc-300 transition-all hover:bg-zinc-900 group cursor-pointer"
            title="Clique para ver e editar seu Perfil"
          >
            {userProfile.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.fullName}
                className="w-5 h-5 rounded-full object-cover border border-cyan-500/80 group-hover:scale-110 transition-transform"
              />
            ) : (
              <User className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
            )}
            <span className="font-medium">{userProfile.email}</span>
            <span className="text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 px-1.5 py-0.5 rounded font-mono uppercase">
              {userProfile.profession.split(' ')[0]}
            </span>
            <Edit3 className="w-3 h-3 text-zinc-500 group-hover:text-cyan-400 transition-colors ml-0.5" />
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-600/80 border border-red-800/60 px-3 py-1.5 rounded transition-colors font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-8 flex flex-col gap-8">
        {/* Welcome & Stats Banner */}
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-cyan-950/40 border border-zinc-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Olá, {userProfile.fullName}!
            </h1>
            <p className="text-xs text-zinc-400">
              Gerencie seus desenhos 2D, plantas com Zoning inteligente e modelos 3D exportáveis para GLB/DXF.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => handleCreateNewProject('zoned')}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg transition-colors shadow-lg shadow-indigo-950"
            >
              <Sparkles className="w-4 h-4 text-indigo-300" />
              <span>Novo Projeto Zoned</span>
            </button>

            <button
              onClick={() => handleCreateNewProject('empty')}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs rounded-lg transition-colors shadow-lg shadow-cyan-950"
            >
              <Plus className="w-4 h-4" />
              <span>Projeto Vazio</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-lg text-cyan-400">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Total de Projetos</span>
              <div className="text-lg font-bold text-white font-mono">{projects.length}</div>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-indigo-950 border border-indigo-800 rounded-lg text-indigo-400">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Área Total Projetada</span>
              <div className="text-lg font-bold text-white font-mono">
                {projects.reduce((acc, p) => acc + p.area, 0)} m²
              </div>
            </div>
          </div>

          {/* Replaced Card: Plano Ativo & Assinatura */}
          <div
            onClick={() => setIsProfileModalOpen(true)}
            className="bg-zinc-900/60 border border-zinc-800 hover:border-indigo-500/40 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-950 border border-indigo-800 rounded-lg text-indigo-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-zinc-400 text-[11px]">Plano Ativo & Licença</span>
                <div className="text-xs font-bold text-white mt-0.5 flex items-center gap-1.5">
                  <span>
                    {userProfile.plan === 'pro'
                      ? 'Profissional Pro'
                      : userProfile.plan === 'enterprise'
                      ? 'Empresa'
                      : 'Iniciante Grátis'}
                  </span>
                  <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-mono uppercase">
                    Ativo
                  </span>
                </div>
              </div>
            </div>
            <button className="text-[11px] text-indigo-400 hover:underline font-medium">Gerenciar</button>
          </div>
        </div>

        {/* Recent Projects List */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>Histórico de Projetos Recentes</span>
            </h2>
            <span className="text-xs text-zinc-500 font-mono">
              Clique em um projeto para carregar no Canvas
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {projects.length === 0 ? (
              <div className="col-span-3 bg-zinc-900/40 border border-dashed border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-3">
                <Box className="w-10 h-10 text-zinc-600 mb-1" />
                <h3 className="text-sm font-semibold text-zinc-300">Nenhum projeto salvo no momento</h3>
                <p className="text-xs text-zinc-500 max-w-sm">
                  Crie seu primeiro projeto do zero utilizando as ferramentas CAD 2D/3D ou inicie com a recomendação inteligente Zoned.
                </p>
                <button
                  onClick={() => handleCreateNewProject('empty')}
                  className="mt-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Criar Novo Projeto</span>
                </button>
              </div>
            ) : (
              projects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.data, proj.name, proj.id)}
                  className="bg-zinc-900/80 border border-zinc-800 hover:border-cyan-500/50 p-5 rounded-xl flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-1 hover:shadow-xl group select-none"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-2 bg-zinc-800 rounded-lg text-cyan-400 group-hover:bg-cyan-600 group-hover:text-zinc-950 transition-colors">
                        <Box className="w-5 h-5" />
                      </div>
                      <button
                        onClick={(e) => handleDeleteProject(e, proj.id)}
                        className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded transition-colors"
                        title="Excluir Projeto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="font-semibold text-zinc-100 text-sm mb-1 group-hover:text-cyan-300 transition-colors">
                      {proj.name}
                    </h3>

                    <div className="flex items-center gap-3 text-zinc-400 text-xs my-2 font-mono">
                      <span>{proj.roomsCount} cômodos</span>
                      <span>•</span>
                      <span>{proj.area} m²</span>
                    </div>
                  </div>

                  <div className="border-t border-zinc-800/80 pt-3 mt-4 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Modificado {proj.updatedAt}</span>
                    <div className="flex items-center gap-1 text-cyan-400 font-medium group-hover:translate-x-1 transition-transform">
                      <span>Abrir</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* User Profile Edit Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profileData={userProfile}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
};
