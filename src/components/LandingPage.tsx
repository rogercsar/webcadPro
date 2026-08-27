import React, { useEffect, useRef, useMemo } from 'react';
import {
  Box,
  History,
  FolderArchive,
  Armchair,
  Printer,
  BoxSelect,
  CloudUpload,
  Building,
  Sparkles,
  Check,
  ArrowRight,
  Home,
  Layers,
  Grid,
  Bed,
  Sofa,
  Tv,
  Bath,
  Trees,
  Flower2,
  Leaf,
  Sprout,
  Compass,
  Ruler,
  Wrench,
  Lamp,
  Flame,
  Gamepad2,
  Zap,
  Download,
  LucideIcon,
  UserCheck,
  CheckCircle2,
  XCircle,
  PenTool,
  Users,
  Sun,
  Share2,
  Globe,
  Columns,
  Eye,
  Sliders,
  Briefcase
} from 'lucide-react';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onEnterEditor: () => void;
}

interface FloatingIconConfig {
  id: number;
  icon: LucideIcon;
  left: number; // percentage
  top: number; // percentage
  depth: number; // translateZ
  rotate: number; // degrees
  scale: number;
  opacity: number;
  isHighlight?: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenLogin,
  onOpenRegister,
  onEnterEditor
}) => {
  const floatingSceneRef = useRef<HTMLDivElement | null>(null);

  // List of icons representing construction, furniture, and vegetation/plants
  const backgroundIconsList: LucideIcon[] = [
    Building,
    Home,
    Layers,
    Grid,
    Compass,
    Ruler,
    Wrench,
    Armchair,
    Bed,
    Sofa,
    Tv,
    Bath,
    Lamp,
    Flame,
    Trees,
    Flower2,
    Leaf,
    Sprout,
    Users,
    Globe,
    Gamepad2,
    Sparkles
  ];

  // Generate 45 randomly distributed background floating items
  const floatingItems: FloatingIconConfig[] = useMemo(() => {
    const items: FloatingIconConfig[] = [];
    for (let i = 0; i < 45; i++) {
      const IconComponent = backgroundIconsList[i % backgroundIconsList.length];
      items.push({
        id: i,
        icon: IconComponent,
        left: (i * 19 + 7) % 95,
        top: (i * 23 + 5) % 95,
        depth: (i * 37) % 400 - 200,
        rotate: (i * 53) % 360,
        scale: 0.8 + ((i * 13) % 8) / 10,
        opacity: 0.25 + ((i * 7) % 35) / 100,
        isHighlight: i % 7 === 0
      });
    }
    return items;
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!floatingSceneRef.current) return;
      const rotY = (e.clientX / window.innerWidth - 0.5) * 20;
      const rotX = -(e.clientY / window.innerHeight - 0.5) * 20;
      const transX = (e.clientX / window.innerWidth - 0.5) * 30;
      const transY = (e.clientY / window.innerHeight - 0.5) * 30;

      floatingSceneRef.current.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(${transX}px, ${transY}px, 0px)`;
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const features = [
    {
      icon: Sparkles,
      title: 'Render 3D Fotorrealista & SSAO',
      desc: 'Mapeamento ACES Filmic, sombras suaves 2K, oclusão ambiental (SSAO) e materiais PBR calibrados em tempo real.'
    },
    {
      icon: Users,
      title: 'Gestão de Clientes & CRM',
      desc: 'Módulo dedicado para cadastrar clientes, empresas parceiras e organizar múltiplos projetos por contratante.'
    },
    {
      icon: Home,
      title: 'Telhados Automáticos (Roofs)',
      desc: 'Gere telhados 4 Águas, 2 Águas, 1 Água e Mansarda com texturas cerâmicas, asfálticas, metálicas e vidro.'
    },
    {
      icon: Columns,
      title: 'Divisão Dinâmica 2D / 3D',
      desc: 'Split-screen interativo lado a lado ou topo/base com redimensionamento arrastável e modo tela cheia.'
    },
    {
      icon: Globe,
      title: 'Portfólio & Link Público',
      desc: 'Compartilhe seus projetos através de links públicos com visualizador 3D interativo sem necessidade de login.'
    },
    {
      icon: Gamepad2,
      title: 'Exportação 3D (GLB) para Games',
      desc: 'Exporte cenários e modelos 3D com metadata BIM pronta para Unreal Engine, Unity e Godot.'
    },
    {
      icon: FolderArchive,
      title: 'Exportação DXF (AutoCAD)',
      desc: 'Compatibilidade total. Exporte plantas baixas 2D para abrir diretamente no AutoCAD® com camadas e cotas.'
    },
    {
      icon: Building,
      title: 'BIM & Orçamento Quantitativo',
      desc: 'Cálculo automático de áreas em m², quantitativos de alvenaria, portas, pisos e exportação de relatórios CSV.'
    }
  ];

  const projectCategories = [
    {
      id: 'architecture',
      title: 'Arquitetura',
      badge: 'Construção Civil',
      desc: 'Plantas baixas completas, telhados automatizados, terrenos com topografia, cálculos de área e quantitativos BIM.',
      icon: Building,
      color: 'from-emerald-950/60 to-emerald-900/20 border-emerald-800/80 text-emerald-400'
    },
    {
      id: 'engineering',
      title: 'Engenharia',
      badge: 'Estruturas & MEP',
      desc: 'Precisão métrica milimétrica, tubulações hidráulicas, fiação elétrica e exportação nativa em DXF para AutoCAD.',
      icon: Wrench,
      color: 'from-cyan-950/60 to-cyan-900/20 border-cyan-800/80 text-cyan-400'
    },
    {
      id: 'interior_design',
      title: 'Design de Interiores',
      badge: 'Decoração & Layout',
      desc: 'Biblioteca completa de móveis 3D, paginação de pisos de madeira/porcelanato, louças sanitárias e estudo solar.',
      icon: Armchair,
      color: 'from-amber-950/60 to-amber-900/20 border-amber-800/80 text-amber-400'
    },
    {
      id: 'games',
      title: 'Games & Level Design',
      badge: 'Game Development',
      desc: 'Blockout em escala real 1:1, malhas de teste otimizadas e exportação direta em GLB para Unity, Unreal e Godot.',
      icon: Gamepad2,
      color: 'from-purple-950/60 to-purple-900/20 border-purple-800/80 text-purple-400'
    }
  ];

  const targetAudiences = [
    {
      title: 'Arquitetos & Urbanistas',
      role: 'Projetos Arquitetônicos & BIM',
      desc: 'Crie plantas baixas inteligentes, telhados paramétricos com renderização fotorrealista e relatórios quantitativos.',
      icon: Building
    },
    {
      title: 'Engenheiros Civis',
      role: 'Instalações & Estrutura',
      desc: 'Desenhe paredes com espessuras reais, lance tubulações hidráulicas, fiação e exporte diretamente em DXF para AutoCAD.',
      icon: Wrench
    },
    {
      title: 'Designers de Interiores',
      role: 'Layout & Decoração 3D',
      desc: 'Crie layouts completos com mobiliário 2D/3D, louças, pisos de madeira e porcelanato com iluminação solar fotorrealista.',
      icon: Armchair
    },
    {
      title: 'Desenvolvedores de Games',
      role: 'Level Design & Cenários GLB',
      desc: 'Modele salas e cenários 3D direto no browser e exporte modelos em formato GLB com metadados para Unity ou Unreal.',
      icon: Gamepad2
    },
    {
      title: 'Empreiteiros & Construtores',
      role: 'Gestão de Obras & Clientes',
      desc: 'Organize seus clientes, gerencie propostas e compartilhe links públicos de visualização 3D direto pelo WhatsApp.',
      icon: Users
    },
    {
      title: 'Hobbystas & Estudantes',
      role: 'Reformas & Aprendizado',
      desc: 'Simule a reforma da sua casa ou aprenda conceitos de CAD e BIM de forma rápida, gratuita e sem instalar nada.',
      icon: Home
    }
  ];

  return (
    <div className="w-full h-screen overflow-y-auto bg-zinc-950 text-zinc-100 font-sans relative select-none">
      {/* Dynamic 3D Parallax Floating Background Scene (Construction, Furniture, Plants) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          ref={floatingSceneRef}
          className="w-full h-full relative transition-transform duration-200 ease-out"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {floatingItems.map((item) => {
            const IconComp = item.icon;
            return (
              <div
                key={item.id}
                className={`absolute transition-all duration-300 blur-[4px] ${item.isHighlight ? 'text-cyan-400 opacity-50' : 'text-zinc-600 opacity-25'
                  }`}
                style={{
                  left: `${item.left}%`,
                  top: `${item.top}%`,
                  transform: `translateZ(${item.depth}px) rotate(${item.rotate}deg) scale(${item.scale})`,
                  opacity: item.opacity
                }}
              >
                <IconComp className="w-10 h-10 drop-shadow-md" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Navbar (Full Width Across Entire Page) */}
      <nav className="w-full h-16 px-6 md:px-12 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2 text-lg font-bold text-cyan-400 tracking-wide cursor-pointer" onClick={onEnterEditor}>
          <Box className="w-6 h-6 text-cyan-400" />
          <span>WebCAD<span className="text-white">Pro</span></span>
        </div>

        <div className="flex items-center gap-5 text-xs text-zinc-300 font-medium">
          <button
            onClick={() => document.getElementById('categorias')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden lg:inline"
          >
            Categorias
          </button>
          <button
            onClick={() => document.getElementById('render-3d')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Render 3D Fotorrealista
          </button>
          <button
            onClick={() => document.getElementById('crm-clientes')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Gestão de Clientes
          </button>
          <button
            onClick={() => document.getElementById('para-quem')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Público-Alvo
          </button>
          <button
            onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors"
          >
            Preços
          </button>
          <button
            onClick={onOpenLogin}
            className="px-3.5 py-1.5 hover:bg-zinc-800 border border-zinc-700/80 rounded-xl transition-colors cursor-pointer"
          >
            Login
          </button>
          <button
            onClick={onOpenRegister}
            className="px-4 py-1.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-zinc-950 font-bold rounded-xl transition-all shadow-lg shadow-cyan-950/50 cursor-pointer"
          >
            Criar Conta Grátis
          </button>
        </div>
      </nav>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-4">

        {/* Hero Section */}
        <header className="flex flex-col items-center text-center mt-8 mb-20 max-w-4xl mx-auto">
          {/* Release Highlights Pill */}
          {/*<div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 text-xs font-semibold mb-6 shadow-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
            <span>Novo: Render 3D ACES Filmic + SSAO, Telhados Automáticos & Módulo de Clientes CRM</span>
          </div>*/}

          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight mb-6">
            Projetos 2D & 3D Fotorrealistas <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-300 to-emerald-400">
              Direto no seu Navegador.
            </span>
          </h1>

          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed mb-8 max-w-2xl">
            A ferramenta CAD e BIM moderna para <strong className="text-white">Arquitetura</strong>, <strong className="text-white">Engenharia</strong>, <strong className="text-white">Interiores</strong> e <strong className="text-white">Games</strong>. Crie plantas inteligentes com telhados automáticos, gerencie clientes e exporte em <span className="text-cyan-400 font-semibold">GLB (3D)</span> e <span className="text-emerald-400 font-semibold">DXF (AutoCAD)</span>.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <button
              onClick={onEnterEditor}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-zinc-950 font-bold text-sm rounded-xl shadow-xl shadow-cyan-950/60 transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Começar a Projetar Grátis</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('render-3d');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full sm:w-auto px-6 py-3.5 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold text-sm rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Conhecer o Render 3D</span>
            </button>
          </div>
        </header>

        {/* 1. SELETOR DE 4 CATEGORIAS ESPECIALIZADAS */}
        <section id="categorias" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">
              <Grid className="w-4 h-4" /> Setups Especializados
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Projetado para Cada Especialidade</h2>
            <p className="text-zinc-400 text-xs sm:text-sm mt-2 max-w-xl mx-auto">
              Ao iniciar um projeto, escolha entre as 4 categorias principais para calibrar automaticamente escala, unidades e materiais.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {projectCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.id}
                  className={`bg-gradient-to-b ${cat.color} border p-6 rounded-2xl flex flex-col justify-between hover:scale-[1.02] transition-all shadow-xl group`}
                >
                  <div>
                    <div className="p-3 bg-zinc-950/80 border border-zinc-800 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider block mb-1 opacity-80">
                      {cat.badge}
                    </span>
                    <h3 className="text-base font-bold text-white mb-2">{cat.title}</h3>
                    <p className="text-zinc-300 text-xs leading-relaxed">{cat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. SHOWCASE DO RENDERIZADOR 3D FOTORREALISTA */}
        <section id="render-3d" className="mb-24 scroll-mt-24">
          <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-indigo-950/50 border border-zinc-800 rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-center gap-8 justify-between">
              <div className="flex flex-col gap-4 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-semibold w-fit">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Motor Three.js de Última Geração</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Visualização 3D com Qualidade de Render Arquitetônico
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Experimente um nível cinematográfico de visualização em tempo real direto no navegador sem necessidade de placas de vídeo dedicadas de milhares de reais.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 text-xs">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Tone Mapping ACES Filmic</strong>
                      <span className="text-zinc-400 text-[11px]">Correção de cor e faixa dinâmica cinematográfica.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Oclusão de Ambiente SSAO</strong>
                      <span className="text-zinc-400 text-[11px]">Sombreamento de contato realista em rodapés e cantos.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Sombras Suaves 2048px</strong>
                      <span className="text-zinc-400 text-[11px]">Sol físico com mapas 2K sem serrilhado e sem acne.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Materiais PBR Calibrados</strong>
                      <span className="text-zinc-400 text-[11px]">Mármores nobres, madeiras acetinadas e vidros transparentes.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-6 bg-zinc-950/80 border border-zinc-800 rounded-2xl max-w-sm w-full shadow-xl">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <span className="font-bold text-xs text-zinc-200 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-cyan-400" /> Controles 3D ao Vivo
                  </span>
                  <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded font-mono uppercase font-semibold">
                    Ativo
                  </span>
                </div>
                <div className="space-y-3 text-xs text-zinc-300">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Pós-Processamento SSAO</span>
                    <span className="font-mono text-cyan-400 font-bold">Habilitado</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Exposição Tone Mapping</span>
                    <span className="font-mono text-cyan-400 font-bold">1.20 EV</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Resolução de Sombra</span>
                    <span className="font-mono text-cyan-400 font-bold">2048 x 2048</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Espaço de Cor</span>
                    <span className="font-mono text-cyan-400 font-bold">sRGB Rec. 709</span>
                  </div>
                </div>
                <button
                  onClick={onEnterEditor}
                  className="w-full mt-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Experimentar Render 3D Agora
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. SHOWCASE DE CRM E GESTÃO DE CLIENTES */}
        <section id="crm-clientes" className="mb-24 scroll-mt-24">
          <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-cyan-950/40 border border-zinc-800 rounded-3xl p-8 sm:p-12 shadow-2xl">
            <div className="flex flex-col lg:flex-row items-center gap-8 justify-between">
              <div className="flex flex-col gap-4 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 text-xs font-semibold w-fit">
                  <Users className="w-3.5 h-3.5 text-cyan-400" />
                  <span>CRM & Gestão Comercial</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Organize seus Clientes e Contratos em um só Lugar
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Chega de pastas desorganizadas e anotações soltas. Cadastre contatos, empresas parceiras e vincule todos os desenhos e modelos 3D aos respectivos clientes.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 text-xs">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <Briefcase className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Cadastro & Briefing</strong>
                      <span className="text-zinc-400 text-[11px]">Telefones com link de WhatsApp e observações técnicas.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <FolderArchive className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Projetos por Cliente</strong>
                      <span className="text-zinc-400 text-[11px]">Acesse em um clique todos os projetos de cada contratante.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <Share2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Portfólio & Compartilhamento</strong>
                      <span className="text-zinc-400 text-[11px]">Envie o link do projeto 3D para o cliente visualizar no celular.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-850">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block">Criação Rápida Inline</strong>
                      <span className="text-zinc-400 text-[11px]">Cadastre clientes diretamente durante a criação de novos projetos.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-zinc-950/80 border border-zinc-800 rounded-2xl max-w-sm w-full shadow-xl flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400 font-bold text-sm flex items-center justify-center">
                    CA
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Construtora Alpha</h4>
                    <span className="text-[11px] text-zinc-400">alpha@empreendimentos.com.br</span>
                  </div>
                </div>
                <div className="bg-zinc-900/60 p-3 rounded-xl border border-zinc-800 text-xs text-zinc-300">
                  <span className="text-zinc-500 block text-[10px] uppercase font-mono font-bold mb-1">Obras Vinculadas (3)</span>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] py-1 border-b border-zinc-800/80">
                      <span>Residencial Villa Verde</span>
                      <span className="text-cyan-400 font-mono">180m²</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] py-1">
                      <span>Edifício Comercial Prime</span>
                      <span className="text-cyan-400 font-mono">420m²</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={onEnterEditor}
                  className="w-full py-2 bg-gradient-to-r from-cyan-500 to-cyan-400 text-zinc-950 font-bold text-xs rounded-xl shadow-md cursor-pointer hover:from-cyan-400 hover:to-cyan-300 transition-all"
                >
                  Abrir Módulo de Clientes
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. RECURSOS PODEROSOS GRID */}
        <section id="features" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Recursos Poderosos & Completos</h2>
            <p className="text-zinc-400 text-xs sm:text-sm">
              Tudo o que você precisa para desenhar, quantificar, renderizar e gerenciar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  className="bg-zinc-900/80 border border-zinc-800/80 p-5 rounded-2xl flex flex-col gap-3 hover:border-cyan-500/40 transition-all hover:-translate-y-1 backdrop-blur group"
                >
                  <div className="p-2.5 bg-cyan-950/60 border border-cyan-800/60 rounded-xl w-fit text-cyan-400 group-hover:scale-110 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-zinc-100 text-sm">{f.title}</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. PARA QUEM É SECTION */}
        <section id="para-quem" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">
              <UserCheck className="w-4 h-4" /> Público-Alvo
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Para Quem É o WebCAD Pro?</h2>
            <p className="text-zinc-400 text-xs sm:text-sm mt-2 max-w-xl mx-auto">
              Desenvolvido com foco nas necessidades reais de quem projeta, constrói e modela.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {targetAudiences.map((aud, i) => {
              const Icon = aud.icon;
              return (
                <div
                  key={i}
                  className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/50 transition-all hover:-translate-y-1 backdrop-blur shadow-lg group"
                >
                  <div>
                    <div className="p-3 bg-cyan-950/80 border border-cyan-800/80 rounded-xl w-fit text-cyan-400 mb-4 group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] text-cyan-400 font-mono font-bold uppercase tracking-wider block mb-1">
                      {aud.role}
                    </span>
                    <h3 className="text-base font-bold text-white mb-2">{aud.title}</h3>
                    <p className="text-zinc-400 text-xs leading-relaxed">{aud.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. DIFERENCIAIS COMPETITIVOS (VS OUTROS SOFTWARES) */}
        <section id="comparativo" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">
              <CheckCircle2 className="w-4 h-4" /> Comparativo de Mercado
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Diferenciais Competitivos</h2>
            <p className="text-zinc-400 text-xs sm:text-sm mt-2 max-w-xl mx-auto">
              Veja por que o WebCAD Pro é a solução mais inteligente frente a programas tradicionais.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <thead>
                <tr className="bg-zinc-950 border-b border-zinc-800">
                  <th className="p-4 font-bold text-zinc-300">Recurso / Característica</th>
                  <th className="p-4 font-bold text-cyan-400 bg-cyan-950/40 border-x border-cyan-800/60">
                    WebCAD Pro ⚡
                  </th>
                  <th className="p-4 font-bold text-zinc-400">Softwares Tradicionais (AutoCAD/Revit)</th>
                  <th className="p-4 font-bold text-zinc-400">Ferramentas 2D Genéricas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Instalação & Requisitos</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300">
                    ⚡ 100% Web (Zero Downloads)
                  </td>
                  <td className="p-4 text-zinc-400">Instaladores de 15GB+ e PCs caros</td>
                  <td className="p-4 text-zinc-400">Web básico</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Render 3D Fotorrealista SSAO</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> ACES Filmic + Sombras 2K + SSAO
                  </td>
                  <td className="p-4 text-zinc-400">Exige plugins pesados ou softwares de render</td>
                  <td className="p-4 text-zinc-400">3D sem reflexos ou indisponível</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Gestão de Clientes & CRM</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Módulo Nativo Integrado
                  </td>
                  <td className="p-4 text-zinc-400">Não incluso (exige CRM externo pago)</td>
                  <td className="p-4 text-zinc-400">Não disponível</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Exportação 3D GLB p/ Game Devs</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Nativa com Metadados BIM
                  </td>
                  <td className="p-4 text-zinc-400">Requer plugins pagos ou conversões</td>
                  <td className="p-4 text-zinc-400">Não disponível</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Exportação DXF (AutoCAD)</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Nativo e 100% Compatível
                  </td>
                  <td className="p-4 text-zinc-400">Nativo</td>
                  <td className="p-4 text-zinc-400">Raramente suportado</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Custo & Assinatura</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300">
                    💚 Plano Grátis & Pro Acessível
                  </td>
                  <td className="p-4 text-zinc-400">Milhares de R$ anuais por licença</td>
                  <td className="p-4 text-zinc-400">Assinaturas limitadas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. PRICING PLANS SECTION */}
        <section id="pricing" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Planos Transparentes e Acessíveis</h2>
            <p className="text-zinc-400 text-xs sm:text-sm">
              Comece gratuitamente hoje mesmo e escale com recursos profissionais.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Plan 1 */}
            <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between backdrop-blur">
              <div>
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Iniciante Grátis
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 0 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Projetos CAD 2D/3D Básicos
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Biblioteca de Objetos
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Gestão de Clientes Básica
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Exportação em PDF
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Criar Conta Grátis
              </button>
            </div>

            {/* Plan 2 Featured */}
            <div className="bg-zinc-900/90 border-2 border-cyan-500 p-6 rounded-2xl flex flex-col justify-between shadow-xl shadow-cyan-950/40 relative backdrop-blur">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-cyan-400 text-zinc-950 text-[10px] font-bold px-3 py-0.5 rounded-full uppercase shadow-md">
                Recomendado
              </span>
              <div>
                <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                  Profissional Pro
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 29 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-200">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Projetos Ilimitados
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Render 3D Fotorrealista SSAO
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Exportação DXF (AutoCAD) & GLB
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> CRM de Clientes Completo
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Telhados Automáticos & BIM
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-zinc-950 text-xs font-bold rounded-xl transition-all shadow-lg cursor-pointer"
              >
                Assinar Pro Agora
              </button>
            </div>

            {/* Plan 3 */}
            <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between backdrop-blur">
              <div>
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Empresa / Escritório
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 99 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Tudo do Plano Pro
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Múltiplos Usuários / Equipe
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Portfólio Público Personalizado
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Suporte Prioritário VIP
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Contatar Vendas
              </button>
            </div>
          </div>
        </section>

      </div>

      {/* Footer (Full Width Across Entire Page) */}
      <footer className="w-full border-t border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md py-8 px-6 md:px-12 text-center text-xs text-zinc-500 flex flex-col gap-2 relative z-10 mt-16">
        <div className="flex items-center justify-center gap-2 font-bold text-cyan-400">
          <Box className="w-4 h-4" /> WebCAD Pro
        </div>
        <div className="flex justify-center gap-4 text-zinc-400 my-1">
          <a href="#" className="hover:underline">Termos de Uso</a> •
          <a href="#" className="hover:underline">Política de Privacidade</a> •
          <a href="#" className="hover:underline">Ajuda & Suporte</a>
        </div>
        <p>© 2026 WebCAD Pro. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
};
