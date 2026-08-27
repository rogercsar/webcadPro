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
  Edit3,
  MoreVertical,
  Download,
  FileCode,
  FileText,
  Share2,
  Globe,
  X,
  Check,
  Users
} from 'lucide-react';
import { CadProject, ProjectType, Client } from '../lib/types';
import { generateZonedLayout, convertZonedLayoutToCADData } from '../engine/zoningEngine';
import { ProfileModal, UserProfileData } from './ProfileModal';
import {
  getUserProjectsFromStorage,
  deleteUserProjectFromStorage,
  SavedUserProject,
  toggleProjectPortfolioStatus,
  saveUserProjectToStorage,
  getClientsFromStorage
} from '../lib/storage';
import { exportProjectToGLB } from '../engine/glbExporter';
import { exportProjectToOBJ } from '../engine/objExporter';
import { exportProjectToPDF } from '../engine/pdfExporter';
import { generateBimReportData, exportBimReportToCSV } from '../engine/bimEngine';
import { ShareModal } from './ShareModal';
import { NewProjectModal, NewProjectFormData } from './NewProjectModal';
import { ClientsModal } from './ClientsModal';

interface DashboardProps {
  userProfile?: UserProfileData;
  onUpdateUserProfile?: (updated: UserProfileData) => void;
  onOpenProject: (
    projectData?: Partial<CadProject>,
    name?: string,
    id?: string,
    projectType?: ProjectType,
    description?: string
  ) => void;
  onLogout: () => void;
  onOpenPublicViewer?: (projectId: string) => void;
  onNavigateToClients?: () => void;
}

const getCategoryBadge = (type?: ProjectType) => {
  switch (type) {
    case 'games':
      return { label: 'Games', color: 'bg-purple-950/80 text-purple-300 border-purple-800' };
    case 'engineering':
      return { label: 'Engenharia', color: 'bg-cyan-950/80 text-cyan-300 border-cyan-800' };
    case 'interior_design':
      return { label: 'Interiores', color: 'bg-amber-950/80 text-amber-300 border-amber-800' };
    case 'architecture':
    default:
      return { label: 'Arquitetura', color: 'bg-emerald-950/80 text-emerald-300 border-emerald-800' };
  }
};

export const Dashboard: React.FC<DashboardProps> = ({
  userProfile: propUserProfile,
  onUpdateUserProfile,
  onOpenProject,
  onLogout,
  onOpenPublicViewer,
  onNavigateToClients
}) => {
  const [localProfile, setLocalProfile] = useState<UserProfileData>({
    fullName: 'Roger César',
    email: 'rogercsardev@gmail.com',
    phone: '65992693812',
    profession: 'Desenvolvedor de Games',
    address: 'R. Onze, 70',
    city: 'Cuiabá',
    state: 'MT',
    zipCode: '78051-420',
    plan: 'enterprise'
  });

  const userProfile = propUserProfile || localProfile;

  useEffect(() => {
    if (propUserProfile) {
      setLocalProfile(propUserProfile);
    }
  }, [propUserProfile]);

  const handleSaveProfile = (updated: UserProfileData) => {
    setLocalProfile(updated);
    onUpdateUserProfile?.(updated);
  };

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isClientsModalOpen, setIsClientsModalOpen] = useState(false);
  const [selectedClientForNewProject, setSelectedClientForNewProject] = useState<string | undefined>(undefined);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('ALL');
  const [projects, setProjects] = useState<SavedUserProject[]>([]);
  const [activeActionMenu, setActiveActionMenu] = useState<string | null>(null);
  const [shareModalProject, setShareModalProject] = useState<SavedUserProject | null>(null);

  const refreshData = () => {
    getUserProjectsFromStorage().then((list) => {
      setProjects(list);
    });
    getClientsFromStorage().then((cList) => {
      setClients(cList);
    });
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.project-action-menu')) {
        setActiveActionMenu(null);
      }
    };
    if (activeActionMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [activeActionMenu]);

  const handleCreateProjectFromModal = (formData: NewProjectFormData) => {
    setIsNewProjectModalOpen(false);
    setSelectedClientForNewProject(undefined);
    let initialData: Partial<CadProject> = {
      projectType: formData.projectType,
      description: formData.description,
      clientId: formData.clientId,
      clientName: formData.clientName
    };
    if (formData.startTemplate === 'zoned') {
      const zonedLayout = generateZonedLayout([
        { name: 'Living Room', width: 6, height: 4, zone: 'social' },
        { name: 'Bedroom', width: 4, height: 3.5, zone: 'private' },
        { name: 'Kitchen', width: 4, height: 3, zone: 'service' }
      ]);
      const converted = convertZonedLayoutToCADData(zonedLayout);
      initialData = {
        ...converted,
        projectType: formData.projectType,
        description: formData.description,
        clientId: formData.clientId,
        clientName: formData.clientName
      };
    }
    onOpenProject(initialData, formData.name, undefined, formData.projectType, formData.description);
  };

  const handleCreateNewProject = (templateType: 'empty' | 'zoned') => {
    setSelectedClientForNewProject(undefined);
    setIsNewProjectModalOpen(true);
  };

  const [renameModal, setRenameModal] = useState<{ isOpen: boolean; project: SavedUserProject | null; newName: string }>({ isOpen: false, project: null, newName: '' });
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; projectId: string | null; projectName: string }>({ isOpen: false, projectId: null, projectName: '' });

  const handleDeleteProject = (e: React.MouseEvent, id: string, name?: string) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    setDeleteModal({ isOpen: true, projectId: id, projectName: name || 'Projeto' });
  };

  const handleRenameProject = (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    setRenameModal({ isOpen: true, project: proj, newName: proj.name });
  };

  const handleExportGLB = (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    const data = proj.data || {};
    exportProjectToGLB(
      data.chains || [],
      data.chainProperties || {},
      data.hostedObjs || [],
      data.floors || [],
      data.items || [],
      data.wiresPipes || [],
      { filename: `${proj.name || 'projeto'}.glb` }
    );
  };

  const handleExportOBJ = async (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    const data = proj.data || {};
    await exportProjectToOBJ(
      data.chains || [],
      data.chainProperties || {},
      data.hostedObjs || [],
      data.floors || [],
      data.items || [],
      data.wiresPipes || [],
      { filename: `${proj.name || 'projeto'}.obj` }
    );
  };

  const handleDownloadBIM = (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    const data = proj.data || {};
    const report = generateBimReportData(
      data.chains || [],
      data.chainProperties || {},
      data.hostedObjs || [],
      data.floors || [],
      data.items || []
    );
    exportBimReportToCSV(report);
  };

  const handleDownloadPDF = (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    if (proj.data) {
      exportProjectToPDF(proj.data, proj.name);
    }
  };

  const handleTogglePortfolio = async (e: React.MouseEvent, proj: SavedUserProject) => {
    e.stopPropagation();
    setActiveActionMenu(null);
    const updated = await toggleProjectPortfolioStatus(proj.id, !proj.inPortfolio);
    if (updated) {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
  };

  return (
    <div className="w-full h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col select-none overflow-y-auto">
      {/* Dashboard Header Topbar */}
      <header className="h-14 bg-zinc-900 border-b border-zinc-800 px-6 flex items-center justify-between z-20 sticky top-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 font-bold text-cyan-400 text-base tracking-wide">
            <Box className="w-6 h-6 text-cyan-400" />
            <span>WebCAD<span className="text-white">Pro</span></span>
          </div>

          <div className="h-5 w-px bg-zinc-800 hidden sm:block" />

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
            <button
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm flex items-center gap-1.5"
            >
              <Folder className="w-3.5 h-3.5 text-cyan-400" />
              <span>Projetos CAD</span>
            </button>
            {onNavigateToClients && (
              <button
                onClick={onNavigateToClients}
                className="px-3 py-1 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Clientes & CRM</span>
              </button>
            )}
          </nav>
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
              onClick={() => setIsNewProjectModalOpen(true)}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-zinc-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-cyan-950/50 hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" />
              <span>Criar Novo Projeto</span>
            </button>

            <button
              onClick={() => onOpenPublicViewer?.('public')}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 hover:text-white font-semibold text-xs rounded-xl border border-zinc-700 transition-colors"
              title="Abrir página pública do seu Portfólio"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Ver Portfólio</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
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

          {/* Client Management Card */}
          <div
            onClick={() => {
              if (onNavigateToClients) onNavigateToClients();
              else setIsClientsModalOpen(true);
            }}
            className="bg-zinc-900/60 border border-zinc-800 hover:border-cyan-500/50 p-4 rounded-xl flex items-center justify-between cursor-pointer transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-lg text-cyan-400 group-hover:bg-cyan-600 group-hover:text-zinc-950 transition-colors">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-zinc-400 text-[11px]">Gestão de Clientes</span>
                <div className="text-lg font-bold text-white font-mono">{clients.length}</div>
              </div>
            </div>
            <button className="text-[11px] text-cyan-400 hover:underline font-semibold flex items-center gap-1">
              <span>Gerenciar</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Plano Ativo & Assinatura */}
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
            <button className="text-[11px] text-indigo-400 hover:underline font-medium">Conta</button>
          </div>
        </div>

        {/* Recent Projects List */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Histórico de Projetos Recentes</span>
              </h2>
              <span className="text-xs text-zinc-500">
                Selecione um projeto para continuar editando no ambiente CAD
              </span>
            </div>

            {/* Filter by Client & Manage Clients Action */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1 text-xs">
                <Users className="w-3.5 h-3.5 text-zinc-400" />
                <select
                  value={selectedClientFilter}
                  onChange={(e) => setSelectedClientFilter(e.target.value)}
                  className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-zinc-900">Todos os Clientes</option>
                  <option value="NO_CLIENT" className="bg-zinc-900">Sem Cliente (Próprios)</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id} className="bg-zinc-900">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => {
                  if (onNavigateToClients) onNavigateToClients();
                  else setIsClientsModalOpen(true);
                }}
                className="px-3 py-1.5 bg-zinc-800/80 hover:bg-zinc-700 text-cyan-400 hover:text-cyan-300 border border-zinc-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Abrir Módulo de Clientes"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Clientes ({clients.length})</span>
              </button>
            </div>
          </div>

          {/* Filtered Projects Grid */}
          {(() => {
            const displayedProjects = projects.filter((proj) => {
              if (selectedClientFilter === 'ALL') return true;
              if (selectedClientFilter === 'NO_CLIENT') return !proj.clientId && !proj.data?.clientId;
              return proj.clientId === selectedClientFilter || proj.data?.clientId === selectedClientFilter;
            });

            if (displayedProjects.length === 0) {
              return (
                <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-3">
                  <Box className="w-10 h-10 text-zinc-600 mb-1" />
                  <h3 className="text-sm font-semibold text-zinc-300">
                    {selectedClientFilter !== 'ALL'
                      ? 'Nenhum projeto encontrado para o filtro de cliente selecionado'
                      : 'Nenhum projeto salvo no momento'}
                  </h3>
                  <p className="text-xs text-zinc-500 max-w-sm">
                    {selectedClientFilter !== 'ALL'
                      ? 'Crie um novo projeto associado a este cliente ou limpe o filtro.'
                      : 'Crie seu primeiro projeto do zero utilizando as ferramentas CAD 2D/3D ou inicie com a recomendação inteligente Zoned.'}
                  </p>
                  <button
                    onClick={() => {
                      if (selectedClientFilter !== 'ALL' && selectedClientFilter !== 'NO_CLIENT') {
                        setSelectedClientForNewProject(selectedClientFilter);
                      }
                      setIsNewProjectModalOpen(true);
                    }}
                    className="mt-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Criar Projeto para este Cliente</span>
                  </button>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {displayedProjects.map((proj) => {
                  const clientName = proj.clientName || proj.data?.clientName;
                  const pType: ProjectType = proj.data?.projectType || proj.projectType || 'architecture';
                  const badge = getCategoryBadge(pType);

                  return (
                    <div
                      key={proj.id}
                      onClick={() =>
                        onOpenProject(
                          proj.data,
                          proj.name,
                          proj.id,
                          pType,
                          proj.data?.description || proj.description
                        )
                      }
                      className="bg-zinc-900/80 border border-zinc-800 hover:border-cyan-500/50 p-5 rounded-xl flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-1 hover:shadow-xl group select-none"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="p-2 bg-zinc-800 rounded-lg text-cyan-400 group-hover:bg-cyan-600 group-hover:text-zinc-950 transition-colors">
                            <Box className="w-5 h-5" />
                          </div>

                          {/* Action Menu Dropdown */}
                          <div className="relative project-action-menu" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveActionMenu(activeActionMenu === proj.id ? null : proj.id);
                              }}
                              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-1 border border-zinc-800/80 hover:border-zinc-700 bg-zinc-950/60"
                              title="Menu de Ações do Projeto"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {activeActionMenu === proj.id && (
                              <div className="absolute right-0 top-full mt-1.5 w-52 bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl py-1.5 z-30 text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-100">
                                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800 mb-1">
                                  Ações do Projeto
                                </div>
                                <button
                                  onClick={(e) => handleExportGLB(e, proj)}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-emerald-400 hover:text-emerald-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <Box className="w-4 h-4 text-emerald-400" />
                                  <span>Exportar GLB</span>
                                </button>
                                <button
                                  onClick={(e) => handleExportOBJ(e, proj)}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-indigo-400 hover:text-indigo-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <FileCode className="w-4 h-4 text-indigo-400" />
                                  <span>Exportar OBJ</span>
                                </button>
                                <button
                                  onClick={(e) => handleDownloadPDF(e, proj)}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-amber-400 hover:text-amber-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <Download className="w-4 h-4 text-amber-400" />
                                  <span>Exportar PDF</span>
                                </button>
                                <button
                                  onClick={(e) => handleDownloadBIM(e, proj)}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-cyan-400 hover:text-cyan-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <FileText className="w-4 h-4 text-cyan-400" />
                                  <span>Exportar Relatório BIM (CSV)</span>
                                </button>
                                <div className="h-px bg-zinc-800 my-1" />
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveActionMenu(null);
                                    setShareModalProject(proj);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-cyan-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <Share2 className="w-4 h-4 text-cyan-400" />
                                  <span>Link de Compartilhamento</span>
                                </button>
                                <button
                                  onClick={(e) => handleTogglePortfolio(e, proj)}
                                  className={`w-full text-left px-3 py-2 hover:bg-zinc-800 flex items-center gap-2.5 font-medium transition-colors ${
                                    proj.inPortfolio
                                      ? 'text-emerald-400 hover:text-emerald-300'
                                      : 'text-zinc-300 hover:text-white'
                                  }`}
                                >
                                  <Globe className={`w-4 h-4 ${proj.inPortfolio ? 'text-emerald-400' : 'text-cyan-400'}`} />
                                  <span>{proj.inPortfolio ? 'Remover do Portfólio' : 'Exibir no Portfólio'}</span>
                                </button>
                                <button
                                  onClick={(e) => handleRenameProject(e, proj)}
                                  className="w-full text-left px-3 py-2 hover:bg-zinc-800 text-cyan-400 hover:text-cyan-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <Edit3 className="w-4 h-4 text-cyan-400" />
                                  <span>Renomear Projeto</span>
                                </button>
                                <div className="h-px bg-zinc-800 my-1" />
                                <button
                                  onClick={(e) => handleDeleteProject(e, proj.id)}
                                  className="w-full text-left px-3 py-2 hover:bg-red-950/60 text-red-400 hover:text-red-300 flex items-center gap-2.5 font-medium transition-colors"
                                >
                                  <Trash2 className="w-4 h-4 text-red-400" />
                                  <span>Excluir Projeto</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full border font-mono uppercase font-semibold flex items-center gap-1 ${badge.color}`}>
                            {badge.label}
                          </span>

                          {clientName && (
                            <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 font-medium flex items-center gap-1">
                              <Users className="w-2.5 h-2.5 text-cyan-400" />
                              <span className="truncate max-w-[120px]">{clientName}</span>
                            </span>
                          )}

                          {proj.inPortfolio && (
                            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.5 rounded-full font-mono uppercase flex items-center gap-0.5 flex-shrink-0">
                              <Globe className="w-2.5 h-2.5" /> Público
                            </span>
                          )}
                        </div>

                        <h3 className="font-semibold text-zinc-100 text-sm mb-1 group-hover:text-cyan-300 transition-colors flex items-center gap-2">
                          <span className="truncate">{proj.name}</span>
                        </h3>

                        {proj.data?.description && (
                          <p className="text-[11px] text-zinc-400 truncate mb-1">
                            {proj.data.description}
                          </p>
                        )}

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
                  );
                })}
              </div>
            );
          })()}
        </div>
      </main>

      {/* User Profile Edit Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profileData={userProfile}
        onSaveProfile={handleSaveProfile}
        onOpenPublicPortfolio={() => onOpenPublicViewer?.('public')}
      />

      {/* Modal de Renomear Projeto */}
      {renameModal.isOpen && renameModal.project && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-5 text-zinc-100 relative select-none">
            <button
              onClick={() => setRenameModal({ isOpen: false, project: null, newName: '' })}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
              <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-xl text-cyan-400 shadow-md">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-100">Renomear Projeto</h3>
                <p className="text-xs text-zinc-400">Altere o nome do seu desenho CAD para organização e exibição no portfólio.</p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (renameModal.newName.trim() && renameModal.project) {
                  const trimmed = renameModal.newName.trim();
                  const targetProj = renameModal.project;
                  setRenameModal({ isOpen: false, project: null, newName: '' });
                  await saveUserProjectToStorage(trimmed, targetProj.data, targetProj.id, targetProj.inPortfolio);
                  const updated = await getUserProjectsFromStorage();
                  setProjects(updated);
                }
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-zinc-400 font-medium">Nome do Projeto</label>
                <input
                  type="text"
                  autoFocus
                  value={renameModal.newName}
                  onChange={(e) => setRenameModal((prev) => ({ ...prev, newName: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-zinc-100 text-sm focus:outline-none focus:border-cyan-500 font-sans shadow-inner"
                  placeholder="Ex: Sobrado Moderno 3D"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setRenameModal({ isOpen: false, project: null, newName: '' })}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold rounded-xl text-xs transition-colors shadow-lg shadow-cyan-950/50 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmar Exclusão de Projeto */}
      {deleteModal.isOpen && deleteModal.projectId && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-5 text-zinc-100 relative select-none">
            <button
              onClick={() => setDeleteModal({ isOpen: false, projectId: null, projectName: '' })}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
              <div className="p-2.5 bg-red-950 border border-red-800 rounded-xl text-red-400 shadow-md">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-100">Excluir Projeto</h3>
                <p className="text-xs text-zinc-400">Tem certeza que deseja excluir o projeto <strong className="text-zinc-200">{deleteModal.projectName}</strong>?</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => setDeleteModal({ isOpen: false, projectId: null, projectName: '' })}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (deleteModal.projectId) {
                    const targetId = deleteModal.projectId;
                    setDeleteModal({ isOpen: false, projectId: null, projectName: '' });
                    await deleteUserProjectFromStorage(targetId);
                    setProjects((prev) => prev.filter((p) => p.id !== targetId));
                  }
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-red-950/50 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Gestão de Clientes */}
      <ClientsModal
        isOpen={isClientsModalOpen}
        onClose={() => {
          setIsClientsModalOpen(false);
          refreshData();
        }}
        onOpenProject={onOpenProject}
        onCreateProjectForClient={(client) => {
          setSelectedClientForNewProject(client.id);
          setIsNewProjectModalOpen(true);
        }}
      />

      {/* Modal de Criação de Novo Projeto com 4 Categorias e Vínculo de Cliente */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => {
          setIsNewProjectModalOpen(false);
          setSelectedClientForNewProject(undefined);
        }}
        onCreateProject={handleCreateProjectFromModal}
        initialClientId={selectedClientForNewProject}
      />
    </div>
  );
};
