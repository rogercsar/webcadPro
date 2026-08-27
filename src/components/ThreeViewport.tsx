import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SAOPass } from 'three/examples/jsm/postprocessing/SAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Sun,
  Download,
  RefreshCw,
  Box,
  Upload,
  Palette,
  Check,
  Compass,
  Mountain,
  Maximize2,
  Minimize2,
  Columns,
  Sparkles,
  Sliders
} from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import {
  build3DSceneObjects,
  loadExternalGLTFModel,
  loadExternalOBJModel,
  applyDynamicTexture,
  generateProceduralTexture,
  generateCloudSkyTexture,
  GroundTerrainType,
  GROUND_TERRAIN_CONFIGS
} from '../engine/threeRenderEngine';
import { exportProjectToGLB } from '../engine/glbExporter';
import { exportProjectToOBJ } from '../engine/objExporter';
import { ProjectType } from '../lib/types';

interface ThreeViewportProps {
  engine: CadCanvasEngine | null;
  projectName?: string;
  tick?: number;
  splitMode?: '2d-only' | 'split' | '3d-only';
  onSetSplitMode?: (mode: '2d-only' | 'split' | '3d-only') => void;
  projectType?: ProjectType;
}

export const ThreeViewport: React.FC<ThreeViewportProps> = ({
  engine,
  projectName = 'novo_projeto',
  tick = 0,
  splitMode = 'split',
  onSetSplitMode,
  projectType = 'architecture'
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const saoPassRef = useRef<SAOPass | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lightRef = useRef<THREE.DirectionalLight | null>(null);
  const skyDomeRef = useRef<THREE.Mesh | null>(null);
  const projectRootRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const gltfInputRef = useRef<HTMLInputElement | null>(null);
  const textureInputRef = useRef<HTMLInputElement | null>(null);

  const getInitialTerrain = (pType: ProjectType): GroundTerrainType => {
    switch (pType) {
      case 'games':
        return 'greybox';
      case 'engineering':
        return 'concrete';
      case 'interior_design':
        return 'tiles';
      case 'architecture':
      default:
        return 'grass';
    }
  };

  const [lightIntensity, setLightIntensity] = useState<number>(1.2);
  const [exposure, setExposure] = useState<number>(1.2);
  const [isSaoEnabled, setIsSaoEnabled] = useState<boolean>(true);
  const [showRoofs, setShowRoofs] = useState<boolean>(true);
  const [sunElevation, setSunElevation] = useState<number>(72);
  const [sunAzimuth, setSunAzimuth] = useState<number>(90);
  const [selectedGroundTerrain, setSelectedGroundTerrain] = useState<GroundTerrainType>(() => getInitialTerrain(projectType));
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isExportingOBJ, setIsExportingOBJ] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [selectedTexturePreset, setSelectedTexturePreset] = useState<string>('wood');
  const [textureRepeat, setTextureRepeat] = useState<number>(4);

  // Update tone mapping exposure dynamically
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = exposure;
    }
  }, [exposure]);

  // Update SAOPass status dynamically
  useEffect(() => {
    if (saoPassRef.current) {
      saoPassRef.current.enabled = isSaoEnabled;
    }
  }, [isSaoEnabled]);

  // 1. Initialize Three.js Viewport
  useEffect(() => {
    if (!containerRef.current || !engine) return;

    const container = containerRef.current;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(-12, 16, 20);

    // 1. WebGLRenderer with ACESFilmicToneMapping, PCFSoftShadowMap and SRGB Color Space
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 2. Post-Processing EffectComposer with SAOPass (Ambient Occlusion) & OutputPass
    let composer: EffectComposer | null = null;
    let saoPass: SAOPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      saoPass = new SAOPass(scene, camera);
      saoPass.params.saoBias = 0.5;
      saoPass.params.saoIntensity = 0.003;
      saoPass.params.saoScale = 100;
      saoPass.params.saoKernelRadius = 35;
      saoPass.params.saoMinResolution = 0;
      saoPass.params.saoBlur = true;
      saoPass.params.saoBlurRadius = 8;
      saoPass.params.saoBlurStdDev = 4;
      saoPass.params.saoBlurDepthCutoff = 0.01;
      saoPass.enabled = isSaoEnabled;
      composer.addPass(saoPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      composerRef.current = composer;
      saoPassRef.current = saoPass;
    } catch (err) {
      console.warn('EffectComposer or SAOPass fallback to direct WebGL render:', err);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // Sky Dome
    const skyGeo = new THREE.SphereGeometry(1000, 60, 40);
    const skyTex = new THREE.TextureLoader().load(generateCloudSkyTexture());
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.mapping = THREE.EquirectangularReflectionMapping;

    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    skyDomeRef.current = skyDome;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    // Architectural Hemisphere Bounce Light (Sky Blue + Warm Earth Reflection)
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x57534e, 0.65);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);

    // High quality Directional Sun Light
    const dirLight = new THREE.DirectionalLight(0xfff8eb, lightIntensity);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;

    const d = 40;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 300;

    scene.add(dirLight);
    lightRef.current = dirLight;

    const updateSun = (elev: number, azim: number, intens: number) => {
      const sun = new THREE.Vector3();
      const phi = THREE.MathUtils.degToRad(90 - elev);
      const theta = THREE.MathUtils.degToRad(azim);
      sun.setFromSphericalCoords(1, phi, theta);
      dirLight.position.copy(sun).multiplyScalar(100);
      dirLight.intensity = intens;
      if (skyDomeRef.current) {
        skyDomeRef.current.rotation.y = THREE.MathUtils.degToRad(azim);
      }
    };
    updateSun(sunElevation, sunAzimuth, lightIntensity);

    // Initial CAD Objects Build
    const projectRoot = build3DSceneObjects(
      engine.chains,
      engine.chainProperties,
      engine.hostedObjs,
      engine.floors,
      engine.items,
      engine.wiresPipes,
      selectedGroundTerrain,
      showRoofs ? (engine.roofs || []) : []
    );
    scene.add(projectRoot);
    projectRootRef.current = projectRoot;

    // Subtle Wind Particles System (40 specks)
    const PARTICLE_COUNT = 40;
    const areaSize = 80;
    const areaHeight = 25;

    const windGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const speeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * areaSize;
      positions[i * 3 + 1] = Math.random() * areaHeight + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * areaSize;
      speeds[i] = 0.4 + Math.random() * 0.8;
    }
    windGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleCanvas = document.createElement('canvas');
    particleCanvas.width = 32;
    particleCanvas.height = 32;
    const pCtx = particleCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255, 255, 245, 1.0)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(16, 16, 16, 0, Math.PI * 2);
      pCtx.fill();
    }

    const particleTex = new THREE.CanvasTexture(particleCanvas);
    const windMat = new THREE.PointsMaterial({
      size: 0.18,
      map: particleTex,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const windParticles = new THREE.Points(windGeo, windMat);
    scene.add(windParticles);

    // Animation Loop
    const clock = new THREE.Clock();
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      controls.update();

      const elapsedTime = clock.getElapsedTime();
      const posAttr = windGeo.attributes.position as THREE.BufferAttribute;
      const posArray = posAttr.array as Float32Array;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const speed = speeds[i];
        posArray[i3] += Math.sin(elapsedTime * 0.5 + i) * 0.02 + speed * 0.015;
        posArray[i3 + 2] += Math.cos(elapsedTime * 0.4 + i) * 0.02 + speed * 0.02;
        if (posArray[i3] > areaSize / 2) posArray[i3] = -areaSize / 2;
        if (posArray[i3 + 2] > areaSize / 2) posArray[i3 + 2] = -areaSize / 2;
      }
      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        }
      });
      scene.clear();

      try {
        renderer.forceContextLoss();
      } catch (e) {}
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
    };
  }, [engine]);

  // 2. Re-build 3D objects live whenever tick (2D CAD changes) updates
  useEffect(() => {
    if (!sceneRef.current || !engine) return;

    if (projectRootRef.current) {
      sceneRef.current.remove(projectRootRef.current);
      projectRootRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material?.dispose();
        }
      });
    }

    const newProjectRoot = build3DSceneObjects(
      engine.chains,
      engine.chainProperties,
      engine.hostedObjs,
      engine.floors,
      engine.items,
      engine.wiresPipes,
      selectedGroundTerrain,
      showRoofs ? (engine.roofs || []) : []
    );
    sceneRef.current.add(newProjectRoot);
    projectRootRef.current = newProjectRoot;
  }, [tick, engine, selectedGroundTerrain, showRoofs]);

  // Handle Resize on Split-Screen Layout changes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!containerRef.current || !rendererRef.current || !controlsRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      if (w > 0 && h > 0) {
        const camera = controlsRef.current.object as THREE.PerspectiveCamera;
        if (camera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
        rendererRef.current.setSize(w, h);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [splitMode]);

  const handleSunElevationChange = (val: number) => {
    setSunElevation(val);
    if (!lightRef.current || !skyDomeRef.current) return;
    const sun = new THREE.Vector3();
    const phi = THREE.MathUtils.degToRad(90 - val);
    const theta = THREE.MathUtils.degToRad(sunAzimuth);
    sun.setFromSphericalCoords(1, phi, theta);
    lightRef.current.position.copy(sun).multiplyScalar(100);
  };

  const handleSunAzimuthChange = (val: number) => {
    setSunAzimuth(val);
    if (!lightRef.current || !skyDomeRef.current) return;
    const sun = new THREE.Vector3();
    const phi = THREE.MathUtils.degToRad(90 - sunElevation);
    const theta = THREE.MathUtils.degToRad(val);
    sun.setFromSphericalCoords(1, phi, theta);
    lightRef.current.position.copy(sun).multiplyScalar(100);
    skyDomeRef.current.rotation.y = THREE.MathUtils.degToRad(val);
  };

  const handleGroundTerrainChange = (terrainType: GroundTerrainType) => {
    setSelectedGroundTerrain(terrainType);
    if (!sceneRef.current || !engine) return;
    if (projectRootRef.current) {
      sceneRef.current.remove(projectRootRef.current);
    }
    const projectRoot = build3DSceneObjects(
      engine.chains,
      engine.chainProperties,
      engine.hostedObjs,
      engine.floors,
      engine.items,
      engine.wiresPipes,
      terrainType,
      showRoofs ? (engine.roofs || []) : []
    );
    sceneRef.current.add(projectRoot);
    projectRootRef.current = projectRoot;
  };

  const handleExportGLB = async () => {
    if (!engine) return;
    setIsExporting(true);
    try {
      const cleanName = (projectName || 'novo_projeto')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_\-]/gi, '_');
      await exportProjectToGLB(
        engine.chains,
        engine.chainProperties,
        engine.hostedObjs,
        engine.floors,
        engine.items,
        engine.wiresPipes,
        { filename: `${cleanName}.glb` }
      );
    } catch (e) {
      console.error('Export GLB failed', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportOBJ = async () => {
    if (!engine) return;
    setIsExportingOBJ(true);
    try {
      const cleanName = (projectName || 'novo_projeto')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_\-]/gi, '_');
      await exportProjectToOBJ(
        engine.chains,
        engine.chainProperties,
        engine.hostedObjs,
        engine.floors,
        engine.items,
        engine.wiresPipes,
        { filename: `${cleanName}.obj` }
      );
      setStatusNotice('Exportado para .OBJ com sucesso!');
      setTimeout(() => setStatusNotice(null), 3000);
    } catch (e) {
      console.error('Export OBJ failed', e);
    } finally {
      setIsExportingOBJ(false);
    }
  };

  const handle3DFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sceneRef.current) return;
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      setStatusNotice(`Carregando modelo 3D (${ext?.toUpperCase()})...`);
      let res;
      if (ext === 'obj') {
        res = await loadExternalOBJModel(file, sceneRef.current);
      } else {
        res = await loadExternalGLTFModel(file, sceneRef.current);
      }
      setStatusNotice(`Modelo "${file.name}" (${res.size.width}m x ${res.size.depth}m) importado!`);
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      setStatusNotice('Erro ao carregar modelo 3D.');
      setTimeout(() => setStatusNotice(null), 4000);
    }
  };

  const handleApplyPresetTexture = async (preset: 'wood' | 'tile' | 'brick' | 'marble' | 'grass') => {
    if (!sceneRef.current) return;
    try {
      setSelectedTexturePreset(preset);
      const dataUrl = generateProceduralTexture(preset);
      await applyDynamicTexture(sceneRef.current, dataUrl, { repeatX: textureRepeat, repeatY: textureRepeat });
      setStatusNotice(`Textura "${preset.toUpperCase()}" aplicada!`);
      setTimeout(() => setStatusNotice(null), 3000);
    } catch (err) {}
  };

  return (
    <div className="w-full h-full flex flex-col bg-zinc-950 relative overflow-hidden select-none">
      {/* Hidden File Inputs */}
      <input type="file" ref={gltfInputRef} accept=".glb,.gltf,.obj" onChange={handle3DFileChange} className="hidden" />
      <input
        type="file"
        ref={textureInputRef}
        accept="image/*"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f && sceneRef.current) {
            await applyDynamicTexture(sceneRef.current, f, { repeatX: textureRepeat, repeatY: textureRepeat });
            setStatusNotice(`Textura "${f.name}" aplicada!`);
            setTimeout(() => setStatusNotice(null), 3000);
          }
        }}
        className="hidden"
      />

      {/* 3D Toolbar Header Bar */}
      <div className="h-9 bg-zinc-900 border-b border-zinc-800 px-3 flex items-center justify-between text-xs text-zinc-200 z-1 overflow-x-auto">
        <div className="flex items-center gap-1.5 font-bold flex-shrink-0">
          <Box className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline">Ambiente 3D Fotorrealista</span>
        </div>

        {statusNotice && (
          <div className="px-2 py-0.5 bg-cyan-950 border border-cyan-800 text-cyan-300 rounded font-semibold text-[10px] flex items-center gap-1 animate-pulse">
            <Check className="w-3 h-3 text-cyan-400" />
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Ambient Occlusion (SSAO / SAO) Toggle */}
          <button
            onClick={() => setIsSaoEnabled((prev) => !prev)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
              isSaoEnabled
                ? 'bg-cyan-950 text-cyan-300 border-cyan-700 shadow-sm'
                : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
            }`}
            title="Ativar/Desativar Oclusão Ambiental (SSAO / SAO) para Sombras de Contato Realistas"
          >
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>SSAO {isSaoEnabled ? 'On' : 'Off'}</span>
          </button>

          {/* Roofs Visibility Toggle */}
          <button
            onClick={() => setShowRoofs((prev) => !prev)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
              showRoofs
                ? 'bg-amber-950 text-amber-300 border-amber-800 shadow-sm'
                : 'bg-zinc-950 text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
            title="Exibir ou Ocultar Telhados na Visualização 3D"
          >
            <span className="text-amber-400">🏠</span>
            <span>Telhado {showRoofs ? 'On' : 'Off'}</span>
          </button>

          {/* Exposure Slider */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded" title="Exposição Cinematográfica (Tone Mapping)">
            <Sliders className="w-3 h-3 text-cyan-400" />
            <input
              type="range"
              min="0.6"
              max="2.0"
              step="0.05"
              value={exposure}
              onChange={(e) => setExposure(parseFloat(e.target.value))}
              className="w-12 accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Sun Elevation */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded" title="Elevação Solar (Hora do Dia)">
            <Sun className="w-3 h-3 text-amber-400" />
            <input
              type="range"
              min="5"
              max="88"
              step="1"
              value={sunElevation}
              onChange={(e) => handleSunElevationChange(parseFloat(e.target.value))}
              className="w-12 accent-amber-400 cursor-pointer"
            />
          </div>

          {/* Sun Azimuth */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded" title="Orientação Solar / Azimute">
            <Compass className="w-3 h-3 text-purple-400" />
            <input
              type="range"
              min="0"
              max="360"
              step="5"
              value={sunAzimuth}
              onChange={(e) => handleSunAzimuthChange(parseFloat(e.target.value))}
              className="w-12 accent-purple-400 cursor-pointer"
            />
          </div>

          {/* Ground Selector */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded" title="Material do Terreno Base">
            <Mountain className="w-3 h-3 text-emerald-400" />
            <select
              value={selectedGroundTerrain}
              onChange={(e) => handleGroundTerrainChange(e.target.value as any)}
              className="bg-transparent text-zinc-200 text-[10px] focus:outline-none cursor-pointer font-medium"
            >
              {Object.entries(GROUND_TERRAIN_CONFIGS).map(([key, config]) => (
                <option key={key} value={key} className="bg-zinc-900">
                  {config.label}
                </option>
              ))}
            </select>
          </div>

          {/* Import 3D */}
          <button
            onClick={() => gltfInputRef.current?.click()}
            className="flex items-center gap-1 px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-[10px] cursor-pointer"
            title="Importar Modelo 3D (.glb / .obj)"
          >
            <Upload className="w-3 h-3" />
            <span className="hidden md:inline">Importar 3D</span>
          </button>

          {/* Export GLB */}
          <button
            onClick={handleExportGLB}
            disabled={isExporting}
            className="flex items-center gap-1 px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-[10px] cursor-pointer"
            title="Exportar Modelo em GLB"
          >
            {isExporting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
            <span className="hidden md:inline">GLB</span>
          </button>

          {/* Export OBJ */}
          <button
            onClick={handleExportOBJ}
            disabled={isExportingOBJ}
            className="flex items-center gap-1 px-2 py-0.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded text-[10px] cursor-pointer"
            title="Exportar Modelo em .OBJ"
          >
            {isExportingOBJ ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
            <span className="hidden md:inline">.OBJ</span>
          </button>

          {/* Split Mode Toggles inside Viewport Header */}
          {onSetSplitMode && (
            <div className="flex items-center gap-1 border-l border-zinc-800 pl-2">
              <button
                onClick={() => onSetSplitMode('split')}
                className={`p-1 rounded ${splitMode === 'split' ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' : 'hover:bg-zinc-800 text-zinc-400'}`}
                title="Visualização Dividida 50/50"
              >
                <Columns className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onSetSplitMode('3d-only')}
                className={`p-1 rounded ${splitMode === '3d-only' ? 'bg-cyan-950 text-cyan-400 border border-cyan-800' : 'hover:bg-zinc-800 text-zinc-400'}`}
                title="Expandir 3D para Tela Cheia"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3D Canvas Mount Element */}
      <div ref={containerRef} className="flex-1 w-full h-full relative" />
    </div>
  );
};
