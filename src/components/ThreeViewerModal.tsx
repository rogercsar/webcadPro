import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { X, Sun, Download, RefreshCw, Box, Upload, Palette, Check, Compass, Mountain } from 'lucide-react';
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
  const skyRef = useRef<Sky | null>(null);
  const skyDomeRef = useRef<THREE.Mesh | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const gltfInputRef = useRef<HTMLInputElement | null>(null);
  const textureInputRef = useRef<HTMLInputElement | null>(null);

  const [lightIntensity, setLightIntensity] = useState<number>(1.2);
  const [sunElevation, setSunElevation] = useState<number>(72);
  const [sunAzimuth, setSunAzimuth] = useState<number>(90);
  const [selectedGroundTerrain, setSelectedGroundTerrain] = useState<GroundTerrainType>('earth');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isExportingOBJ, setIsExportingOBJ] = useState<boolean>(false);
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
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(-12, 16, 20);

    // 2. Initialize WebGL Renderer with PCFSoftShadowMap and ACESFilmicToneMapping
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05; // Controlled exposure between 1.0 and 1.1 to prevent white blowout
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // 4. Realistic 360° Textured Cloud Skybox Dome (HDRI Architectural Sky with Clouds)
    const skyGeo = new THREE.SphereGeometry(1000, 60, 40);
    const skyTex = new THREE.TextureLoader().load(generateCloudSkyTexture());
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.mapping = THREE.EquirectangularReflectionMapping;

    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    skyDomeRef.current = skyDome;

    // 5. Directional Sun Light & Ambient Light (Balanced)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff8eb, lightIntensity);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.bias = -0.0003;

    const d = 35;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 250;

    scene.add(dirLight);
    lightRef.current = dirLight;

    // Helper to calculate solar position from Elevation (phi = 90 - elev) & Azimuth (theta = azim)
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

    // 6. Grid Helper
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
      engine.wiresPipes,
      'earth',
      engine.roofs || []
    );

    scene.add(projectRoot);

    // 7. Wind Particle System (Pollen / Sunlit Dust Floating Specks)
    const createSoftParticleCanvas = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0.0, 'rgba(255, 255, 245, 1.0)');
        grad.addColorStop(0.3, 'rgba(255, 248, 220, 0.7)');
        grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.2)');
        grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(32, 32, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      return canvas;
    };

    const PARTICLE_COUNT = 40;
    const areaSize = 80;
    const areaHeight = 25;
    const halfArea = areaSize / 2;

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

    const particleTex = new THREE.CanvasTexture(createSoftParticleCanvas());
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

    // 8. Render Loop with Trigonometric Wind Wave Motion Animation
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

        // Smooth wave movement
        posArray[i3] += speed * 0.06 + Math.sin(elapsedTime * 0.8 + i) * 0.015;
        posArray[i3 + 1] += Math.sin(elapsedTime * 1.5 + i) * 0.012;
        posArray[i3 + 2] += Math.cos(elapsedTime * 0.6 + i) * 0.03;

        // Wrap around when leaving bounds (Infinite Seamless Loop)
        if (posArray[i3] > halfArea) posArray[i3] = -halfArea;
        if (posArray[i3 + 2] > halfArea) posArray[i3 + 2] = -halfArea;
        else if (posArray[i3 + 2] < -halfArea) posArray[i3 + 2] = halfArea;
      }

      posAttr.needsUpdate = true;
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

      // 1. Dispose OrbitControls
      controls.dispose();

      // 2. Clear Scene & Dispose Geometries, Materials, and Textures
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((mat) => {
                if ('map' in mat && (mat as any).map) (mat as any).map.dispose();
                mat.dispose();
              });
            } else {
              if ('map' in obj.material && (obj.material as any).map) (obj.material as any).map.dispose();
              obj.material.dispose();
            }
          }
        }
      });
      scene.clear();

      // 3. Force Immediate WebGL Context Loss & Dispose Renderer
      try {
        renderer.forceContextLoss();
      } catch (e) {}
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }

      rendererRef.current = null;
      sceneRef.current = null;
      controlsRef.current = null;
      lightRef.current = null;
      skyRef.current = null;
      skyDomeRef.current = null;
    };
  }, [isOpen, engine]);

  const handleLightChange = (val: number) => {
    setLightIntensity(val);
    updateSolarSystem(sunElevation, sunAzimuth, val);
  };

  const handleSunElevationChange = (val: number) => {
    setSunElevation(val);
    updateSolarSystem(val, sunAzimuth, lightIntensity);
  };

  const handleSunAzimuthChange = (val: number) => {
    setSunAzimuth(val);
    updateSolarSystem(sunElevation, val, lightIntensity);
  };

  const updateSolarSystem = (elev: number, azim: number, intens: number) => {
    if (!lightRef.current) return;
    const sun = new THREE.Vector3();
    const phi = THREE.MathUtils.degToRad(90 - elev);
    const theta = THREE.MathUtils.degToRad(azim);
    sun.setFromSphericalCoords(1, phi, theta);

    const light = lightRef.current;
    light.position.copy(sun).multiplyScalar(100);
    light.intensity = intens;

    if (skyDomeRef.current) {
      skyDomeRef.current.rotation.y = THREE.MathUtils.degToRad(azim);
    }
  };

  const handleGroundTerrainChange = (terrain: GroundTerrainType) => {
    setSelectedGroundTerrain(terrain);
    if (sceneRef.current) {
      const baseGroundMesh = sceneRef.current.getObjectByName('WebCAD_Base_Ground_Terrain') as THREE.Mesh;
      if (baseGroundMesh) {
        const config = GROUND_TERRAIN_CONFIGS[terrain] || GROUND_TERRAIN_CONFIGS.earth;
        const newMat = new THREE.MeshStandardMaterial({
          color: config.color,
          roughness: config.roughness,
          metalness: config.metalness,
          side: THREE.FrontSide
        });
        baseGroundMesh.material = newMat;

        if (config.textureType) {
          const texSrc = generateProceduralTexture(config.textureType);
          if (texSrc) {
            applyDynamicTexture(baseGroundMesh, texSrc, { repeatX: 24, repeatY: 24 });
          }
        }
        setStatusNotice(`Terreno do piso alterado para: ${config.label}`);
        setTimeout(() => setStatusNotice(null), 3000);
      }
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
      setStatusNotice('Projeto exportado para .OBJ com sucesso!');
      setTimeout(() => setStatusNotice(null), 3000);
    } catch (e) {
      console.error('OBJ Export failed', e);
      setStatusNotice('Erro ao exportar modelo .OBJ.');
      setTimeout(() => setStatusNotice(null), 3000);
    } finally {
      setIsExportingOBJ(false);
    }
  };

  const handle3DFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sceneRef.current) return;
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      setStatusNotice(`Carregando e otimizando modelo 3D (${ext?.toUpperCase()})...`);

      let res;
      if (ext === 'obj') {
        res = await loadExternalOBJModel(file, sceneRef.current);
      } else {
        res = await loadExternalGLTFModel(file, sceneRef.current);
      }

      setStatusNotice(`Modelo "${file.name}" (${res.size.width}m x ${res.size.depth}m x ${res.size.height}m) importado com sucesso!`);
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      console.error('Erro ao importar modelo 3D:', err);
      setStatusNotice('Erro ao carregar modelo 3D.');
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
      <input
        type="file"
        ref={gltfInputRef}
        accept=".glb,.gltf,.obj"
        onChange={handle3DFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={textureInputRef}
        accept="image/*"
        onChange={handleCustomTextureUpload}
        className="hidden"
      />

      <div className="h-12 bg-zinc-900 border-b border-zinc-800 px-4 flex items-center justify-between text-xs text-zinc-200 z-10 overflow-x-auto">
        <div className="flex items-center gap-2 font-semibold flex-shrink-0">
          <Box className="w-5 h-5 text-emerald-400" />
          <span className="hidden sm:inline">Visualizador 3D & Engine BIM GLB</span>
        </div>

        {statusNotice && (
          <div className="px-3 py-1 bg-cyan-950 border border-cyan-800 text-cyan-300 rounded font-semibold flex items-center gap-1.5 animate-pulse text-[11px]">
            <Check className="w-3.5 h-3.5 text-cyan-400" />
            <span>{statusNotice}</span>
          </div>
        )}

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2 py-1 rounded" title="Elevação Solar / Hora do Dia (5° a 85°)">
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] text-zinc-400 font-mono">{sunElevation}°</span>
            <input
              type="range"
              min="5"
              max="85"
              step="1"
              value={sunElevation}
              onChange={(e) => handleSunElevationChange(parseFloat(e.target.value))}
              className="w-16 accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2 py-1 rounded" title="Orientação Solar / Azimute (0° a 360°)">
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[10px] text-zinc-400 font-mono">{sunAzimuth}°</span>
            <input
              type="range"
              min="0"
              max="360"
              step="5"
              value={sunAzimuth}
              onChange={(e) => handleSunAzimuthChange(parseFloat(e.target.value))}
              className="w-16 accent-purple-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-2 py-1 rounded" title="Alternar Material do Terreno / Piso Base">
            <Mountain className="w-3.5 h-3.5 text-emerald-400" />
            <select
              value={selectedGroundTerrain}
              onChange={(e) => handleGroundTerrainChange(e.target.value as any)}
              className="bg-transparent text-zinc-200 text-xs focus:outline-none cursor-pointer font-medium"
            >
              {Object.entries(GROUND_TERRAIN_CONFIGS).map(([key, config]) => (
                <option key={key} value={key} className="bg-zinc-900">
                  {config.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => gltfInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs transition-colors shadow-md shadow-indigo-950 cursor-pointer"
            title="Importar Modelo 3D (.glb / .gltf / .obj)"
          >
            <Upload className="w-3.5 h-3.5 text-white" />
            <span>Importar 3D (.glb / .obj)</span>
          </button>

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
            onClick={handleExportOBJ}
            disabled={isExportingOBJ}
            className="flex items-center gap-2 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded text-xs transition-colors shadow-lg shadow-amber-900/30"
          >
            {isExportingOBJ ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Exportar .OBJ</span>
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
