import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Topbar } from './components/Topbar';
import { Toolbar } from './components/Toolbar';
import { LibrarySidebar } from './components/LibrarySidebar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Canvas2D } from './components/Canvas2D';
import { ZoningModal } from './components/ZoningModal';
import { ThreeViewerModal } from './components/ThreeViewerModal';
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
import { ToolType, ItemObject, FloorPolygon, BimMetadata, CadProject } from './lib/types';
import { UserProfileData } from './components/ProfileModal';
import { supabase } from './lib/supabase';

export const App: React.FC = () => {
  const engineRef = useRef<CadCanvasEngine | null>(null);

  // App View state: 'landing' | 'dashboard' | 'editor'
  const [currentView, setCurrentView] = useState<'landing' | 'dashboard' | 'editor'>(() => {
    return (localStorage.getItem('webcad_current_view') as any) || 'landing';
  });

  // Auth modal state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [activeProjectName, setActiveProjectName] = useState('Novo Projeto');

  const [userProfile, setUserProfile] = useState<UserProfileData>({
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

  const handleSetView = (view: 'landing' | 'dashboard' | 'editor') => {
    setCurrentView(view);
    localStorage.setItem('webcad_current_view', view);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        setUserProfile((prev) => ({
          ...prev,
          email: u.email || prev.email,
          fullName: u.user_metadata?.full_name || u.email?.split('@')[0] || prev.fullName,
          avatarUrl: u.user_metadata?.avatar_url || prev.avatarUrl,
          plan: 'enterprise'
        }));
        const savedView = localStorage.getItem('webcad_current_view');
        if (savedView && savedView !== 'landing') {
          setCurrentView(savedView as any);
        } else {
          setCurrentView('dashboard');
          localStorage.setItem('webcad_current_view', 'dashboard');
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) {
        const u = session.user;
        setUserProfile((prev) => ({
          ...prev,
          email: u.email || prev.email,
          fullName: u.user_metadata?.full_name || u.email?.split('@')[0] || prev.fullName,
          avatarUrl: u.user_metadata?.avatar_url || prev.avatarUrl,
          plan: 'enterprise'
        }));
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (currentView !== 'landing' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [currentView]);

  const [currentTool, setCurrentTool] = useState<ToolType>('SELECT');
  const [isZoningOpen, setIsZoningOpen] = useState(false);
  const [is3DOpen, setIs3DOpen] = useState(false);
  const [isBimReportOpen, setIsBimReportOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isVectorizeSketchOpen, setIsVectorizeSketchOpen] = useState(false);
  const [isLibraryVisible, setIsLibraryVisible] = useState(true);
  const [activeDialog, setActiveDialog] = useState<DialogOptions | null>(null);

  const [, setTick] = useState(0);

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

  if (currentView === 'dashboard') {
    return (
      <Dashboard
        userProfile={userProfile}
        onUpdateUserProfile={(updated) => setUserProfile(updated)}
        onOpenProject={(proj) => {
          if (proj?.name) setActiveProjectName(proj.name);
          handleSetView('editor');
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans select-none">
      {/* Top Header Navigation */}
      <Topbar
        projectName={activeProjectName}
        onRenameProject={(newName) => setActiveProjectName(newName)}
        onSave={() => {
          setActiveDialog({
            type: 'alert',
            title: 'Projeto Salvo',
            message: 'Todas as alterações do projeto foram salvas com sucesso!'
          });
        }}
        onExportDXF={() => {
          if (engineRef.current) {
            const dxf = engineRef.current.exportDXF();
            const blob = new Blob([dxf], { type: 'application/dxf' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${activeProjectName}.dxf`;
            a.click();
          }
        }}
        onOpenZoning={() => setIsZoningOpen(true)}
        onOpenVectorizeSketch={() => setIsVectorizeSketchOpen(true)}
        onOpen3D={() => setIs3DOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        onBackToDashboard={() => handleSetView('dashboard')}
      />

      {/* Primary Toolbar (Commands & Tool Groups) */}
      <Toolbar
        currentTool={currentTool}
        onSelectTool={handleSelectTool}
        onUndo={() => engineRef.current?.undo()}
        onRedo={() => engineRef.current?.redo()}
        onOpen3D={() => setIs3DOpen(true)}
        onExportGLB={handleExportGLB}
        onOpenBimReport={() => setIsBimReportOpen(true)}
        onOpenZoning={() => setIsZoningOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        onOpenVectorizeSketch={() => setIsVectorizeSketchOpen(true)}
        onClear={handleClear}
        onToggleLibrary={() => setIsLibraryVisible((prev) => !prev)}
        engine={engineRef.current}
      />

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Properties Panel (Left) */}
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

        {/* 2D Canvas Area */}
        <Canvas2D engineRef={engineRef} onStateChange={handleStateChange} />

        {/* Library Sidebar (Right Toolbar with Vegetation categories) */}
        {isLibraryVisible && (
          <LibrarySidebar currentTool={currentTool} onSelectTool={handleSelectTool} />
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
    </div>
  );
};
