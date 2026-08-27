import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Users,
  Plus,
  Search,
  Building,
  Mail,
  Phone,
  Folder,
  ArrowRight,
  X,
  Check,
  Briefcase,
  UserCheck,
  Trash2,
  Edit2,
  Calendar,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  FolderPlus,
  User,
  LogOut,
  Edit3,
  Layers
} from 'lucide-react';
import { Client, ProjectType, CadProject } from '../lib/types';
import {
  getClientsFromStorage,
  saveClientToStorage,
  deleteClientFromStorage,
  getUserProjectsFromStorage,
  SavedUserProject
} from '../lib/storage';
import { ProfileModal, UserProfileData } from './ProfileModal';
import { NewProjectModal, NewProjectFormData } from './NewProjectModal';
import { generateZonedLayout, convertZonedLayoutToCADData } from '../engine/zoningEngine';

interface ClientsPageProps {
  userProfile?: UserProfileData;
  onUpdateUserProfile?: (updated: UserProfileData) => void;
  onNavigateToProjects: () => void;
  onOpenProject: (
    projectData?: Partial<CadProject>,
    name?: string,
    id?: string,
    projectType?: ProjectType,
    description?: string
  ) => void;
  onLogout: () => void;
}

export const ClientsPage: React.FC<ClientsPageProps> = ({
  userProfile: propUserProfile,
  onUpdateUserProfile,
  onNavigateToProjects,
  onOpenProject,
  onLogout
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

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [selectedClientForNewProject, setSelectedClientForNewProject] = useState<string | undefined>(undefined);

  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<SavedUserProject[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');

  // Client modal/form state
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete modal confirmation
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    clientId: string | null;
    clientName: string;
  }>({
    isOpen: false,
    clientId: null,
    clientName: ''
  });

  const loadData = async () => {
    const [cList, pList] = await Promise.all([
      getClientsFromStorage(),
      getUserProjectsFromStorage()
    ]);
    setClients(cList);
    setProjects(pList);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute stats
  const stats = useMemo(() => {
    const totalClients = clients.length;
    const totalLinkedProjects = projects.filter((p) => p.clientId || p.clientName).length;
    const clientsWithProjects = new Set(
      projects.map((p) => p.clientId).filter(Boolean)
    ).size;
    const companies = new Set(clients.map((c) => c.company).filter(Boolean)).size;

    return {
      totalClients,
      totalLinkedProjects,
      clientsWithProjects,
      companies
    };
  }, [clients, projects]);

  // Unique companies list for filter
  const companyOptions = useMemo(() => {
    const comps = Array.from(new Set(clients.map((c) => c.company?.trim()).filter(Boolean)));
    return comps as string[];
  }, [clients]);

  // Filtered clients list
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      // Company filter
      if (companyFilter !== 'ALL' && c.company !== companyFilter) return false;

      // Text search
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q))
      );
    });
  }, [clients, searchQuery, companyFilter]);

  const handleOpenCreateForm = () => {
    setEditingClient(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormCompany('');
    setFormNotes('');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEditForm = (client: Client, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingClient(client);
    setFormName(client.name);
    setFormEmail(client.email || '');
    setFormPhone(client.phone || '');
    setFormCompany(client.company || '');
    setFormNotes(client.notes || '');
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('Por favor, informe o nome do cliente.');
      return;
    }

    const saved = await saveClientToStorage({
      id: editingClient?.id,
      name: formName.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim(),
      company: formCompany.trim(),
      notes: formNotes.trim()
    });

    setClients((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
    setIsFormModalOpen(false);
    setEditingClient(null);
  };

  const handleConfirmDelete = async () => {
    if (deleteModal.clientId) {
      await deleteClientFromStorage(deleteModal.clientId);
      setClients((prev) => prev.filter((c) => c.id !== deleteModal.clientId));
      setDeleteModal({ isOpen: false, clientId: null, clientName: '' });
    }
  };

  const getClientProjects = (client: Client) => {
    return projects.filter(
      (p) => p.clientId === client.id || p.clientName?.toLowerCase() === client.name.toLowerCase()
    );
  };

  const handleCreateProjectForClient = (client: Client) => {
    setSelectedClientForNewProject(client.id);
    setIsNewProjectModalOpen(true);
  };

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

  return (
    <div className="w-full h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col select-none overflow-y-auto">
      {/* Header Topbar */}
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
              onClick={onNavigateToProjects}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Projetos CAD</span>
            </button>
            <button
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/80 shadow-sm flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>Clientes & CRM</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3 text-xs">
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
            <span className="font-medium hidden sm:inline">{userProfile.fullName || userProfile.email}</span>
            <Edit3 className="w-3 h-3 text-zinc-500 group-hover:text-cyan-400 transition-colors ml-0.5" />
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-600/80 border border-red-800/60 px-3 py-1.5 rounded transition-colors font-medium"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-8 flex flex-col gap-8">
        {/* Welcome & Action Banner */}
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-cyan-950/40 border border-zinc-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Gestão de Clientes & Contratos
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono font-semibold">
                CRM WebCAD
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Cadastre e organize os contatos dos clientes, empresas e vincule projetos de arquitetura, engenharia e interiores.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={handleOpenCreateForm}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-zinc-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-cyan-950/50 hover:scale-[1.02] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Novo Cliente</span>
            </button>

            <button
              onClick={onNavigateToProjects}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 hover:text-white font-semibold text-xs rounded-xl border border-zinc-700 transition-colors"
            >
              <Folder className="w-4 h-4 text-amber-400" />
              <span>Ver Projetos</span>
            </button>
          </div>
        </div>

        {/* CRM Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-cyan-950 border border-cyan-800 rounded-lg text-cyan-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Total de Clientes</span>
              <div className="text-lg font-bold text-white font-mono">{stats.totalClients}</div>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-amber-950 border border-amber-800 rounded-lg text-amber-400">
              <Folder className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Projetos Vinculados</span>
              <div className="text-lg font-bold text-white font-mono">{stats.totalLinkedProjects}</div>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-emerald-950 border border-emerald-800 rounded-lg text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Clientes Ativos c/ Obras</span>
              <div className="text-lg font-bold text-white font-mono">{stats.clientsWithProjects}</div>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
            <div className="p-2.5 bg-indigo-950 border border-indigo-800 rounded-lg text-indigo-400">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <span className="text-zinc-400 text-[11px]">Empresas / Construtoras</span>
              <div className="text-lg font-bold text-white font-mono">{stats.companies}</div>
            </div>
          </div>
        </div>

        {/* Search, Filter Bar & Clients Cards */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cliente por nome, empresa, e-mail, telefone..."
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-cyan-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
              />
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {companyOptions.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-medium">Empresa:</span>
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="ALL">Todas as Empresas ({clients.length})</option>
                  {companyOptions.map((comp) => (
                    <option key={comp} value={comp}>
                      {comp}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Clients Cards Grid */}
          {filteredClients.length === 0 ? (
            <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center gap-3">
              <Users className="w-12 h-12 text-zinc-600 mb-1" />
              <h3 className="text-base font-semibold text-zinc-300">
                {searchQuery || companyFilter !== 'ALL'
                  ? 'Nenhum cliente corresponde aos filtros aplicados'
                  : 'Nenhum cliente cadastrado no momento'}
              </h3>
              <p className="text-xs text-zinc-500 max-w-md">
                Cadastre seus clientes, construtoras e parceiros para vincular facilmente seus projetos CAD e propostas.
              </p>
              <button
                onClick={handleOpenCreateForm}
                className="mt-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs rounded-xl transition-colors flex items-center gap-2 shadow-lg shadow-cyan-950/50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cadastrar Primeiro Cliente</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredClients.map((client) => {
                const clientProjs = getClientProjects(client);

                return (
                  <div
                    key={client.id}
                    className="bg-zinc-900/80 border border-zinc-800 hover:border-cyan-500/50 p-5 rounded-2xl flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-xl group"
                  >
                    <div className="flex flex-col gap-3">
                      {/* Card Header: Avatar Initial, Name & Actions */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400 font-bold text-sm flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                            {client.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                              {client.name}
                            </h3>
                            {client.company && (
                              <span className="text-[11px] font-medium text-zinc-400 flex items-center gap-1 mt-0.5">
                                <Briefcase className="w-3 h-3 text-zinc-500 flex-shrink-0" />
                                <span className="truncate">{client.company}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Edit & Delete Action Buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => handleOpenEditForm(client, e)}
                            className="p-1.5 text-zinc-400 hover:text-cyan-300 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Editar Cliente"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteModal({
                                isOpen: true,
                                clientId: client.id,
                                clientName: client.name
                              });
                            }}
                            className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Excluir Cliente"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Contact Info Pills */}
                      <div className="flex flex-col gap-1.5 text-xs text-zinc-400 bg-zinc-950/60 p-3 rounded-xl border border-zinc-850">
                        {client.email ? (
                          <a
                            href={`mailto:${client.email}`}
                            className="flex items-center gap-2 hover:text-cyan-300 transition-colors truncate"
                          >
                            <Mail className="w-3.5 h-3.5 text-cyan-400/80 flex-shrink-0" />
                            <span className="truncate">{client.email}</span>
                          </a>
                        ) : (
                          <span className="text-zinc-600 text-[11px] italic">E-mail não informado</span>
                        )}

                        {client.phone ? (
                          <a
                            href={`tel:${client.phone.replace(/[^0-9+]/g, '')}`}
                            className="flex items-center gap-2 hover:text-cyan-300 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-400/80 flex-shrink-0" />
                            <span>{client.phone}</span>
                          </a>
                        ) : (
                          <span className="text-zinc-600 text-[11px] italic">Telefone não informado</span>
                        )}
                      </div>

                      {/* Notes / Technical Observations */}
                      {client.notes && (
                        <p className="text-xs text-zinc-400 bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800/80 line-clamp-2">
                          {client.notes}
                        </p>
                      )}

                      {/* Linked Projects Section */}
                      <div className="flex flex-col gap-1.5 pt-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
                          <span className="flex items-center gap-1.5">
                            <Folder className="w-3.5 h-3.5 text-amber-400" />
                            <span>Projetos Vinculados ({clientProjs.length})</span>
                          </span>
                        </div>

                        {clientProjs.length === 0 ? (
                          <p className="text-[11px] text-zinc-500 italic py-1">
                            Nenhum projeto vinculado ainda.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                            {clientProjs.slice(0, 3).map((proj) => (
                              <div
                                key={proj.id}
                                onClick={() =>
                                  onOpenProject(
                                    proj.data,
                                    proj.name,
                                    proj.id,
                                    proj.projectType || proj.data?.projectType,
                                    proj.description || proj.data?.description
                                  )
                                }
                                className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-cyan-500/60 hover:bg-zinc-900 flex items-center justify-between transition-colors group/item cursor-pointer text-xs"
                              >
                                <span className="font-medium text-zinc-300 group-hover/item:text-white truncate">
                                  {proj.name}
                                </span>
                                <ArrowRight className="w-3 h-3 text-zinc-500 group-hover/item:text-cyan-400 group-hover/item:translate-x-0.5 transition-all flex-shrink-0" />
                              </div>
                            ))}
                            {clientProjs.length > 3 && (
                              <span className="text-[10px] text-zinc-500 font-mono block text-center">
                                + {clientProjs.length - 3} outros projetos
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Quick Action */}
                    <div className="border-t border-zinc-800/80 pt-3 mt-4 flex items-center justify-between">
                      <span className="text-[10px] text-zinc-500 font-mono">
                        Cadastrado em {client.createdAt}
                      </span>
                      <button
                        onClick={() => handleCreateProjectForClient(client)}
                        className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Novo Projeto</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Client Create/Edit Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none">
          <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-950 border border-cyan-800 rounded-xl text-cyan-400">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {editingClient ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Preencha os dados de contato e empresa do cliente.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="p-6 flex flex-col gap-4">
              {formError && (
                <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-zinc-200">
                  Nome Completo <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Construtora Alfa, Dr. Roberto Mendes..."
                  className="bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-zinc-200">
                  Empresa / Razão Social <span className="text-zinc-500 text-[11px] font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  placeholder="Ex: Alfa Empreendimentos Imobiliários"
                  className="bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-200">E-mail</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="contato@cliente.com.br"
                    className="bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-200">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-zinc-200">
                  Observações Técnicas / Briefing
                </label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Terreno plano 15x30m, estilo arquitetônico neoclássico, orçamento até R$ 800k..."
                  className="bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-cyan-950/50 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingClient ? 'Salvar Alterações' : 'Cadastrar Cliente'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none">
          <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-md p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-950 border border-red-800 text-red-400 rounded-xl">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Excluir Cliente</h3>
                <p className="text-xs text-zinc-400">
                  Tem certeza que deseja excluir <strong>{deleteModal.clientName}</strong>?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteModal({ isOpen: false, clientId: null, clientName: '' })}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profileData={userProfile}
        onSaveProfile={(updated) => {
          onUpdateUserProfile?.(updated);
          setLocalProfile(updated);
        }}
      />

      {/* New Project Modal */}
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
