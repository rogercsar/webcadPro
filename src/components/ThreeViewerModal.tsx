import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, Sun, Scissors, Download, RefreshCw, Box } from 'lucide-react';
import { CadCanvasEngine } from '../engine/cadCanvasEngine';
import { build3DSceneObjects } from '../engine/threeRenderEngine';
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

  const [lightIntensity, setLightIntensity] = useState<number>(1.0);
  const [sectionPlaneActive, setSectionPlaneActive] = useState<boolean>(false);
  const [sectionPlaneHeight, setSectionPlaneHeight] = useState<number>(1.5);
  const [isExporting, setIsExporting] = useState<boolean>(false);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col">
      {/* 3D Modal Header */}
      <div className="h-12 bg-zinc-900 border-b border-zinc-800 px-4 flex items-center justify-between text-xs text-zinc-200 z-10">
        <div className="flex items-center gap-2 font-semibold">
          <Box className="w-5 h-5 text-emerald-400" />
          <span>Visualizador 3D & Engine BIM GLB</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Light Control Slider */}
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 px-3 py-1 rounded">
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.1"
              value={lightIntensity}
              onChange={(e) => handleLightChange(parseFloat(e.target.value))}
              className="w-20 accent-amber-400"
            />
          </div>

          {/* GLB Export with BIM Metadata */}
          <button
            onClick={handleExportGLB}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition-colors shadow-lg shadow-emerald-900/30"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Exportar GLB (Com BIM Extras)</span>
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
