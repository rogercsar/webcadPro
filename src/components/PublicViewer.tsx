import React, { useEffect, useState, useRef } from 'react';
import {
  Box,
  Download,
  FileCode,
  FileText,
  Globe,
  Grid,
  Lock,
  ArrowLeft,
  Share2,
  Sparkles,
  Check,
  User,
  ArrowRight,
  Eye,
  Building,
  Briefcase,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';
import { SavedUserProject, getUserProjectsFromStorage, getPublicProjectById, getPublicProfileAndProjectsBySlug } from '../lib/storage';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { ThreeViewport } from './ThreeViewport';
import { Canvas2D } from './Canvas2D';
import { exportProjectToGLB } from '../engine/glbExporter';
import { exportProjectToOBJ } from '../engine/objExporter';
import { exportProjectToPDF } from '../engine/pdfExporter';
import { generateBimReportData, exportBimReportToCSV } from '../engine/bimEngine';
import { UserProfileData } from './ProfileModal';

interface PublicViewerProps {
  projectId?: string;
  userProfile?: UserProfileData | null;
  onReturnHome?: () => void;
}

export const PublicViewer: React.FC<PublicViewerProps> = ({
  projectId,
  userProfile: propUserProfile,
  onReturnHome
}) => {
  const [publicProjects, setPublicProjects] = useState<SavedUserProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<SavedUserProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'3d' | '2d'>('3d');
  const [copied, setCopied] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [engineTick, setEngineTick] = useState(0);
  const engineRef = useRef<CadCanvasEngine | null>(null);

  let localSaved: Partial<UserProfileData> = {};
  try {
    const savedStr = localStorage.getItem('webcad_user_profile');
    if (savedStr) localSaved = JSON.parse(savedStr);
  } catch (e) {}

  const activeProfile: UserProfileData = {
    fullName: userProfile?.fullName || propUserProfile?.fullName || localSaved.fullName || '',
    email: userProfile?.email || propUserProfile?.email || localSaved.email || '',
    phone: userProfile?.phone || propUserProfile?.phone || localSaved.phone || '',
    profession: userProfile?.profession || propUserProfile?.profession || localSaved.profession || '',
    address: userProfile?.address || propUserProfile?.address || localSaved.address || '',
    city: userProfile?.city || propUserProfile?.city || localSaved.city || '',
    state: userProfile?.state || propUserProfile?.state || localSaved.state || '',
    zipCode: userProfile?.zipCode || propUserProfile?.zipCode || localSaved.zipCode || '',
    avatarUrl: userProfile?.avatarUrl || propUserProfile?.avatarUrl || localSaved.avatarUrl || '',
    plan: userProfile?.plan || propUserProfile?.plan || localSaved.plan || 'enterprise'
  };

  // Reset image error state whenever avatar URL changes
  useEffect(() => {
    setAvatarImgError(false);
  }, [activeProfile.avatarUrl]);

  // Load User Profile details
  // Fetch Public Profile and Projects from Database by slug
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const slug = projectId || 'public';
    getPublicProfileAndProjectsBySlug(slug).then(({ profile: fetchedProf, projects: fetchedProjects }) => {
      if (!isMounted) return;
      if (fetchedProf) {
        setUserProfile(fetchedProf);
      }
      setPublicProjects(fetchedProjects);

      const foundProject = fetchedProjects.find((p) => p.id === projectId);
      if (foundProject) {
        handleSelectProject(foundProject);
      } else if (projectId && (projectId.startsWith('proj_') || projectId.length > 20)) {
        getPublicProjectById(projectId).then((cloudProj) => {
          if (isMounted) {
            if (cloudProj) {
              handleSelectProject(cloudProj);
            } else {
              setIsLoading(false);
            }
          }
        });
        return;
      } else {
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  const handleSelectProject = (proj: SavedUserProject) => {
    setSelectedProject(proj);
    setIsLoading(false);
    if (!engineRef.current) {
      const dummyCanvas = document.createElement('canvas');
      engineRef.current = new CadCanvasEngine(dummyCanvas);
    }
    if (proj?.data) {
      engineRef.current.loadProjectData(proj.data);
      setEngineTick((t) => t + 1);
      setTimeout(() => {
        if (engineRef.current && proj?.data) {
          engineRef.current.loadProjectData(proj.data);
          setEngineTick((t) => t + 1);
        }
      }, 100);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportGLB = () => {
    if (!selectedProject?.data) return;
    const d = selectedProject.data;
    exportProjectToGLB(
      d.chains || [],
      d.chainProperties || {},
      d.hostedObjs || [],
      d.floors || [],
      d.items || [],
      d.wiresPipes || [],
      { filename: `${selectedProject.name || 'modelo_3d'}.glb` }
    );
  };

  const handleExportOBJ = async () => {
    if (!selectedProject?.data) return;
    const d = selectedProject.data;
    await exportProjectToOBJ(
      d.chains || [],
      d.chainProperties || {},
      d.hostedObjs || [],
      d.floors || [],
      d.items || [],
      d.wiresPipes || [],
      { filename: `${selectedProject.name || 'modelo_3d'}.obj` }
    );
  };

  const handleDownloadPDF = () => {
    if (!selectedProject?.data) return;
    exportProjectToPDF(selectedProject.data, selectedProject.name || 'Projeto WebCAD');
  };

  const handleDownloadBIM = () => {
    if (!selectedProject?.data) return;
    const d = selectedProject.data;
    const report = generateBimReportData(
      d.chains || [],
      d.chainProperties || {},
      d.hostedObjs || [],
      d.floors || [],
      d.items || []
    );
    exportBimReportToCSV(report);
  };

  if (isLoading) {
    return (
      <div className="w-full h-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-300 gap-3 font-sans">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-zinc-400 font-mono">Carregando Portfólio Público...</span>
      </div>
    );
  }

  const displayName = activeProfile?.fullName || (
    projectId && projectId !== 'public'
      ? decodeURIComponent(projectId).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Projetista WebCAD'
  );

  const emailToDisplay = activeProfile?.email || '';
  const professionToDisplay = activeProfile?.profession || 'Projetista CAD';
  const phoneToDisplay = activeProfile?.phone || '';
  const locationToDisplay = activeProfile?.city
    ? `${activeProfile.city}${activeProfile.state ? `, ${activeProfile.state}` : ''}`
    : '';

  // 1. Portfolio Showcase Gallery View with LEFT SIDEBAR BIO MENU
  if (!selectedProject) {
    return (
      <div className="w-full h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col md:flex-row select-none overflow-hidden">
        {/* LEFT SIDEBAR: Architect Profile Bio Menu */}
        <aside className="w-full md:w-80 bg-zinc-900/95 border-r border-zinc-800 p-6 flex flex-col justify-between overflow-y-auto z-20 flex-shrink-0 shadow-2xl">
          <div className="flex flex-col gap-6">
            {/* Branding Header */}
            <div className="flex items-center gap-2 font-bold text-cyan-400 text-lg tracking-wide border-b border-zinc-800/80 pb-4">
              <Box className="w-6 h-6 text-cyan-400" />
              <span>WebCAD<span className="text-white">Pro</span></span>
            </div>

            {/* Avatar & Personal Bio */}
            <div className="flex flex-col items-center text-center gap-3.5 bg-zinc-950/80 p-5 rounded-2xl border border-zinc-800 shadow-lg">
              {activeProfile?.avatarUrl && !avatarImgError ? (
                <img
                  src={activeProfile.avatarUrl}
                  alt="Avatar"
                  onError={() => setAvatarImgError(true)}
                  className="w-20 h-20 rounded-full object-cover border-2 border-cyan-400 shadow-xl"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-950 to-zinc-900 border-2 border-cyan-400 flex items-center justify-center text-cyan-300 shadow-xl font-bold text-2xl tracking-wider font-mono">
                  {displayName ? displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'CAD'}
                </div>
              )}
              
              <div className="flex flex-col gap-1 items-center">
                <h1 className="text-lg font-bold text-white tracking-tight">
                  {displayName}
                </h1>
                <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2.5 py-0.5 rounded-full font-mono uppercase flex items-center gap-1 mt-0.5">
                  <Globe className="w-3 h-3" /> Portfólio Verificado
                </span>
              </div>

              <div className="w-full border-t border-zinc-800/80 my-1" />

              {/* Bio Details: Profession, Location, Contact */}
              <div className="flex flex-col gap-2.5 text-xs w-full text-left font-sans">
                {professionToDisplay && (
                  <div className="flex items-center gap-2 text-zinc-200">
                    <Briefcase className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span className="font-semibold">{professionToDisplay}</span>
                  </div>
                )}

                {locationToDisplay && (
                  <div className="flex items-center gap-2 text-zinc-400">
                    <MapPin className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span>{locationToDisplay}</span>
                  </div>
                )}

                {emailToDisplay && (
                  <div className="flex items-center gap-2 text-zinc-400 truncate">
                    <Mail className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span className="truncate">{emailToDisplay}</span>
                  </div>
                )}

                {phoneToDisplay && (
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Phone className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span>{phoneToDisplay}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Stats Badge */}
            <div className="bg-zinc-950/90 border border-zinc-800/90 p-3.5 rounded-xl flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">Projetos Exibidos</span>
              <span className="font-bold text-cyan-400 font-mono bg-cyan-950 px-2.5 py-0.5 rounded border border-cyan-800">
                {publicProjects.length}
              </span>
            </div>
          </div>

          {/* Sidebar Footer */}
          <div className="pt-6 border-t border-zinc-800 flex flex-col gap-2.5">
            <span className="text-[10px] text-zinc-600 text-center font-mono">
              WebCAD Pro Portfolio Engine
            </span>
          </div>
        </aside>

        {/* RIGHT MAIN PAGE CONTENT: Portfolio Projects Grid */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 flex flex-col gap-8 bg-zinc-950">
          <header className="flex items-center justify-between border-b border-zinc-800/80 pb-5">
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                <span>Galeria de Desenhos 3D & Plantas</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Selecione qualquer projeto abaixo para navegar no modelo 3D interativo e realizar o download dos arquivos.
              </p>
            </div>
          </header>

          {publicProjects.length === 0 ? (
            <div className="bg-zinc-900/40 border border-dashed border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center gap-3 my-auto shadow-inner">
              <Lock className="w-12 h-12 text-zinc-600 mb-1" />
              <h3 className="text-base font-semibold text-zinc-200">Nenhum projeto exibido no portfólio público</h3>
              <p className="text-xs text-zinc-400 max-w-md leading-relaxed">
                No editor ou no menu dos cards do seu painel, ative o botão <b>"Exibir no Portfólio"</b> nos projetos que deseja publicar na sua galeria.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {publicProjects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => handleSelectProject(proj)}
                  className="bg-zinc-900/90 border border-zinc-800 hover:border-cyan-500/60 p-5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-1.5 hover:shadow-2xl group select-none relative overflow-hidden"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-zinc-800 rounded-xl text-cyan-400 group-hover:bg-cyan-500 group-hover:text-zinc-950 transition-colors shadow-inner">
                        <Box className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2.5 py-1 rounded-full font-mono uppercase font-semibold">
                        Abrir 3D
                      </span>
                    </div>

                    <h3 className="font-bold text-zinc-100 text-base mb-1 group-hover:text-cyan-300 transition-colors">
                      {proj.name}
                    </h3>

                    <div className="flex items-center gap-3 text-zinc-400 text-xs my-2 font-mono">
                      <span>{proj.roomsCount} cômodos</span>
                      <span>•</span>
                      <span>{proj.area} m²</span>
                    </div>
                  </div>

                  <div className="border-t border-zinc-800/80 pt-3.5 mt-5 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Atualizado {proj.updatedAt}</span>
                    <div className="flex items-center gap-1 text-cyan-400 font-bold group-hover:translate-x-1 transition-transform">
                      <span>Visualizar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  // 2. Interactive Single Project Viewer Mode (3D/2D with public download bar)
  return (
    <div className="w-full h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col select-none overflow-hidden">
      {/* Top Header */}
      <header className="h-14 bg-zinc-900/90 border-b border-zinc-800/80 px-4 md:px-6 flex items-center justify-between z-30 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedProject(null)}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-zinc-700"
            title="Voltar para a Galeria do Portfólio"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Galeria do Portfólio</span>
          </button>

          <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

          {/* Project Title Badge */}
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-white truncate max-w-[180px] sm:max-w-xs">
              {selectedProject.name}
            </h1>
            <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full font-mono uppercase flex items-center gap-1">
              <Globe className="w-3 h-3" /> Público
            </span>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2 text-xs">
          {/* View Tab Switcher */}
          <div className="bg-zinc-950 border border-zinc-800 p-1 rounded-xl flex items-center gap-1">
            <button
              onClick={() => setActiveTab('3d')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === '3d' ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Vista 3D</span>
            </button>
            <button
              onClick={() => setActiveTab('2d')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === '2d' ? 'bg-cyan-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Planta 2D</span>
            </button>
          </div>

          <button
            onClick={handleCopyLink}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
            }`}
            title="Copiar Link Compartilhável"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5 text-cyan-400" />}
            <span className="hidden md:inline">{copied ? 'Copiado!' : 'Compartilhar'}</span>
          </button>
        </div>
      </header>

      {/* Main Public Viewer Canvas */}
      <div className="flex-1 relative bg-zinc-950 overflow-hidden flex">
        {activeTab === '3d' ? (
          <ThreeViewport
            engine={engineRef.current}
            projectName={selectedProject.name}
            splitMode="3d-only"
            tick={engineTick}
          />
        ) : (
          <div className="w-full h-full relative">
            <Canvas2D
              engineRef={engineRef}
              onStateChange={() => {}}
            />
          </div>
        )}

        {/* Floating Public Actions Bar */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-zinc-900/90 border border-zinc-800 backdrop-blur-md rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3 z-30 select-none max-w-full overflow-x-auto">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium pr-2 border-r border-zinc-800">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Downloads do Modelo:</span>
          </div>

          <button
            onClick={handleExportGLB}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
            title="Download do Modelo 3D GLB"
          >
            <Box className="w-3.5 h-3.5 text-emerald-400" />
            <span>Baixar GLB</span>
          </button>

          <button
            onClick={handleExportOBJ}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/80 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
            title="Download da Malha 3D OBJ"
          >
            <FileCode className="w-3.5 h-3.5 text-indigo-400" />
            <span>Baixar OBJ</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800/80 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
            title="Download da Documentação em PDF"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Baixar PDF</span>
          </button>

          <button
            onClick={handleDownloadBIM}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/80 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
            title="Download do Relatório BIM CSV"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>BIM CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
