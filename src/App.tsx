import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Topbar } from './components/Topbar';
import { LibrarySidebar } from './components/LibrarySidebar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Canvas2D } from './components/Canvas2D';
import { ZoningModal } from './components/ZoningModal';
import { ThreeViewerModal } from './components/ThreeViewerModal';
import { ThreeViewport } from './components/ThreeViewport';
import { Columns, Maximize2 } from 'lucide-react';
import { BimReportModal } from './components/BimReportModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { HelpModal } from './components/HelpModal';
import { LayerPanel } from './components/LayerPanel';
import { CustomDialog, DialogOptions } from './components/CustomDialog';
import { SketchVectorizeModal } from './components/SketchVectorizeModal';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { CadCanvasEngine } from './engine/cadCanvasEngine';
import { exportProjectToGLB } from './engine/glbExporter';
import { ToolType, ItemObject, FloorPolygon, BimMetadata, CadProject, ProjectType } from './lib/types';
import { UserProfileData } from './components/ProfileModal';
import { saveUserProjectToStorage, toggleProjectPortfolioStatus, saveUserProfileToDatabase } from './lib/storage';
import { supabase } from './lib/supabase';
import { ShareModal } from './components/ShareModal';
import { PublicViewer } from './components/PublicViewer';
import { NewProjectModal, NewProjectFormData } from './components/NewProjectModal';
import { ClientsPage } from './components/ClientsPage';
import { generateZonedLayout, convertZonedLayoutToCADData } from './engine/zoningEngine';

export const App: React.FC = () => {
  const engineRef = useRef<CadCanvasEngine | null>(null);

  // App View state: 'landing' | 'dashboard' | 'clients' | 'editor' | 'public-viewer'
  const [currentView, setCurrentView] = useState<'landing' | 'dashboard' | 'clients' | 'editor' | 'public-viewer'>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('portfolio') || params.get('share') || params.get('project')) return 'public-viewer';
    return (localStorage.getItem('webcad_current_view') as any) || 'landing';
  });

  const [publicViewerProjectId, setPublicViewerProjectId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('portfolio');
    if (p) return p === 'true' ? 'public' : p;
    return params.get('share') || params.get('project') || null;
  });

  // Auth modal state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [activeProjectName, setActiveProjectName] = useState<string>('Projeto Residencial 01');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeProjectType, setActiveProjectType] = useState<ProjectType>('architecture');
  const [activeProjectDescription, setActiveProjectDescription] = useState<string>('');
  const [activeClientId, setActiveClientId] = useState<string | undefined>(undefined);
  const [activeClientName, setActiveClientName] = useState<string | undefined>(undefined);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState<boolean>(false);
  const [activeProjectInPortfolio, setActiveProjectInPortfolio] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [currentTool, setCurrentTool] = useState<ToolType>('SELECT');

  const [userProfile, setUserProfile] = useState<UserProfileData>({
    fullName: '',
    email: '',
    phone: '',
    profession: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    plan: 'free'
  });

  const handleUpdateUserProfile = async (updated: UserProfileData) => {
    setUserProfile(updated);
    try {
      localStorage.setItem('webcad_user_profile', JSON.stringify(updated));
    } catch (e) {}

    await saveUserProfileToDatabase(updated);

    try {
      const savedStr = localStorage.getItem('webcad_user_profile');
      if (savedStr) {
        setUserProfile(JSON.parse(savedStr));
      }
    } catch (e) {}

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const payloadMeta: any = {
          full_name: updated.fullName,
          phone: updated.phone,
          profession: updated.profession,
          address: updated.address,
          city: updated.city,
          state: updated.state,
          zipCode: updated.zipCode,
          plan: updated.plan
        };
        if (updated.avatarUrl && !updated.avatarUrl.startsWith('data:')) {
          payloadMeta.avatar_url = updated.avatarUrl;
        }

        supabase.auth.updateUser({ data: payloadMeta }).catch(() => {});
      }
    });
  };

  const handleSetView = (view: 'landing' | 'dashboard' | 'clients' | 'editor' | 'public-viewer') => {
    setCurrentView(view);
    localStorage.setItem('webcad_current_view', view);
  };


  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        const meta = u.user_metadata || {};
        // Use a per-user localStorage key so different users never share cached profile data
        const profileKey = `webcad_user_profile_${u.id}`;
        const savedLocalStr = localStorage.getItem(profileKey);
        let savedLocal: Partial<UserProfileData> = {};
        if (savedLocalStr) {
          try {
            savedLocal = JSON.parse(savedLocalStr);
          } catch (e) {}
        }

        const updated: UserProfileData = {
          fullName: meta.full_name || savedLocal.fullName || u.email?.split('@')[0] || '',
          email: u.email || savedLocal.email || '',
          phone: meta.phone || savedLocal.phone || '',
          profession: meta.profession || savedLocal.profession || '',
          address: meta.address || savedLocal.address || '',
          city: meta.city || savedLocal.city || '',
          state: meta.state || savedLocal.state || '',
          zipCode: meta.zipCode || savedLocal.zipCode || '',
          avatarUrl: savedLocal.avatarUrl || meta.avatar_url || '',
          plan: (meta.plan || savedLocal.plan || 'free') as any
        };
        try {
          localStorage.setItem(profileKey, JSON.stringify(updated));
        } catch (e) {}
        setUserProfile(updated);

        const params = new URLSearchParams(window.location.search);
        const isPublicRoute = params.get('portfolio') || params.get('share') || params.get('project');
        if (!isPublicRoute) {
          const savedView = localStorage.getItem('webcad_current_view');
          if (savedView && savedView !== 'landing') {
            setCurrentView(savedView as any);
          } else {
            setCurrentView('dashboard');
            localStorage.setItem('webcad_current_view', 'dashboard');
          }
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) {
        const u = session.user;
        const meta = u.user_metadata || {};
        const profileKey = `webcad_user_profile_${u.id}`;
        const savedLocalStr = localStorage.getItem(profileKey);
        let savedLocal: Partial<UserProfileData> = {};
        if (savedLocalStr) {
          try { savedLocal = JSON.parse(savedLocalStr); } catch (e) {}
        }
        const updated: UserProfileData = {
          fullName: meta.full_name || savedLocal.fullName || u.email?.split('@')[0] || '',
          email: u.email || savedLocal.email || '',
          phone: meta.phone ?? savedLocal.phone ?? '',
          profession: meta.profession ?? savedLocal.profession ?? '',
          address: meta.address ?? savedLocal.address ?? '',
          city: meta.city ?? savedLocal.city ?? '',
          state: meta.state ?? savedLocal.state ?? '',
          zipCode: meta.zipCode ?? savedLocal.zipCode ?? '',
          avatarUrl: meta.avatar_url || savedLocal.avatarUrl || '',
          plan: (meta.plan || savedLocal.plan || 'free') as any
        };
        try {
          localStorage.setItem(profileKey, JSON.stringify(updated));
        } catch (e) {}
        setUserProfile(updated);
      } else if (_evt === 'SIGNED_OUT') {
        // Clear profile state on logout so next user starts fresh
        setUserProfile({ fullName: '', email: '', phone: '', profession: '', address: '', city: '', state: '', zipCode: '', plan: 'free' });
      }
    });

    return () => subscription.unsubscribe();
  }, []);


  useEffect(() => {
    if (currentView !== 'landing' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [currentView]);

  const [splitMode, setSplitMode] = useState<'2d-only' | 'split' | '3d-only'>('split');
  const [splitOrientation, setSplitOrientation] = useState<'horizontal' | 'vertical'>('vertical');
  const [splitRatio, setSplitRatio] = useState<number>(0.5);
  const [isResizingSplit, setIsResizingSplit] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const [isZoningOpen, setIsZoningOpen] = useState(false);
  const [is3DOpen, setIs3DOpen] = useState(false);
  const [isBimReportOpen, setIsBimReportOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isVectorizeSketchOpen, setIsVectorizeSketchOpen] = useState(false);
  const [isLibraryVisible, setIsLibraryVisible] = useState(true);
  const [activeDialog, setActiveDialog] = useState<DialogOptions | null>(null);

  const [tick, setTick] = useState(0);

  const handleSetSplitMode = useCallback((mode: '2d-only' | 'split' | '3d-only') => {
    setSplitMode(mode);
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 100);
  }, []);

  const handleToggleSplitOrientation = useCallback(() => {
    setSplitOrientation((prev) => (prev === 'vertical' ? 'horizontal' : 'vertical'));
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 100);
  }, []);

  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingSplit(true);
  };

  useEffect(() => {
    if (!isResizingSplit) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();

      let newRatio = 0.5;
      if (splitOrientation === 'vertical') {
        const offsetY = e.clientY - rect.top;
        newRatio = offsetY / rect.height;
      } else {
        const offsetX = e.clientX - rect.left;
        newRatio = offsetX / rect.width;
      }

      const clampedRatio = Math.max(0.15, Math.min(0.85, newRatio));
      setSplitRatio(clampedRatio);
      window.dispatchEvent(new Event('resize'));
    };

    const handleMouseUp = () => {
      setIsResizingSplit(false);
      window.dispatchEvent(new Event('resize'));
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSplit, splitOrientation]);

  const handleStateChange = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.onPromptRequest = (title, message, defaultVal, cb) => {
        setActiveDialog({
          type: 'prompt',
          title,
          message,
          defaultValue: defaultVal,
          onConfirm: (val) => cb(val || '')
        });
      };
      engineRef.current.onAlertRequest = (title, message) => {
        setActiveDialog({
          type: 'alert',
          title,
          message,
          onConfirm: () => {}
        });
      };
    }
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.onPromptRequest = (title, message, defaultVal, cb) => {
        setActiveDialog({
          type: 'prompt',
          title,
          message,
          defaultValue: defaultVal,
          onConfirm: (val) => cb(val || '')
        });
      };
      engineRef.current.onAlertRequest = (title, message) => {
        setActiveDialog({
          type: 'alert',
          title,
          message,
          onConfirm: () => {}
        });
      };
    }
  }, [currentView]);

  const handleSelectTool = (tool: ToolType) => {
    setCurrentTool(tool);
    if (engineRef.current) {
      engineRef.current.setTool(tool);
    }
  };

  const handleExportGLB = async () => {
    if (!engineRef.current) return;
    const eng = engineRef.current;
    const cleanName = (activeProjectName || 'novo_projeto')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_\-]/gi, '_');
    await exportProjectToGLB(
      eng.chains,
      eng.chainProperties,
      eng.hostedObjs,
      eng.floors,
      eng.items,
      eng.wiresPipes,
      { filename: `${cleanName}.glb` }
    );
  };

  const handleClear = () => {
    if (!engineRef.current) return;
    setActiveDialog({
      type: 'confirm',
      title: 'Limpar Projeto',
      message: 'Tem certeza que deseja limpar todo o desenho atual? Esta ação não pode ser desfeita.',
      onConfirm: () => {
        if (!engineRef.current) return;
        engineRef.current.chains = [];
        engineRef.current.floors = [];
        engineRef.current.items = [];
        engineRef.current.wiresPipes = [];
        engineRef.current.texts = [];
        engineRef.current.roofs = [];
        engineRef.current.saveStateToHistory();
        engineRef.current.render();
      }
    });
  };



  const handleOpenProjectFromDashboard = (projectData?: Partial<CadProject>) => {
    setCurrentView('editor');
    if (projectData?.name) {
      setActiveProjectName(projectData.name);
    }
    setTimeout(() => {
      if (engineRef.current && projectData) {
        engineRef.current.loadProjectData(projectData);
      }
    }, 100);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('webcad_current_view');
    setCurrentView('landing');
  };

  const selectedItem: ItemObject | undefined =
    engineRef.current && engineRef.current.state.selectedItemIndex !== -1
      ? engineRef.current.items[engineRef.current.state.selectedItemIndex]
      : undefined;

  const selectedFloor: FloorPolygon | undefined =
    engineRef.current && engineRef.current.state.selectedFloorIndex !== -1
      ? engineRef.current.floors[engineRef.current.state.selectedFloorIndex]
      : undefined;

  const selectedWall =
    engineRef.current && engineRef.current.state.selectedChainIndex !== -1
      ? {
          index: engineRef.current.state.selectedChainIndex,
          length:
            engineRef.current.chains[engineRef.current.state.selectedChainIndex]?.reduce(
              (acc, p, i, arr) =>
                i > 0 ? acc + Math.hypot(p.x - arr[i - 1].x, p.y - arr[i - 1].y) : 0,
              0
            ) || 0,
          height: engineRef.current.chainProperties[engineRef.current.state.selectedChainIndex]?.height || 2.8,
          thickness: engineRef.current.chainProperties[engineRef.current.state.selectedChainIndex]?.thickness || 0.2,
          texture: engineRef.current.chainProperties[engineRef.current.state.selectedChainIndex]?.texture || 'default',
          layerId: 'layer-alvenaria'
        }
      : undefined;

  const selectedText =
    engineRef.current && engineRef.current.state.selectedTextIndex !== -1
      ? engineRef.current.texts[engineRef.current.state.selectedTextIndex]
      : undefined;

  const handleUpdateLayer = (layerId: string) => {
    if (!engineRef.current) return;
    const eng = engineRef.current;
    if (eng.state.selectedItemIndex !== -1 && eng.items[eng.state.selectedItemIndex]) {
      eng.items[eng.state.selectedItemIndex].layerId = layerId;
      eng.saveStateToHistory();
      eng.render();
    } else if (eng.state.selectedFloorIndex !== -1 && eng.floors[eng.state.selectedFloorIndex]) {
      eng.floors[eng.state.selectedFloorIndex].layerId = layerId;
      eng.saveStateToHistory();
      eng.render();
    } else if (eng.state.selectedTextIndex !== -1 && eng.texts[eng.state.selectedTextIndex]) {
      eng.texts[eng.state.selectedTextIndex].layerId = layerId;
      eng.saveStateToHistory();
      eng.render();
    }
  };

  const handleUpdateBim = (metadata: BimMetadata) => {
    if (!engineRef.current) return;
    const eng = engineRef.current;
    if (eng.state.selectedItemIndex !== -1 && eng.items[eng.state.selectedItemIndex]) {
      eng.items[eng.state.selectedItemIndex].bimData = {
        ...eng.items[eng.state.selectedItemIndex].bimData,
        ...metadata
      };
      eng.saveStateToHistory();
      eng.render();
      handleStateChange();
    } else if (eng.state.selectedHostedIndex !== -1 && eng.hostedObjs[eng.state.selectedHostedIndex]) {
      eng.hostedObjs[eng.state.selectedHostedIndex].bimData = {
        ...eng.hostedObjs[eng.state.selectedHostedIndex].bimData,
        ...metadata
      };
      eng.saveStateToHistory();
      eng.render();
      handleStateChange();
    } else if (eng.state.selectedFloorIndex !== -1 && eng.floors[eng.state.selectedFloorIndex]) {
      eng.floors[eng.state.selectedFloorIndex].bimData = {
        ...eng.floors[eng.state.selectedFloorIndex].bimData,
        ...metadata
      };
      eng.saveStateToHistory();
      eng.render();
      handleStateChange();
    } else if (eng.state.selectedChainIndex !== -1) {
      const cIdx = eng.state.selectedChainIndex;
      if (!eng.chainProperties[cIdx]) {
        eng.chainProperties[cIdx] = { height: 2.8, thickness: 0.2, texture: metadata.texture };
      } else {
        eng.chainProperties[cIdx].texture = metadata.texture;
      }
      eng.saveStateToHistory();
      eng.render();
      handleStateChange();
    }
  };

  const handleUpdateText = (newLabel: string) => {
    if (!engineRef.current) return;
    const eng = engineRef.current;
    if (eng.state.selectedTextIndex !== -1 && eng.texts[eng.state.selectedTextIndex]) {
      eng.texts[eng.state.selectedTextIndex].label = newLabel;
      eng.saveStateToHistory();
      eng.render();
    }
  };

  if (currentView === 'landing') {
    return (
      <>
        <LandingPage
          onOpenLogin={() => {
            setAuthMode('login');
            setIsAuthOpen(true);
          }}
          onOpenRegister={() => {
            setAuthMode('register');
            setIsAuthOpen(true);
          }}
          onEnterEditor={() => handleSetView('dashboard')}
        />
        <AuthModal
          isOpen={isAuthOpen}
          mode={authMode}
          onClose={() => setIsAuthOpen(false)}
          onSuccess={(userData) => {
            setIsAuthOpen(false);
            if (userData) {
              setUserProfile((prev) => ({
                ...prev,
                email: userData.email,
                fullName: userData.name || userData.email.split('@')[0],
                plan: 'enterprise'
              }));
            }
            handleSetView('dashboard');
          }}
          onSwitchMode={(mode) => setAuthMode(mode)}
        />
      </>
    );
  }

  const handleCreateProjectFromModal = (formData: NewProjectFormData) => {
    setIsNewProjectModalOpen(false);
    setActiveClientId(formData.clientId);
    setActiveClientName(formData.clientName);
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
    setActiveProjectName(formData.name);
    setActiveProjectId(null);
    setActiveProjectType(formData.projectType);
    setActiveProjectDescription(formData.description);
    handleSetView('editor');

    setTimeout(() => {
      if (engineRef.current) {
        if (formData.startTemplate === 'zoned') {
          engineRef.current.loadProjectData(initialData);
        } else {
          engineRef.current.chains = [];
          engineRef.current.chainProperties = {};
          engineRef.current.hostedObjs = [];
          engineRef.current.floors = [];
          engineRef.current.items = [];
          engineRef.current.wiresPipes = [];
          engineRef.current.roofs = [];
          engineRef.current.loadProjectData({
            projectType: formData.projectType
          });
          engineRef.current.render();
        }
      }
    }, 150);
  };

  const handleSave = async () => {
    if (!engineRef.current) return;
    const projectData = {
      name: activeProjectName,
      description: activeProjectDescription,
      projectType: activeProjectType,
      clientId: activeClientId,
      clientName: activeClientName,
      chains: engineRef.current.chains,
      chainProperties: engineRef.current.chainProperties,
      hostedObjs: engineRef.current.hostedObjs,
      floors: engineRef.current.floors,
      items: engineRef.current.items,
      wiresPipes: engineRef.current.wiresPipes,
      roofs: engineRef.current.roofs,
      texts: engineRef.current.texts,
      inPortfolio: activeProjectInPortfolio
    };
    const saved = await saveUserProjectToStorage(
      activeProjectName,
      projectData,
      activeProjectId || undefined,
      activeProjectInPortfolio
    );
    if (saved?.id) {
      setActiveProjectId(saved.id);
    }
    if (engineRef.current?.onAlertRequest) {
      engineRef.current.onAlertRequest(
        'Projeto Salvo',
        `O projeto "${activeProjectName}" foi salvo com sucesso!`
      );
    }
  };

  if (currentView === 'public-viewer') {
    return (
      <PublicViewer
        projectId={publicViewerProjectId || 'public'}
        userProfile={userProfile}
        onReturnHome={() => {
          window.history.replaceState(null, '', window.location.pathname);
          setPublicViewerProjectId(null);
          handleSetView('dashboard');
        }}
      />
    );
  }

  if (currentView === 'dashboard') {
    return (
      <Dashboard
        userProfile={userProfile}
        onUpdateUserProfile={handleUpdateUserProfile}
        onNavigateToClients={() => handleSetView('clients')}
        onOpenProject={(projData, name, id, projectType, description) => {
          if (name) setActiveProjectName(name);
          setActiveProjectId(id || null);
          const finalType = projectType || (projData as any)?.projectType || 'architecture';
          setActiveProjectType(finalType);
          setActiveClientId((projData as any)?.clientId);
          setActiveClientName((projData as any)?.clientName);
          setActiveProjectInPortfolio((projData as any)?.inPortfolio ?? (projData as any)?.data?.inPortfolio ?? false);
          if (description !== undefined) setActiveProjectDescription(description);
          else if ((projData as any)?.description) setActiveProjectDescription((projData as any).description);
          handleSetView('editor');

          if (projData && Object.keys(projData).length > 0) {
            setTimeout(() => {
              if (engineRef.current) {
                engineRef.current.loadProjectData({
                  ...projData,
                  projectType: finalType
                });
              }
            }, 150);
          } else {
            if (engineRef.current) {
              engineRef.current.chains = [];
              engineRef.current.chainProperties = {};
              engineRef.current.hostedObjs = [];
              engineRef.current.floors = [];
              engineRef.current.items = [];
              engineRef.current.wiresPipes = [];
              engineRef.current.roofs = [];
              engineRef.current.loadProjectData({
                projectType: finalType
              });
              engineRef.current.render();
            }
          }
        }}
        onOpenPublicViewer={(id) => {
          setPublicViewerProjectId(id);
          setCurrentView('public-viewer');
        }}
        onLogout={handleLogout}
      />
    );
  }

  if (currentView === 'clients') {
    return (
      <ClientsPage
        userProfile={userProfile}
        onUpdateUserProfile={handleUpdateUserProfile}
        onNavigateToProjects={() => handleSetView('dashboard')}
        onOpenProject={(projData, name, id, projectType, description) => {
          if (name) setActiveProjectName(name);
          setActiveProjectId(id || null);
          const finalType = projectType || (projData as any)?.projectType || 'architecture';
          setActiveProjectType(finalType);
          setActiveClientId((projData as any)?.clientId);
          setActiveClientName((projData as any)?.clientName);
          if (description !== undefined) setActiveProjectDescription(description);
          else if ((projData as any)?.description) setActiveProjectDescription((projData as any).description);
          handleSetView('editor');

          if (projData && Object.keys(projData).length > 0) {
            setTimeout(() => {
              if (engineRef.current) {
                engineRef.current.loadProjectData({
                  ...projData,
                  projectType: finalType
                });
              }
            }, 150);
          } else {
            if (engineRef.current) {
              engineRef.current.chains = [];
              engineRef.current.chainProperties = {};
              engineRef.current.hostedObjs = [];
              engineRef.current.floors = [];
              engineRef.current.items = [];
              engineRef.current.wiresPipes = [];
              engineRef.current.roofs = [];
              engineRef.current.loadProjectData({
                projectType: finalType
              });
              engineRef.current.render();
            }
          }
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans select-none">
      {/* Unified Top Header Navigation */}
      <Topbar
        projectName={activeProjectName}
        onRenameProject={(newName) => setActiveProjectName(newName)}
        currentTool={currentTool}
        onSelectTool={handleSelectTool}
        onUndo={() => engineRef.current?.undo()}
        onRedo={() => engineRef.current?.redo()}
        onOpen3D={() => setIs3DOpen(true)}
        onExportGLB={handleExportGLB}
        onExportDXF={() => {
          if (engineRef.current) {
            const dxf = engineRef.current.exportDXF();
            const blob = new Blob([dxf], { type: 'application/dxf' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${activeProjectName.toLowerCase().replace(/\s+/g, '_')}.dxf`;
            a.click();
          }
        }}
        onOpenBimReport={() => setIsBimReportOpen(true)}
        onOpenZoning={() => setIsZoningOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        onOpenVectorizeSketch={() => setIsVectorizeSketchOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        onNewProject={() => setIsNewProjectModalOpen(true)}
        projectType={activeProjectType}
        clientName={activeClientName}
        inPortfolio={activeProjectInPortfolio}
        onClear={handleClear}
        onToggleLibrary={() => setIsLibraryVisible((prev) => !prev)}
        onSave={handleSave}
        onBackToDashboard={() => handleSetView('dashboard')}
        onLogout={handleLogout}
        splitMode={splitMode}
        onSetSplitMode={handleSetSplitMode}
        splitOrientation={splitOrientation}
        onToggleSplitOrientation={handleToggleSplitOrientation}
        engine={engineRef.current}
      />

      {/* Main Workspace Body: Split-Screen or Single Panel Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Properties Panel (Left Sidebar) */}
        <PropertiesPanel
          selectedItem={selectedItem}
          selectedFloor={selectedFloor}
          selectedWall={selectedWall}
          selectedText={selectedText}
          layers={engineRef.current?.layers || []}
          onUpdateBim={handleUpdateBim}
          onUpdateLayer={handleUpdateLayer}
          onUpdateText={handleUpdateText}
        />

        {/* Central Split-Screen Workspace (3D Viewport Top & 2D Canvas Bottom with Dynamic Drag Splitter) */}
        <div
          ref={splitContainerRef}
          className={`flex-1 relative flex overflow-hidden ${
            isResizingSplit ? 'select-none' : ''
          } ${splitOrientation === 'vertical' ? 'flex-col' : 'flex-row'}`}
        >
          {/* 3D Panel */}
          <div
            style={{
              flex: splitMode === 'split' ? `0 0 ${splitRatio * 100}%` : undefined
            }}
            className={`transition-all ${isResizingSplit ? 'duration-0' : 'duration-300'} relative ${
              splitMode === '3d-only'
                ? 'w-full h-full'
                : splitMode === 'split'
                ? 'overflow-hidden'
                : 'hidden'
            }`}
          >
            <ThreeViewport
              engine={engineRef.current}
              projectName={activeProjectName}
              tick={tick}
              splitMode={splitMode}
              onSetSplitMode={handleSetSplitMode}
              projectType={activeProjectType}
            />
          </div>

          {/* Interactive Draggable Splitter Handle Bar */}
          {splitMode === 'split' && (
            <div
              onMouseDown={handleSplitterMouseDown}
              className={`group flex items-center justify-center bg-zinc-800 hover:bg-cyan-600 active:bg-cyan-500 transition-colors z-20 shadow-md ${
                splitOrientation === 'vertical'
                  ? 'h-2 w-full cursor-row-resize border-y border-zinc-700/60'
                  : 'w-2 h-full cursor-col-resize border-x border-zinc-700/60'
              }`}
              title="Clique e arraste para redimensionar o tamanho dos painéis 2D e 3D"
            >
              <div
                className={`bg-zinc-400 group-hover:bg-white rounded-full transition-colors ${
                  splitOrientation === 'vertical' ? 'w-10 h-1' : 'w-1 h-10'
                }`}
              />
            </div>
          )}

          {/* 2D Panel */}
          <div
            style={{
              flex: splitMode === 'split' ? `0 0 ${(1 - splitRatio) * 100}%` : undefined
            }}
            className={`transition-all ${isResizingSplit ? 'duration-0' : 'duration-300'} relative ${
              splitMode === '2d-only'
                ? 'w-full h-full'
                : splitMode === 'split'
                ? 'overflow-hidden'
                : 'hidden'
            }`}
          >
            {splitMode === 'split' && (
              <div className="absolute top-2 right-4 z-20 flex items-center gap-1 bg-zinc-950/90 border border-zinc-800 px-2 py-1 rounded shadow-lg">
                <button
                  onClick={() => handleSetSplitMode('2d-only')}
                  className="flex items-center gap-1 text-[10px] font-bold text-zinc-300 hover:text-cyan-400 cursor-pointer"
                  title="Expandir 2D para Tela Cheia"
                >
                  <Maximize2 className="w-3 h-3 text-cyan-400" />
                  <span>2D Tela Cheia</span>
                </button>
              </div>
            )}

            <Canvas2D engineRef={engineRef} onStateChange={handleStateChange} />
          </div>
        </div>

        {/* Library Sidebar (Right Toolbar) */}
        {isLibraryVisible && (
          <LibrarySidebar
            currentTool={currentTool}
            onSelectTool={handleSelectTool}
            projectType={activeProjectType}
          />
        )}
      </div>

      {/* Modals & Overlays */}
      <ZoningModal
        isOpen={isZoningOpen}
        onClose={() => setIsZoningOpen(false)}
        engine={engineRef.current}
      />

      <ThreeViewerModal
        isOpen={is3DOpen}
        onClose={() => setIs3DOpen(false)}
        engine={engineRef.current}
        projectName={activeProjectName}
      />

      <BimReportModal
        isOpen={isBimReportOpen}
        onClose={() => setIsBimReportOpen(false)}
        engine={engineRef.current}
      />

      <AiAssistantModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        engine={engineRef.current}
      />

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

      <SketchVectorizeModal
        isOpen={isVectorizeSketchOpen}
        onClose={() => setIsVectorizeSketchOpen(false)}
        engine={engineRef.current}
      />

      {/* Custom WebCAD Platform Dialog Modal (Replacing browser alert/prompt) */}
      <CustomDialog
        dialog={activeDialog}
        onClose={() => setActiveDialog(null)}
      />

      {/* Layer Panel */}
      <LayerPanel
        isOpen={!!engineRef.current?.state.isLayerPanelVisible}
        onClose={() => engineRef.current?.toggleLayerPanelVisibility()}
        layers={engineRef.current?.layers || []}
        activeLayerId={engineRef.current?.state.activeLayerId || ''}
        onSelectLayer={(id) => {
          if (engineRef.current) engineRef.current.state.activeLayerId = id;
          handleStateChange();
        }}
        onToggleVisibility={(id) => engineRef.current?.toggleLayerVisibility(id)}
        onToggleLock={(id) => engineRef.current?.toggleLayerLock(id)}
        onChangeColor={(id, col) => engineRef.current?.setLayerColor(id, col)}
        onAddLayer={() => engineRef.current?.addLayer()}
        onResetView={() => {
          if (engineRef.current) {
            engineRef.current.state.pan = { x: 400, y: 300 };
            engineRef.current.state.zoom = 40;
            engineRef.current.render();
          }
        }}
      />

      {/* Share / Portfolio Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        projectId={activeProjectId}
        projectName={activeProjectName}
        inPortfolio={activeProjectInPortfolio}
        onTogglePortfolio={async (newStatus) => {
          setActiveProjectInPortfolio(newStatus);
          if (activeProjectId) {
            await toggleProjectPortfolioStatus(activeProjectId, newStatus);
          }
          await handleSave();
        }}
        onOpenPublicViewer={(id) => {
          setIsShareOpen(false);
          setPublicViewerProjectId(id);
          setCurrentView('public-viewer');
        }}
      />

      {/* Modal de Criação de Novo Projeto com 4 Categorias */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onCreateProject={handleCreateProjectFromModal}
      />
    </div>
  );
};
