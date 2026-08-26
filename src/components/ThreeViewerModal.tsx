import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, Sun, Download, RefreshCw, Box, Upload, Palette, Check } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import {
  build3DSceneObjects,
  loadExternalGLTFModel,
  applyDynamicTexture,
  generateProceduralTexture
} from '../engine/threeRenderEngine';
import { exportProjectToGLB } from '../engine/glbExporter';

interface ThreeViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  engine: CadCanvasEngine | null;
  projectName?: string;
}

export const ThreeViewerModal: React.FC<ThreeViewerModalProps> = ({
  isOpen,
  onClose,
  engine,
  projectName = 'novo_projeto'
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lightRef = useRef<THREE.DirectionalLight | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const gltfInputRef = useRef<HTMLInputElement | null>(null);
  const textureInputRef = useRef<HTMLInputElement | null>(null);

  const [lightIntensity, setLightIntensity] = useState<number>(1.0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [selectedTexturePreset, setSelectedTexturePreset] = useState<string>('wood');
  const [textureRepeat, setTextureRepeat] = useState<number>(4);

  useEffect(() => {
    if (!isOpen || !containerRef.current || !engine) return;

    const container = containerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Initialize Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x18181b);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(-12, 16, 20);

    // 2. Initialize WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // 4. Ambient & Directional Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, lightIntensity);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);
    lightRef.current = dirLight;

    // 5. Grid Helper
    const gridHelper = new THREE.GridHelper(60, 60, 0x3f3f46, 0x27272a);
    gridHelper.position.y = -0.06;
    scene.add(gridHelper);

    // 6. Build CAD Project 3D Mesh Hierarchy (floors, walls, furniture, vegetation)
    const projectRoot = build3DSceneObjects(
      engine.chains,
      engine.chainProperties,
      engine.hostedObjs,
      engine.floors,
      engine.items,
      engine.wiresPipes
    );

    scene.add(projectRoot);

    // Render loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      renderer.dispose();
    };
  }, [isOpen, engine]);

  const handleLightChange = (val: number) => {
    setLightIntensity(val);
    if (lightRef.current) {
      lightRef.current.intensity = val;
    }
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
      console.error('Export failed', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleGLTFFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sceneRef.current) return;
    try {
      setStatusNotice('Carregando modelo 3D GLB/GLTF...');
      await loadExternalGLTFModel(file, sceneRef.current);
      setStatusNotice(`Modelo "${file.name}" importado com sucesso na cena!`);
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      console.error('Erro ao importar GLTF:', err);
      setStatusNotice('Erro ao carregar modelo GLB/GLTF.');
      setTimeout(() => setStatusNotice(null), 4000);
    }
  };

  const handleApplyPresetTexture = async (preset: 'wood' | 'tile' | 'brick' | 'marble' | 'grass') => {
    if (!sceneRef.current) return;
    try {
      setSelectedTexturePreset(preset);
      const dataUrl = generateProceduralTexture(preset);
      await applyDynamicTexture(sceneRef.current, dataUrl, {
        repeatX: textureRepeat,
        repeatY: textureRepeat
      });
      setStatusNotice(`Textura "${preset.toUpperCase()}" aplicada nos objetos 3D (${textureRepeat}x${textureRepeat})!`);
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err) {
      console.error('Erro ao aplicar textura:', err);
    }
  };

  const handleCustomTextureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sceneRef.current) return;
    try {
      await applyDynamicTexture(sceneRef.current, file, {
        repeatX: textureRepeat,
        repeatY: textureRepeat
      });
      setStatusNotice(`Textura customizada "${file.name}" aplicada em 3D!`);
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err) {
      console.error('Erro ao carregar textura customizada:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col">
      {/* Hidden File Inputs for 3D GLTF Import & Texture Upload */}
      <input
        type="file"
        ref={gltfInputRef}
        accept=".glb,.gltf"
        onChange={handleGLTFFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={textureInputRef}
        accept="image/*"
        onChange={handleCustomTextureUpload}
        className="hidden"
      />

      {/* 3D Modal Header */}
      <div className="h-12 bg-zinc-900 border-b border-zinc-800 px-4 flex items-center justify-between text-xs text-zinc-200 z-10 overflow-x-auto">
        <div className="flex items-center gap-2 font-semibold flex-shrink-0">
          <Box className="w-5 h-5 text-emerald-400" />
          <span className="hidden sm:inline">Visualizador 3D & Engine BIM GLB</span>
        </div>

        {/* Status Notification Toast */}
        {statusNotice && (
          <div className="px-3 py-1 bg-cyan-950 border border-cyan-800 text-cyan-300 rounded font-semibold flex items-center gap-1.5 animate-pulse text-[11px]">
            <Check className="w-3.5 h-3.5 text-cyan-400" />
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Light Control Slider */}
          <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded" title="Ajustar Luz da Cena">
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.1"
              value={lightIntensity}
              onChange={(e) => handleLightChange(parseFloat(e.target.value))}
              className="w-16 accent-amber-400 cursor-pointer"
            />
          </div>

          {/* 1. Import External 3D GLB/GLTF Button */}
          <button
            onClick={() => gltfInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs transition-colors shadow-md shadow-indigo-950 cursor-pointer"
            title="Importar Modelo 3D (.glb / .gltf)"
          >
            <Upload className="w-3.5 h-3.5 text-white" />
            <span>Importar Modelo 3D (.glb)</span>
          </button>

          {/* 2. Apply Dynamic Texture Selector */}
          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-2 py-1 rounded" title="Aplicar Textura aos Objetos 3D">
            <Palette className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={selectedTexturePreset}
              onChange={(e) => handleApplyPresetTexture(e.target.value as any)}
              className="bg-transparent text-zinc-200 text-xs focus:outline-none cursor-pointer font-medium"
            >
              <option value="wood" className="bg-zinc-900">Textura: Madeira</option>
              <option value="tile" className="bg-zinc-900">Textura: Cerâmica</option>
              <option value="brick" className="bg-zinc-900">Textura: Tijolo</option>
              <option value="marble" className="bg-zinc-900">Textura: Mármore</option>
              <option value="grass" className="bg-zinc-900">Textura: Grama</option>
            </select>
            <button
              onClick={() => textureInputRef.current?.click()}
              title="Upload de Textura em Foto/Imagem"
              className="ml-1 p-0.5 hover:bg-zinc-800 rounded text-cyan-300 transition-colors"
            >
              <Upload className="w-3 h-3" />
            </button>
          </div>

          {/* GLB Export with BIM Metadata */}
          <button
            onClick={handleExportGLB}
            disabled={isExporting}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition-colors shadow-lg shadow-emerald-900/30"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Exportar GLB</span>
          </button>

          <button
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 3D Canvas Container */}
      <div ref={containerRef} className="flex-1 w-full h-full relative" />
    </div>
  );
};
