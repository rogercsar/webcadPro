import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  Building,
  Mail,
  Phone,
  FileText,
  Trash2,
  Edit2,
  Folder,
  ArrowRight,
  X,
  Check,
  Briefcase,
  UserCheck,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Client, ProjectType } from '../lib/types';
import {
  getClientsFromStorage,
  saveClientToStorage,
  deleteClientFromStorage,
  getUserProjectsFromStorage,
  SavedUserProject
} from '../lib/storage';

interface ClientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProject?: (
    projectData?: any,
    name?: string,
    id?: string,
    projectType?: ProjectType,
    description?: string
  ) => void;
  onCreateProjectForClient?: (client: Client) => void;
}

export const ClientsModal: React.FC<ClientsModalProps> = ({
  isOpen,
  onClose,
  onOpenProject,
  onCreateProjectForClient
}) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<SavedUserProject[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Selected client for detailed project view
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const loadData = async () => {
    const [loadedClients, loadedProjects] = await Promise.all([
      getClientsFromStorage(),
      getUserProjectsFromStorage()
    ]);
    setClients(loadedClients);
    setProjects(loadedProjects);
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setIsEditing(false);
      setEditingClient(null);
      setDeleteConfirmId(null);
    }
  }, [isOpen]);

  // Compute stats
  const clientStats = useMemo(() => {
    const totalClients = clients.length;
    const totalLinkedProjects = projects.filter((p) => p.clientId || p.clientName).length;
    return { totalClients, totalLinkedProjects };
  }, [clients, projects]);

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return clients;
    const q = searchQuery.toLowerCase();
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q))
    );
  }, [clients, searchQuery]);

  const handleStartCreate = () => {
    setEditingClient(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormCompany('');
    setFormNotes('');
    setFormError(null);
    setIsEditing(true);
  };

  const handleStartEdit = (client: Client, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingClient(client);
    setFormName(client.name);
    setFormEmail(client.email || '');
    setFormPhone(client.phone || '');
    setFormCompany(client.company || '');
    setFormNotes(client.notes || '');
    setFormError(null);
    setIsEditing(true);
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
    setIsEditing(false);
    setEditingClient(null);
  };

  const handleDeleteClient = async (clientId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    await deleteClientFromStorage(clientId);
    setClients((prev) => prev.filter((c) => c.id !== clientId));
    if (selectedClientId === clientId) setSelectedClientId(null);
    setDeleteConfirmId(null);
  };

  const getClientProjects = (client: Client) => {
    return projects.filter(
      (p) => p.clientId === client.id || p.clientName?.toLowerCase() === client.name.toLowerCase()
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none">
      <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-800 text-cyan-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Gestão de Clientes & Vínculos</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono">
                  {clients.length} cadastrados
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Cadastre clientes, gerencie contatos e associe projetos e propostas técnicas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing && (
              <button
                onClick={handleStartCreate}
                className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-950/50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Cliente</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              title="Fechar (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Main List Section */}
          <div className={`flex-1 flex flex-col overflow-hidden border-r border-zinc-800/80 ${isEditing ? 'hidden md:flex' : 'flex'}`}>
            {/* Search & Overview Stats */}
            <div className="p-4 border-b border-zinc-800 bg-zinc-950/40 flex flex-col gap-3">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar cliente por nome, empresa, e-mail ou telefone..."
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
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
            </div>

            {/* Clients Cards List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredClients.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center text-zinc-500 gap-2">
                  <UserCheck className="w-10 h-10 text-zinc-600 mb-1" />
                  <p className="text-sm font-medium text-zinc-400">Nenhum cliente encontrado</p>
                  <p className="text-xs text-zinc-500 max-w-xs">
                    {searchQuery
                      ? 'Nenhum cliente corresponde aos termos da pesquisa.'
                      : 'Cadastre seu primeiro cliente para vinculá-lo aos projetos.'}
                  </p>
                  {!searchQuery && (
                    <button
                      onClick={handleStartCreate}
                      className="mt-3 px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Cadastrar Primeiro Cliente</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredClients.map((client) => {
                  const clientProjs = getClientProjects(client);
                  const isSelected = selectedClientId === client.id;
                  const isConfirmingDelete = deleteConfirmId === client.id;

                  return (
                    <div
                      key={client.id}
                      onClick={() => setSelectedClientId(isSelected ? null : client.id)}
                      className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col gap-3 ${
                        isSelected
                          ? 'bg-cyan-950/20 border-cyan-500 ring-1 ring-cyan-500/30'
                          : 'bg-zinc-950/60 hover:bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {/* Top Row: Name, Company, Action Buttons */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-cyan-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {client.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white flex items-center gap-2">
                              <span>{client.name}</span>
                              {client.company && (
                                <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center gap-1">
                                  <Briefcase className="w-3 h-3 text-zinc-400" />
                                  {client.company}
                                </span>
                              )}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                              {client.email && (
                                <span className="flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-zinc-500" />
                                  {client.email}
                                </span>
                              )}
                              {client.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-zinc-500" />
                                  {client.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => handleStartEdit(client, e)}
                            className="p-1.5 text-zinc-400 hover:text-cyan-300 hover:bg-zinc-800 rounded-lg transition-colors"
                            title="Editar Cliente"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={(e) => handleDeleteClient(client.id, e)}
                                className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold rounded-lg transition-colors"
                              >
                                Confirmar
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="p-1 text-zinc-400 hover:text-white"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmId(client.id);
                              }}
                              className="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
                              title="Excluir Cliente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Notes snippet */}
                      {client.notes && (
                        <p className="text-xs text-zinc-400 bg-zinc-900/70 p-2 rounded-lg border border-zinc-800/80 line-clamp-2">
                          {client.notes}
                        </p>
                      )}

                      {/* Bottom row: Linked Projects and Action */}
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 text-xs text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <Folder className="w-3.5 h-3.5 text-amber-400" />
                          <span>
                            {clientProjs.length === 1
                              ? '1 projeto vinculado'
                              : `${clientProjs.length} projetos vinculados`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {onCreateProjectForClient && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                                onCreateProjectForClient(client);
                              }}
                              className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 hover:underline"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Novo Projeto</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Projects Section for selected client */}
                      {isSelected && (
                        <div className="mt-2 pt-3 border-t border-cyan-800/40 flex flex-col gap-2">
                          <h4 className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                            Projetos Associados:
                          </h4>
                          {clientProjs.length === 0 ? (
                            <p className="text-xs text-zinc-500 italic py-1">
                              Nenhum projeto vinculado a este cliente ainda.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {clientProjs.map((proj) => (
                                <div
                                  key={proj.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onClose();
                                    onOpenProject?.(
                                      proj.data,
                                      proj.name,
                                      proj.id,
                                      proj.projectType,
                                      proj.description
                                    );
                                  }}
                                  className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-700/80 hover:border-cyan-500 hover:bg-zinc-850 flex items-center justify-between transition-colors group cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 truncate">
                                    <Folder className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                                    <span className="text-xs font-semibold text-zinc-200 group-hover:text-white truncate">
                                      {proj.name}
                                    </span>
                                  </div>
                                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-cyan-400 flex-shrink-0 transition-transform group-hover:translate-x-0.5" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Form / Detail Sidebar */}
          {isEditing && (
            <div className="w-full md:w-80 bg-zinc-950/70 p-5 flex flex-col justify-between border-t md:border-t-0 md:border-l border-zinc-800 overflow-y-auto">
              <form onSubmit={handleSaveClient} className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-cyan-400" />
                    <span>{editingClient ? 'Editar Cliente' : 'Novo Cliente'}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="p-1 text-zinc-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {formError && (
                  <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800/80 text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    Nome Completo <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ex: Construtora Alfa, João Silva..."
                    className="bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-zinc-300">Empresa / Razão Social</label>
                  <input
                    type="text"
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    placeholder="Ex: Alfa Empreendimentos LTDA"
                    className="bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-zinc-300">E-mail</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="cliente@exemplo.com"
                    className="bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-zinc-300">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-zinc-300">Observações do Cliente</label>
                  <textarea
                    rows={3}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Ex: Preferência por arquitetura moderna, orçamento aprovado..."
                    className="bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-cyan-950/50 flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Salvar</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
