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
  PenTool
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
    Sprout
  ];

  // Generate 45 randomly distributed background floating items
  const floatingItems: FloatingIconConfig[] = useMemo(() => {
    const items: FloatingIconConfig[] = [];
    for (let i = 0; i < 45; i++) {
      const IconComponent = backgroundIconsList[i % backgroundIconsList.length];
      items.push({
        id: i,
        icon: IconComponent,
        left: (i * 19 + 7) % 95, // distributed across width 0..95%
        top: (i * 23 + 5) % 95,  // distributed across height 0..95%
        depth: (i * 37) % 400 - 200, // translateZ depth -200px .. 200px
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
      icon: Gamepad2,
      title: 'Exportação 3D (GLB) para Game Devs',
      desc: 'Exporte cenários e modelos 3D com metadata BIM pronta para Unity, Unreal Engine e Godot.'
    },
    {
      icon: Zap,
      title: 'Ultra Leve & Sem Instalação',
      desc: 'Roda 100% no navegador. Desenhe projetos complexos de forma simples e rápida sem programas pesados.'
    },
    {
      icon: FolderArchive,
      title: 'Exportação DXF (AutoCAD)',
      desc: 'Compatibilidade total. Exporte plantas baixas 2D para abrir diretamente no AutoCAD®.'
    },
    {
      icon: Armchair,
      title: 'Mobiliário & Paisagismo Drag & Drop',
      desc: 'Biblioteca completa: móveis, banho, cozinha, fiação, tubulações e vegetação 3D. Arraste e solte.'
    },
    {
      icon: History,
      title: 'Undo/Redo Infinito',
      desc: 'Errou? Sem problemas. Navegue pelo histórico de alterações com Ctrl+Z.'
    },
    {
      icon: Printer,
      title: 'Impressão Técnica & Cotas',
      desc: 'Gere PDFs com carimbo editável, escalas e cotas automáticas.'
    },
    {
      icon: Building,
      title: 'Integração BIM & Zoning',
      desc: 'Organização automática por zonas funcionais e relatórios quantitativos orçamentários.'
    },
    {
      icon: Sparkles,
      title: 'Assistente IA',
      desc: 'Deixe a IA otimizar o layout, interpretar comandos de voz/texto e sugerir design.'
    }
  ];

  const targetAudiences = [
    {
      title: 'Arquitetos & Urbanistas',
      role: 'Projetos de Arquitetura & BIM',
      desc: 'Crie plantas baixas inteligentes, organizadas por zonas funcionais (Zoned), com tabelas de quantitativos BIM automáticas.',
      icon: Building
    },
    {
      title: 'Engenheiros Civis',
      role: 'Instalações & Estrutura',
      desc: 'Desenhe paredes com espessuras reais, lance tubulações, fiação e exporte diretamente em DXF para AutoCAD.',
      icon: Wrench
    },
    {
      title: 'Designers de Interiores',
      role: 'Layout & Decoração',
      desc: 'Crie layouts completos com mobiliário 2D/3D, louças, pisos de madeira e porcelanato por arrastar e soltar.',
      icon: Armchair
    },
    {
      title: 'Desenvolvedores de Games & 3D',
      role: 'Cenários & Ambientes GLB',
      desc: 'Modele salas e cenários 3D direto no browser e exporte modelos em formato GLB com metadados para Unity ou Unreal Engine.',
      icon: Gamepad2
    },
    {
      title: 'Hobbystas & Estudantes',
      role: 'Reformas & Aprendizado',
      desc: 'Simule a reforma da sua casa ou aprenda conceitos de CAD e BIM de forma rápida, gratuita e sem instalar programas de 15GB.',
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

        <div className="flex items-center gap-6 text-xs text-zinc-300 font-medium">
          <button
            onClick={() => document.getElementById('para-quem')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Para Quem É
          </button>
          <button
            onClick={() => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Como Funciona
          </button>
          <button
            onClick={() => document.getElementById('beneficios')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Benefícios
          </button>
          <button
            onClick={() => document.getElementById('comparativo')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors hidden md:inline"
          >
            Diferenciais
          </button>
          <button
            onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
            className="hover:text-cyan-400 transition-colors"
          >
            Preços
          </button>
          <button
            onClick={onOpenLogin}
            className="px-3.5 py-1.5 hover:bg-zinc-800 border border-zinc-700/80 rounded transition-colors"
          >
            Login
          </button>
          <button
            onClick={onOpenRegister}
            className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded transition-colors shadow-lg shadow-cyan-950"
          >
            Criar Conta
          </button>
        </div>
      </nav>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-4">

        {/* Hero Section */}
        <header className="flex flex-col items-center text-center mt-8 mb-20 max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-tight mb-6">
            Projetos 2D e 3D direto <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400">
              no seu navegador.
            </span>
          </h1>

          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed mb-8 max-w-2xl">
            Esqueça softwares pesados. Crie plantas inteligentes, visualize em 3D e exporte para <span className="text-cyan-400 font-medium">Unity/Unreal (GLB)</span> ou <span className="text-emerald-400 font-medium">AutoCAD (DXF)</span> em segundos — sem instalações.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <button
              onClick={onEnterEditor}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-sm rounded-lg shadow-xl shadow-cyan-950/50 transition-all transform hover:-translate-y-0.5"
            >
              <span>Testar Grátis Agora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('features');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full sm:w-auto px-6 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-sm rounded-lg transition-colors"
            >
              Ver Recursos
            </button>
          </div>
        </header>

        {/* 1. PARA QUEM É SECTION */}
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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

        {/* 2. COMO FUNCIONA / COMO SERVE SECTION */}
        <section id="como-funciona" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">
              <PenTool className="w-4 h-4" /> Fluxo de Trabalho Prático
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Como Funciona na Prática?</h2>
            <p className="text-zinc-400 text-xs sm:text-sm mt-2 max-w-xl mx-auto">
              Simples, direto ao ponto e sem curva de aprendizado travada.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-3 relative">
              <span className="w-8 h-8 rounded-full bg-cyan-950 border border-cyan-800 text-cyan-400 font-bold text-sm flex items-center justify-center font-mono">
                1
              </span>
              <h3 className="font-bold text-white text-base">Desenhe & Modele em 2D</h3>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Desenhe paredes retas ou curvadas suaves, posicione portas, janelas de correr ou duplas e defina cômodos com cálculo de área em m² automático.
              </p>
            </div>

            <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-3 relative">
              <span className="w-8 h-8 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-400 font-bold text-sm flex items-center justify-center font-mono">
                2
              </span>
              <h3 className="font-bold text-white text-base">Enriqueça com BIM & IA</h3>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Atribua custos de materiais, instale fiação e tubulações MEP e use a assistente de IA ou o motor de Zoneamento para organizar o layout.
              </p>
            </div>

            <div className="bg-zinc-900/90 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-3 relative">
              <span className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 font-bold text-sm flex items-center justify-center font-mono">
                3
              </span>
              <h3 className="font-bold text-white text-base">Visualize em 3D & Exporte</h3>
              <p className="text-zinc-400 text-xs leading-relaxed">
                Alterne para a vista 3D instantânea com transparência nos vidros e extrusão contínua, e exporte tudo em arquivos DXF (CAD) ou GLB 3D.
              </p>
            </div>
          </div>
        </section>

        {/* 3. POR QUE USAR / BENEFÍCIOS SECTION */}
        <section id="beneficios" className="mb-24 scroll-mt-24">
          <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-cyan-950/40 border border-zinc-800 rounded-3xl p-8 sm:p-12 shadow-2xl">
            <div className="text-center mb-12">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block mb-2">
                Benefícios Exclusivos
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Por Que Escolher o WebCAD Pro?</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="flex gap-4 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
                <div className="p-2.5 bg-cyan-950 border border-cyan-800 text-cyan-400 rounded-lg h-fit flex-shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm mb-1">Zero Instalação (100% Web)</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Esqueça downloads de 15GB e instalações demoradas. Roda direto no seu navegador com inicialização em menos de 3 segundos.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
                <div className="p-2.5 bg-indigo-950 border border-indigo-800 text-indigo-400 rounded-lg h-fit flex-shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm mb-1">Visualização 2D/3D Integrada</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Alterne instantaneamente entre a planta 2D técnica e a visualização 3D fluida com vidros transparentes, luzes e corte de plano.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
                <div className="p-2.5 bg-emerald-950 border border-emerald-800 text-emerald-400 rounded-lg h-fit flex-shrink-0">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm mb-1">Inteligência BIM & Custos</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Relatórios quantitativos automáticos de materiais, alvenarias, portas e janelas com estimativa orçamentária por m² e unidade.
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-xl">
                <div className="p-2.5 bg-purple-950 border border-purple-800 text-purple-400 rounded-lg h-fit flex-shrink-0">
                  <FolderArchive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm mb-1">Exportação Profissional DXF & GLB</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    Exporte suas plantas 2D para abrir no AutoCAD (.DXF) ou baixe arquivos 3D com metadados (.GLB) para projetos de jogos na Unity/Unreal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. DIFERENCIAIS COMPETITIVOS (VS OUTROS SOFTWARES) */}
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
                  <td className="p-4 text-zinc-400">Instaladores de 15GB+ e PCs potentes</td>
                  <td className="p-4 text-zinc-400">Web básico</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Exportação 3D GLB p/ Game Devs</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Nativa com Metadados BIM
                  </td>
                  <td className="p-4 text-zinc-400">Requer plugins pagos ou complexos</td>
                  <td className="p-4 text-zinc-400">Não disponível</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Exportação DXF (CAD)</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Nativo e 100% Compatível
                  </td>
                  <td className="p-4 text-zinc-400">Nativo</td>
                  <td className="p-4 text-zinc-400">Raramente suportado</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Visualização 3D em Tempo Real</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Vidros Transparentes & Extrusão Bézier
                  </td>
                  <td className="p-4 text-zinc-400">Renderizadores lentos e pesados</td>
                  <td className="p-4 text-zinc-400">3D simplório ou indisponível</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Curva de Aprendizado</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300">
                    🚀 Instantânea (Interface Intuitiva)
                  </td>
                  <td className="p-4 text-zinc-400">Meses de treinamento especializado</td>
                  <td className="p-4 text-zinc-400">Fácil porém limitado</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-zinc-200">Custo & Assinatura</td>
                  <td className="p-4 bg-cyan-950/20 border-x border-cyan-800/40 font-semibold text-cyan-300">
                    💚 Plano Grátis & Pro Acessível
                  </td>
                  <td className="p-4 text-zinc-400">Milhares de R$ por licença anual</td>
                  <td className="p-4 text-zinc-400">Assinaturas engessadas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Features Grid Section */}
        <section id="features" className="mb-24 scroll-mt-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-white mb-2">Recursos Poderosos</h2>
            <p className="text-zinc-400 text-xs">
              Tudo o que você precisa para projetar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  className="bg-zinc-900/80 border border-zinc-800/80 p-5 rounded-xl flex flex-col gap-3 hover:border-cyan-500/40 transition-colors backdrop-blur"
                >
                  <div className="p-2.5 bg-cyan-950/60 border border-cyan-800/60 rounded-lg w-fit text-cyan-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-zinc-100 text-sm">{f.title}</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing Plans Section */}
        <section id="pricing" className="mb-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-white mb-2">Planos Flexíveis</h2>
            <p className="text-zinc-400 text-xs">
              Comece grátis e cresça conosco.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Plan 1 */}
            <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-xl flex flex-col justify-between backdrop-blur">
              <div>
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Iniciante
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 0 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> 1 Projeto Ativo
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Biblioteca Básica
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Exportação PDF
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded transition-colors"
              >
                Criar Conta
              </button>
            </div>

            {/* Plan 2 Featured */}
            <div className="bg-zinc-900/90 border-2 border-cyan-500 p-6 rounded-xl flex flex-col justify-between shadow-xl shadow-cyan-950/40 relative backdrop-blur">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-cyan-500 text-zinc-950 text-[10px] font-bold px-3 py-0.5 rounded-full uppercase">
                Recomendado
              </span>
              <div>
                <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                  Profissional
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 29 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-200">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Projetos Ilimitados
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Exportação DXF (CAD)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Biblioteca Completa
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Modo 2.5D / 3D GLB
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold rounded transition-colors shadow-lg"
              >
                Assinar Pro
              </button>
            </div>

            {/* Plan 3 */}
            <div className="bg-zinc-900/80 border border-zinc-800 p-6 rounded-xl flex flex-col justify-between backdrop-blur">
              <div>
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Empresa
                </span>
                <div className="text-3xl font-bold text-white mt-2 mb-6">
                  R$ 99 <span className="text-xs text-zinc-500 font-normal">/mês</span>
                </div>
                <ul className="flex flex-col gap-2.5 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Tudo do Pro
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Colaboração em Equipe
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" /> Suporte Prioritário
                  </li>
                </ul>
              </div>
              <button
                onClick={onOpenRegister}
                className="w-full mt-8 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded transition-colors"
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
          <a href="#" className="hover:underline">Ajuda</a>
        </div>
        <p>© 2026 WebCAD Inc. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
};
