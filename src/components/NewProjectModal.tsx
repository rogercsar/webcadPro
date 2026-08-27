import React, { useState, useEffect } from 'react';
import {
  Box,
  Compass,
  Building,
  Sofa,
  Gamepad2,
  Sparkles,
  Layers,
  Check,
  X,
  ArrowRight,
  Ruler,
  Maximize2,
  LucideIcon
} from 'lucide-react';
import { ProjectType, Client } from '../lib/types';
import { getClientsFromStorage, saveClientToStorage } from '../lib/storage';
import { Users, PlusCircle, Briefcase, Phone, Mail } from 'lucide-react';

export interface NewProjectFormData {
  name: string;
  description: string;
  projectType: ProjectType;
  clientId?: string;
  clientName?: string;
  startTemplate: 'empty' | 'zoned';
}

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (formData: NewProjectFormData) => void;
  initialClientId?: string;
}

interface ProjectCategoryOption {
  type: ProjectType;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  colorClass: string;
  borderActiveClass: string;
  bgActiveClass: string;
  badgeClass: string;
  unitLabel: string;
  snapLabel: string;
  terrainLabel: string;
  highlights: string[];
}

const PROJECT_CATEGORIES: ProjectCategoryOption[] = [
  {
    type: 'architecture',
    title: 'Arquitetura',
    subtitle: 'Foco em construções, plantas baixas completas, telhados 3D e terrenos.',
    icon: Compass,
    colorClass: 'text-emerald-400',
    borderActiveClass: 'border-emerald-500 ring-2 ring-emerald-500/30',
    bgActiveClass: 'bg-emerald-950/30',
    badgeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    unitLabel: 'Metros (m)',
    snapLabel: '0.50m (Padrão)',
    terrainLabel: 'Grama / Jardim',
    highlights: ['Plantas Baixas 2D', 'Telhado 4 Águas', 'Esquadrias & Paredes', 'Paisagismo']
  },
  {
    type: 'engineering',
    title: 'Engenharia',
    subtitle: 'Foco em estruturas, precisão métrica milimétrica e canteiro de obras.',
    icon: Building,
    colorClass: 'text-cyan-400',
    borderActiveClass: 'border-cyan-500 ring-2 ring-cyan-500/30',
    bgActiveClass: 'bg-cyan-950/30',
    badgeClass: 'bg-cyan-950 text-cyan-300 border-cyan-800',
    unitLabel: 'Metros / mm',
    snapLabel: '0.25m (Precisão)',
    terrainLabel: 'Cimento / Concreto',
    highlights: ['Eixos Estruturais', 'Instalações MEP', 'Detecção Conflitos', 'BIM Quantitativo']
  },
  {
    type: 'interior_design',
    title: 'Design de Interiores',
    subtitle: 'Foco em layout de ambientes, móveis 3D, decoração e acabamentos.',
    icon: Sofa,
    colorClass: 'text-amber-400',
    borderActiveClass: 'border-amber-500 ring-2 ring-amber-500/30',
    bgActiveClass: 'bg-amber-950/30',
    badgeClass: 'bg-amber-950 text-amber-300 border-amber-800',
    unitLabel: 'Centímetros (cm)',
    snapLabel: '0.25m (Fino)',
    terrainLabel: 'Piso Cerâmico / Deck',
    highlights: ['Mobiliário & Decoração', 'Pisos & Revestimentos', 'Texturas PBR', 'Luminotécnica']
  },
  {
    type: 'games',
    title: 'Games (Level Design)',
    subtitle: 'Foco em Level Design, blockout, malhas de teste e entidades de jogo.',
    icon: Gamepad2,
    colorClass: 'text-purple-400',
    borderActiveClass: 'border-purple-500 ring-2 ring-purple-500/30',
    bgActiveClass: 'bg-purple-950/30',
    badgeClass: 'bg-purple-950 text-purple-300 border-purple-800',
    unitLabel: 'Engine Units (1m)',
    snapLabel: '1.00m (Blockout Rígido)',
    terrainLabel: 'Grid Greybox Prototipagem',
    highlights: ['Player/Enemy Spawns', 'Checkpoints & Triggers', 'Textura Greybox 1m', 'Export OBJ/GLB']
  }
];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  initialClientId
}) => {
  const [name, setName] = useState('Novo Projeto WebCAD');
  const [description, setDescription] = useState('');
  const [selectedType, setSelectedType] = useState<ProjectType>('architecture');
  const [template, setTemplate] = useState<'empty' | 'zoned'>('empty');

  // Clients state
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId || '');
  const [isAddingClientInline, setIsAddingClientInline] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('Novo Projeto WebCAD');
      setDescription('');
      setSelectedType('architecture');
      setTemplate('empty');
      setIsAddingClientInline(false);
      getClientsFromStorage().then((list) => {
        setClients(list);
        if (initialClientId) {
          setSelectedClientId(initialClientId);
        } else {
          setSelectedClientId('');
        }
      });
    }
  }, [isOpen, initialClientId]);

  const handleQuickAddClient = async () => {
    if (!newClientName.trim()) return;
    const created = await saveClientToStorage({
      name: newClientName.trim(),
      company: newClientCompany.trim(),
      phone: newClientPhone.trim(),
      email: newClientEmail.trim()
    });
    setClients((prev) => [created, ...prev]);
    setSelectedClientId(created.id);
    setIsAddingClientInline(false);
    setNewClientName('');
    setNewClientCompany('');
    setNewClientPhone('');
    setNewClientEmail('');
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenClient = clients.find((c) => c.id === selectedClientId);

    onCreateProject({
      name: name.trim() || 'Novo Projeto WebCAD',
      description: description.trim(),
      projectType: selectedType,
      clientId: chosenClient ? chosenClient.id : undefined,
      clientName: chosenClient ? chosenClient.name : undefined,
      startTemplate: template
    });
  };

  const currentCategory = PROJECT_CATEGORIES.find((c) => c.type === selectedType) || PROJECT_CATEGORIES[0];
  const activeClient = clients.find((c) => c.id === selectedClientId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none">
      <div className="bg-zinc-900 border border-zinc-700/80 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 ${currentCategory.colorClass}`}>
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Criar Novo Projeto</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono font-semibold uppercase ${currentCategory.badgeClass}`}>
                  {currentCategory.title}
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Configure o escopo, cliente vinculado e a categoria técnica do projeto.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
            title="Fechar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {/* Inputs Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-200">
                Nome do Projeto <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Residência Contemporânea, Fase 01 Arena..."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-zinc-200">
                Descrição <span className="text-zinc-500 text-[11px] font-normal">(Opcional)</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Planta de 2 pavimentos com área de lazer..."
                className="w-full bg-zinc-950 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Client Linkage Selector */}
          <div className="flex flex-col gap-2 bg-zinc-950/60 p-3.5 rounded-xl border border-zinc-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>Vincular a um Cliente</span>
              </label>
              <button
                type="button"
                onClick={() => setIsAddingClientInline(!isAddingClientInline)}
                className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{isAddingClientInline ? 'Cancelar Cadastro' : '+ Cadastrar Novo Cliente'}</span>
              </button>
            </div>

            {/* Quick Add Client Inline Form */}
            {isAddingClientInline ? (
              <div className="mt-1 p-3 bg-zinc-900 border border-cyan-800/80 rounded-xl flex flex-col gap-2.5 animate-fadeIn">
                <span className="text-[11px] font-bold text-cyan-300">Cadastro Rápido de Cliente:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Nome do Cliente *"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Empresa / Razão Social"
                    value={newClientCompany}
                    onChange={(e) => setNewClientCompany(e.target.value)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Telefone / WhatsApp"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder="E-mail"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingClientInline(false)}
                    className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-lg transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickAddClient}
                    disabled={!newClientName.trim()}
                    className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Salvar e Selecionar</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="flex-1 bg-zinc-900 border border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none transition-colors"
                >
                  <option value="">Nenhum / Projeto Próprio</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `• ${c.company}` : ''} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>

                {activeClient && (
                  <span className="text-[10px] px-2.5 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-semibold whitespace-nowrap flex items-center gap-1">
                    <Check className="w-3 h-3 text-cyan-400" />
                    <span>Vinculado</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Project Type Category Selector Cards */}
          <div className="flex flex-col gap-2.5">
            <label className="text-xs font-semibold text-zinc-200 flex items-center justify-between">
              <span>Selecione a Categoria Principal</span>
              <span className="text-[11px] text-zinc-400 font-normal">
                Configura automaticamente o ambiente 2D e 3D
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PROJECT_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedType === cat.type;
                return (
                  <div
                    key={cat.type}
                    onClick={() => setSelectedType(cat.type)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 flex flex-col justify-between gap-3 ${
                      isSelected
                        ? `${cat.borderActiveClass} ${cat.bgActiveClass} shadow-lg shadow-black/40`
                        : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-lg bg-zinc-900 border border-zinc-800 ${cat.colorClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
                            {cat.title}
                          </h3>
                        </div>
                      </div>

                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? `${cat.badgeClass} border-current`
                          : 'border-zinc-700 bg-zinc-900'
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {cat.subtitle}
                    </p>

                    {/* Highlights tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-zinc-800/80">
                      {cat.highlights.map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-zinc-900 text-zinc-300 border border-zinc-800 px-2 py-0.5 rounded-md font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dynamic Setup Summary Box */}
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <Ruler className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>
                <strong className="text-white">Setup Base:</strong> {currentCategory.unitLabel} • Snap: <span className="font-mono text-cyan-300">{currentCategory.snapLabel}</span> • Terreno 3D: <span className="text-zinc-200">{currentCategory.terrainLabel}</span>
              </span>
            </div>

            {/* Template Choice */}
            <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setTemplate('empty')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                  template === 'empty'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Em Branco
              </button>
              <button
                type="button"
                onClick={() => setTemplate('zoned')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  template === 'zoned'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                title="Começar com esboço de planta inteligente gerado por IA"
              >
                <Sparkles className="w-3 h-3 text-indigo-300" />
                <span>Layout Zoned IA</span>
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-bold text-zinc-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl shadow-lg shadow-cyan-950 flex items-center gap-2 transition-all hover:scale-[1.02]"
            >
              <span>Criar Projeto & Iniciar Editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
