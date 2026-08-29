import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { WallChain, HostedObject, FloorPolygon, ItemObject, WireOrPipe, BimMetadata, Point2D, RoofPolygon } from '../lib/types';

export const WALL_H = 2.8;

// Shared Draco Decoder Loader for Compressed GLTF/GLB models from AI and 3D Modeling tools
let sharedDracoLoader: DRACOLoader | null = null;
function getDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
  }
  return sharedDracoLoader;
}

// Create material library
// Helper: create a CanvasTexture synchronously from a procedural canvas
// This avoids the async TextureLoader.load() which causes GLTFExporter to fail
// with 'No valid image data found' when the texture hasn't loaded yet.
function createProceduralCanvasTexture(
  type: Parameters<typeof generateProceduralTexture>[0]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  // Re-draw into a fresh canvas so we have the element (not a data URL)
  const src = generateProceduralTexture(type as any);
  const img = new Image();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  // Draw asynchronously for viewport rendering; canvas already has size for exporter
  img.onload = () => {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      tex.needsUpdate = true;
    }
  };
  img.src = src;
  return tex;
}

export function createMaterialLibrary() {
  const woodTexture = createProceduralCanvasTexture('wood');
  woodTexture.repeat.set(3, 3);

  const tileTexture = createProceduralCanvasTexture('tile');
  tileTexture.repeat.set(4, 4);

  const marbleTexture = createProceduralCanvasTexture('marble');
  marbleTexture.repeat.set(2, 2);

  const wallTexture = createProceduralCanvasTexture('wall' as any);
  wallTexture.repeat.set(4, 4);

  const poolTileTexture = createProceduralCanvasTexture('pool_tile' as any);
  poolTileTexture.repeat.set(4, 4);

  const poolWaterTexture = createProceduralCanvasTexture('pool_water' as any);
  poolWaterTexture.repeat.set(2, 2);

  return {
    whiteWall: new THREE.MeshStandardMaterial({
      color: 0xf8f9fa,
      map: wallTexture,
      roughness: 0.88,
      metalness: 0.01,
      bumpScale: 0.02
    }),
    baseboard: new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.45,
      metalness: 0.02
    }),
    floorWood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodTexture,
      roughness: 0.28,
      metalness: 0.02
    }),
    floorTile: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tileTexture,
      roughness: 0.18,
      metalness: 0.04
    }),
    floorConcrete: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.75,
      metalness: 0.02
    }),
    floorMarble: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marbleTexture,
      roughness: 0.1,
      metalness: 0.05
    }),
    floorGrass: new THREE.MeshStandardMaterial({
      color: 0x2e7d32,
      roughness: 0.95,
      metalness: 0.0
    }),

    // High-End Furniture materials
    ceramic: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.05 }),
    ceramicDark: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.15 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x3e2723, map: woodTexture, roughness: 0.45, metalness: 0.02 }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xdfb88c, map: woodTexture, roughness: 0.4, metalness: 0.02 }),
    fabricGrey: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.96, metalness: 0.0 }),
    fabricLight: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95, metalness: 0.0 }),
    fabricDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.98, metalness: 0.0 }),
    fabricWarm: new THREE.MeshStandardMaterial({ color: 0xa87452, roughness: 0.95, metalness: 0.0 }),
    mattress: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, metalness: 0.0 }),
    duvet: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92, metalness: 0.0 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.05, metalness: 0.98 }),
    blackMetal: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25, metalness: 0.85 }),
    goldMetal: new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.2, metalness: 0.9 }),
    graniteBlack: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.1 }),
    graniteWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, map: marbleTexture, roughness: 0.12, metalness: 0.05 }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transmission: 0.92,
      roughness: 0.05,
      ior: 1.333,
      transparent: true,
      opacity: 0.85
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xf0fdfa,
      metalness: 0.05,
      roughness: 0.02,
      transmission: 0.98,
      ior: 1.52,
      transparent: true,
      opacity: 0.25,
      depthWrite: false
    }),

    // Pool & Aquatic Materials
    poolTile: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: poolTileTexture,
      roughness: 0.12,
      metalness: 0.05,
      side: THREE.DoubleSide
    }),
    poolBorder: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.02 }),
    poolFiberBlue: new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.22, metalness: 0.08 }),
    poolDeckWood: new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.5, metalness: 0.02 }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x00aaff,
      map: poolWaterTexture,
      bumpMap: poolWaterTexture,
      bumpScale: 0.08,
      transparent: true,
      opacity: 0.72,
      roughness: 0.05,
      metalness: 0.1,
      side: THREE.DoubleSide
    }),
    riverBed: new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85, metalness: 0.05 }),
    riverWater: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      map: poolWaterTexture,
      bumpMap: poolWaterTexture,
      bumpScale: 0.08,
      transparent: true,
      opacity: 0.76,
      roughness: 0.05,
      metalness: 0.1,
      side: THREE.DoubleSide
    }),
    oceanWater: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      map: poolWaterTexture,
      bumpMap: poolWaterTexture,
      bumpScale: 0.1,
      transparent: true,
      opacity: 0.82,
      roughness: 0.05,
      metalness: 0.1,
      side: THREE.DoubleSide
    }),
    beachSand: new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.96, metalness: 0.0 }),

    // Vegetation Materials
    trunkWood: new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.9 }),
    foliageGreen: new THREE.MeshStandardMaterial({ color: 0x1e5e22, roughness: 0.65 }),
    foliageLightGreen: new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.65 }),
    flowerPetal: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }),
    flowerCenter: new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 }),
    potTerracotta: new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 }),

    // MEP Materials
    wire: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.2 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.6 })
  };
}

/**
 * Creates 3D Low-Poly Mesh representation for Vegetation entities (TREE, FLOWER).
 */
export function buildVegetationMesh(
  item: ItemObject,
  mats: ReturnType<typeof createMaterialLibrary>
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Vegetation_${item.type}_${item.id}`;

  if (item.type === 'TREE') {
    // 1. Trunk
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.8, 8);
    const trunkMesh = new THREE.Mesh(trunkGeo, mats.trunkWood);
    trunkMesh.position.y = 0.9;
    trunkMesh.castShadow = true;
    group.add(trunkMesh);

    // 2. Layered Foliage
    const foliageGeo1 = new THREE.ConeGeometry(1.2, 1.8, 8);
    const foliageMesh1 = new THREE.Mesh(foliageGeo1, mats.foliageGreen);
    foliageMesh1.position.y = 2.2;
    foliageMesh1.castShadow = true;
    group.add(foliageMesh1);

    const foliageGeo2 = new THREE.ConeGeometry(0.9, 1.4, 8);
    const foliageMesh2 = new THREE.Mesh(foliageGeo2, mats.foliageLightGreen);
    foliageMesh2.position.y = 2.9;
    foliageMesh2.castShadow = true;
    group.add(foliageMesh2);
  } else if (item.type === 'FLOWER') {
    // 1. Terracotta Pot
    const potGeo = new THREE.CylinderGeometry(0.25, 0.18, 0.4, 12);
    const potMesh = new THREE.Mesh(potGeo, mats.potTerracotta);
    potMesh.position.y = 0.2;
    potMesh.castShadow = true;
    group.add(potMesh);

    // 2. Soil
    const soilGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12);
    const soilMesh = new THREE.Mesh(soilGeo, mats.woodDark);
    soilMesh.position.y = 0.4;
    group.add(soilMesh);

    // 3. Flower Petals
    const flowerGeo = new THREE.SphereGeometry(0.25, 8, 8);
    const f1 = new THREE.Mesh(flowerGeo, mats.flowerPetal);
    f1.position.set(0, 0.65, 0);
    group.add(f1);

    const f2 = new THREE.Mesh(flowerGeo, mats.foliageGreen);
    f2.position.set(-0.15, 0.55, 0.1);
    group.add(f2);
  }

  group.position.set(item.x, 0, -item.y);
  group.rotation.y = (item.rotation || 0) * (Math.PI / 180);

  const bimMetadata: BimMetadata = {
    bimType: 'IfcGeographicElement',
    category: 'Vegetation',
    assetType: item.type,
    material: item.type === 'TREE' ? 'Pine / Oak Wood' : 'Flower Pot',
    cost: item.type === 'TREE' ? 150 : 35,
    ...(item.bimData || {})
  };

  group.userData = bimMetadata;
  group.traverse((child) => {
    child.userData = { ...bimMetadata };
  });

  return group;
}

/**
 * Creates 3D Mesh representation for Furniture, Sanitary, Door & Window items.
 */
export function buildFurnitureMesh(
  item: ItemObject,
  mats: ReturnType<typeof createMaterialLibrary>
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Furniture_${item.type}_${item.id}`;

  if (item.type === 'DOOR') {
    // High-End 3D Door with Architrave (Alizar), Molded Inset Panels & Chrome Lever Handle
    const casingThick = 0.08;
    const casingDepth = 0.02;

    // Outer Architrave Frame (Guarnição)
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.15, 0.14), mats.woodDark);
    frameL.position.set(-0.47, 1.075, 0);
    frameL.castShadow = true;
    group.add(frameL);

    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.15, 0.14), mats.woodDark);
    frameR.position.set(0.47, 1.075, 0);
    frameR.castShadow = true;
    group.add(frameR);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.14), mats.woodDark);
    frameT.position.set(0, 2.15, 0);
    frameT.castShadow = true;
    group.add(frameT);

    // Door Leaf Pivot
    const doorLeafPivot = new THREE.Group();
    doorLeafPivot.position.set(-0.44, 0, 0);

    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.1, 0.04), mats.woodLight);
    leaf.position.set(0.44, 1.05, 0);
    leaf.castShadow = true;
    doorLeafPivot.add(leaf);

    // Decorative Horizontal Grooves / Panels on Door Leaf
    for (let k = 0; k < 3; k++) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.015, 0.045), mats.woodDark);
      groove.position.set(0.44, 0.6 + k * 0.45, 0);
      doorLeafPivot.add(groove);
    }

    // Chrome Lever Handle & Escutcheon Plate
    const escutcheon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.05), mats.chrome);
    escutcheon.position.set(0.8, 1.0, 0);
    doorLeafPivot.add(escutcheon);

    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), mats.chrome);
    handleL.position.set(0.76, 1.03, 0.04);
    doorLeafPivot.add(handleL);

    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), mats.chrome);
    handleR.position.set(0.76, 1.03, -0.04);
    doorLeafPivot.add(handleR);

    doorLeafPivot.rotation.y = 0.7; // Realistic open angle
    group.add(doorLeafPivot);
  } else if (item.type === 'WINDOW' || item.type === 'WINDOW_DOUBLE' || item.type === 'WINDOW_LARGE') {
    const wWidth = item.type === 'WINDOW_LARGE' ? 2.0 : item.type === 'WINDOW_DOUBLE' ? 1.5 : 1.2;
    const wHeight = item.type === 'WINDOW_LARGE' ? 1.8 : 1.2;
    const posY = item.type === 'WINDOW_LARGE' ? 1.1 : 1.45;
    const frameThick = 0.05;
    const frameDepth = 0.14;

    // 1. Granite Sill (Peitoril de Granito)
    const sill = new THREE.Mesh(new THREE.BoxGeometry(wWidth + 0.15, 0.04, frameDepth + 0.08), mats.graniteWhite);
    sill.position.set(0, posY - wHeight / 2 - 0.02, 0);
    sill.castShadow = true;
    group.add(sill);

    // 2. Anodized Black Aluminum Window Frame
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameThick, wHeight, frameDepth), mats.blackMetal);
    frameL.position.set(-wWidth / 2 + frameThick / 2, posY, 0);
    frameL.castShadow = true;
    group.add(frameL);

    const frameR = new THREE.Mesh(new THREE.BoxGeometry(frameThick, wHeight, frameDepth), mats.blackMetal);
    frameR.position.set(wWidth / 2 - frameThick / 2, posY, 0);
    frameR.castShadow = true;
    group.add(frameR);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(wWidth, frameThick, frameDepth), mats.blackMetal);
    frameT.position.set(0, posY + wHeight / 2 - frameThick / 2, 0);
    frameT.castShadow = true;
    group.add(frameT);

    const frameB = new THREE.Mesh(new THREE.BoxGeometry(wWidth, frameThick, frameDepth), mats.blackMetal);
    frameB.position.set(0, posY - wHeight / 2 + frameThick / 2, 0);
    frameB.castShadow = true;
    group.add(frameB);

    // 3. Physical Glass Panes with Chrome Latches
    const glassW = wWidth - frameThick * 2;
    const glassH = wHeight - frameThick * 2;

    if (item.type === 'WINDOW_DOUBLE') {
      const paneW = glassW / 2 - 0.01;
      const glassMesh1 = new THREE.Mesh(new THREE.BoxGeometry(paneW, glassH, 0.018), mats.glass);
      glassMesh1.position.set(-paneW / 2 - 0.005, posY, 0);
      group.add(glassMesh1);

      const glassMesh2 = new THREE.Mesh(new THREE.BoxGeometry(paneW, glassH, 0.018), mats.glass);
      glassMesh2.position.set(paneW / 2 + 0.005, posY, 0);
      group.add(glassMesh2);

      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, glassH, frameDepth * 0.7), mats.blackMetal);
      mullion.position.set(0, posY, 0);
      group.add(mullion);
    } else {
      const glassMesh = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, 0.018), mats.glass);
      glassMesh.position.set(0, posY, 0);
      group.add(glassMesh);
    }
  } else if (item.type === 'BED') {
    // Luxury Modern Queen Bed with Tufted Headboard, Duvet & 4 Pillows
    // 1. Bed Base & Tapered Wooden Legs
    const frameGeo = new THREE.BoxGeometry(1.65, 0.28, 2.05);
    const frameMesh = new THREE.Mesh(frameGeo, mats.woodDark);
    frameMesh.position.set(0, 0.14, 0);
    frameMesh.castShadow = true;
    group.add(frameMesh);

    // 2. Premium Mattress
    const matGeo = new THREE.BoxGeometry(1.55, 0.26, 1.95);
    const matMesh = new THREE.Mesh(matGeo, mats.mattress);
    matMesh.position.set(0, 0.41, 0);
    matMesh.castShadow = true;
    group.add(matMesh);

    // 3. Layered Folded Duvet / Quilt
    const duvetGeo = new THREE.BoxGeometry(1.58, 0.12, 1.35);
    const duvetMesh = new THREE.Mesh(duvetGeo, mats.duvet);
    duvetMesh.position.set(0, 0.48, 0.32);
    duvetMesh.castShadow = true;
    group.add(duvetMesh);

    // 4. Modern Upholstered Tall Headboard
    const headGeo = new THREE.BoxGeometry(1.75, 1.1, 0.12);
    const headMesh = new THREE.Mesh(headGeo, mats.fabricGrey);
    headMesh.position.set(0, 0.55, -0.98);
    headMesh.castShadow = true;
    group.add(headMesh);

    // 5. Plush Quad Pillows
    const pillowGeo = new THREE.BoxGeometry(0.55, 0.14, 0.38);
    [[-0.4, 0.58, -0.72], [0.4, 0.58, -0.72]].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillowGeo, mats.fabricLight);
      p.position.set(px, py, pz);
      p.rotation.x = 0.25;
      group.add(p);
    });
    [[-0.4, 0.58, -0.48], [0.4, 0.58, -0.48]].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillowGeo, mats.fabricWarm);
      p.position.set(px, py, pz);
      p.rotation.x = 0.35;
      group.add(p);
    });
  } else if (item.type === 'SOFA') {
    // Luxury 3-Seater Upholstered Sofa with Piping & Lumbar Cushions
    // Base Frame
    const baseGeo = new THREE.BoxGeometry(2.1, 0.22, 0.92);
    const baseMesh = new THREE.Mesh(baseGeo, mats.fabricDark);
    baseMesh.position.set(0, 0.16, 0);
    baseMesh.castShadow = true;
    group.add(baseMesh);

    // 4 Modern Angled Wooden/Metal Feet
    [[-0.95, 0.05, -0.38], [0.95, 0.05, -0.38], [-0.95, 0.05, 0.38], [0.95, 0.05, 0.38]].forEach(([fx, fy, fz]) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.1, 16), mats.woodDark);
      foot.position.set(fx, fy, fz);
      group.add(foot);
    });

    // 3 Individual Plush Seat Cushions
    const seatW = 0.64;
    for (let s = -1; s <= 1; s++) {
      const seatMesh = new THREE.Mesh(new THREE.BoxGeometry(seatW - 0.02, 0.16, 0.65), mats.fabricGrey);
      seatMesh.position.set(s * seatW, 0.34, 0.06);
      seatMesh.castShadow = true;
      group.add(seatMesh);
    }

    // Contoured Backrest with 3 Back Cushions
    const backGeo = new THREE.BoxGeometry(2.1, 0.55, 0.22);
    const backMesh = new THREE.Mesh(backGeo, mats.fabricDark);
    backMesh.position.set(0, 0.5, -0.35);
    backMesh.castShadow = true;
    group.add(backMesh);

    for (let s = -1; s <= 1; s++) {
      const backCushion = new THREE.Mesh(new THREE.BoxGeometry(seatW - 0.04, 0.38, 0.12), mats.fabricGrey);
      backCushion.position.set(s * seatW, 0.52, -0.26);
      backCushion.rotation.x = 0.12;
      group.add(backCushion);
    }

    // Curved Sculpted Armrests
    const armGeo = new THREE.BoxGeometry(0.22, 0.46, 0.92);
    const armL = new THREE.Mesh(armGeo, mats.fabricDark);
    armL.position.set(-0.95, 0.42, 0);
    armL.castShadow = true;
    group.add(armL);

    const armR = new THREE.Mesh(armGeo, mats.fabricDark);
    armR.position.set(0.95, 0.42, 0);
    armR.castShadow = true;
    group.add(armR);

    // Decorative Throw Pillows
    const throwPillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.1), mats.fabricWarm);
    throwPillow1.position.set(-0.76, 0.46, -0.15);
    throwPillow1.rotation.y = 0.4;
    group.add(throwPillow1);

    const throwPillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.1), mats.fabricLight);
    throwPillow2.position.set(0.76, 0.46, -0.15);
    throwPillow2.rotation.y = -0.4;
    group.add(throwPillow2);
  } else if (item.type === 'TABLE') {
    // Contemporary Dining Table with Chamfered Walnut Top + 4 Contoured Dining Chairs
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.9), mats.woodLight);
    tableTop.position.set(0, 0.75, 0);
    tableTop.castShadow = true;
    group.add(tableTop);

    // Angled Steel Legs
    [[-0.68, 0.36, -0.36], [0.68, 0.36, -0.36], [-0.68, 0.36, 0.36], [0.68, 0.36, 0.36]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.72, 16), mats.blackMetal);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      group.add(leg);
    });

    // 4 Dining Chairs
    const chairPositions = [
      { x: -0.4, z: 0.65, rot: 0 },
      { x: 0.4, z: 0.65, rot: 0 },
      { x: -0.4, z: -0.65, rot: Math.PI },
      { x: 0.4, z: -0.65, rot: Math.PI }
    ];
    chairPositions.forEach((pos) => {
      const chairGroup = new THREE.Group();
      chairGroup.position.set(pos.x, 0, pos.z);
      chairGroup.rotation.y = pos.rot;

      // Seat
      const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), mats.fabricGrey);
      chairSeat.position.set(0, 0.45, 0);
      chairGroup.add(chairSeat);

      // Backrest
      const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.04), mats.fabricGrey);
      chairBack.position.set(0, 0.68, -0.19);
      chairGroup.add(chairBack);

      // 4 Legs
      [[-0.18, 0.22, -0.18], [0.18, 0.22, -0.18], [-0.18, 0.22, 0.18], [0.18, 0.22, 0.18]].forEach(([cx, cy, cz]) => {
        const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, 0.44, 12), mats.blackMetal);
        cLeg.position.set(cx, cy, cz);
        chairGroup.add(cLeg);
      });

      group.add(chairGroup);
    });
  } else if (item.type === 'TOILET') {
    // Modern Dual-Flush Wall/Floor Mounted Ceramic Toilet
    const bowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.42, 32), mats.ceramic);
    bowlMesh.position.set(0, 0.21, 0.12);
    bowlMesh.castShadow = true;
    group.add(bowlMesh);

    // Soft-Close Seat Ring & Cover
    const seatRing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.44), mats.ceramic);
    seatRing.position.set(0, 0.43, 0.12);
    group.add(seatRing);

    // Water
    const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), mats.water);
    waterMesh.position.set(0, 0.35, 0.12);
    group.add(waterMesh);

    // Cistern Tank & Dual Chrome Buttons
    const tankMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.2), mats.ceramic);
    tankMesh.position.set(0, 0.52, -0.2);
    tankMesh.castShadow = true;
    group.add(tankMesh);

    const buttonMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 24), mats.chrome);
    buttonMesh.position.set(0, 0.78, -0.2);
    group.add(buttonMesh);
  } else if (item.type === 'SHOWER') {
    // High-End Frameless Tempered Glass Shower Box with Ceiling Rain Shower Head
    const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.015, 2.1, 0.95), mats.glass);
    glassL.position.set(-0.47, 1.05, 0);
    group.add(glassL);

    const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.015), mats.glass);
    glassDoor.position.set(0, 1.05, -0.47);
    group.add(glassDoor);

    // Stainless Steel Hardware & Towel Bar
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 16), mats.chrome);
    handle.position.set(0.35, 1.0, -0.49);
    group.add(handle);

    // Overhead Large Rain Shower Head & Arm
    const showerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 16), mats.chrome);
    showerPipe.position.set(0, 2.2, 0);
    group.add(showerPipe);

    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 32), mats.chrome);
    showerHead.position.set(0, 2.05, 0);
    group.add(showerHead);

    // Linear Floor Drain
    const drain = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.005, 0.08), mats.chrome);
    drain.position.set(0, 0.005, 0.35);
    group.add(drain);
  } else if (item.type === 'STOVE') {
    // Modern Induction / Gas Cooktop Range with Oven
    const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.88, 0.65), mats.blackMetal);
    bodyMesh.position.set(0, 0.44, 0);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    // Black Glass Cooktop Surface
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.65), mats.ceramicDark);
    glassTop.position.set(0, 0.89, 0);
    group.add(glassTop);

    // 4 Burners with Trivets
    [[-0.2, 0.905, -0.18], [0.2, 0.905, -0.18], [-0.2, 0.905, 0.18], [0.2, 0.905, 0.18]].forEach(([bx, by, bz]) => {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.015, 24), mats.chrome);
      burner.position.set(bx, by, bz);
      group.add(burner);
    });

    // Oven Window & Chrome Handle
    const ovenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.02), mats.ceramicDark);
    ovenGlass.position.set(0, 0.42, 0.33);
    group.add(ovenGlass);

    const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.04), mats.chrome);
    ovenHandle.position.set(0, 0.64, 0.36);
    group.add(ovenHandle);
  } else if (item.type === 'FRIDGE') {
    // Stainless Steel French-Door Refrigerator
    const fridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.8), mats.chrome);
    fridgeMesh.position.set(0, 0.95, 0);
    fridgeMesh.castShadow = true;
    group.add(fridgeMesh);

    // Vertical Handles
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 16), mats.blackMetal);
    h1.position.set(-0.06, 1.35, 0.42);
    group.add(h1);

    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 16), mats.blackMetal);
    h2.position.set(0.06, 1.35, 0.42);
    group.add(h2);
  } else if (item.type.includes('SINK')) {
    // Granite Countertop Cabinet with Undermount Stainless Sink & Gooseneck Faucet
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.86, 0.6), mats.woodDark);
    cabinet.position.set(0, 0.43, 0);
    cabinet.castShadow = true;
    group.add(cabinet);

    // Granite Stone Countertop
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.04, 0.65), mats.graniteBlack);
    counter.position.set(0, 0.88, 0);
    counter.castShadow = true;
    group.add(counter);

    // Undermount Stainless Steel Basin
    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.38), mats.chrome);
    basin.position.set(0, 0.78, 0);
    group.add(basin);

    // Elegant Gooseneck Chrome Faucet
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 16), mats.chrome);
    faucetStem.position.set(0, 1.04, -0.22);
    group.add(faucetStem);

    const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), mats.chrome);
    faucetSpout.position.set(0, 1.16, -0.15);
    group.add(faucetSpout);
  } else if (item.type === 'WARDROBE') {
    // Modern Sliding Wardrobe with Mirror Panel
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 0.62), mats.woodDark);
    wMesh.position.set(0, 1.15, 0);
    wMesh.castShadow = true;
    group.add(wMesh);

    // Mirror Inset on Left Door
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.15, 0.01), mats.chrome);
    mirror.position.set(-0.43, 1.15, 0.32);
    group.add(mirror);
  } else if (item.type === 'TV') {
    // Floating Slatted Wood Media Console with Ultra-Slim OLED TV
    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.45), mats.woodDark);
    consoleMesh.position.set(0, 0.3, 0);
    consoleMesh.castShadow = true;
    group.add(consoleMesh);

    // Thin Soundbar
    const soundbar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.08), mats.blackMetal);
    soundbar.position.set(0, 0.54, 0.12);
    group.add(soundbar);

    // Ultra-Slim 65" OLED TV Screen
    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.88, 0.03), mats.blackMetal);
    tvFrame.position.set(0, 1.1, 0);
    tvFrame.castShadow = true;
    group.add(tvFrame);

    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.84, 0.01), mats.ceramicDark);
    tvScreen.position.set(0, 1.1, 0.02);
    group.add(tvScreen);
  } else if (item.type === 'SOCKET' || item.type === 'OUTLET') {
    // Espelho de Tomada 4x2 ABNT com Chanfro e Placas de Conexão (Não é um caixote grande!)
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.05 });
    const socketHoleMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    // Placa 4x2 (0.08m de largura x 0.12m de altura x 0.012m de espessura)
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.012), plateMat);
    plate.position.set(0, 0.35, 0); // Padrão Tomada Baixa (35cm do piso)
    plate.castShadow = true;
    group.add(plate);

    // Módulos de Tomada (2 tomadas ABNT de 3 pinos)
    [-0.025, 0.025].forEach((offsetY) => {
      const socketModule = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 16), socketHoleMat);
      socketModule.rotateX(Math.PI / 2);
      socketModule.position.set(0, 0.35 + offsetY, 0.007);
      group.add(socketModule);

      // Pinos condutores
      [-0.004, 0, 0.004].forEach((px, pIdx) => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.004, 8), mats.chrome);
        pin.rotateX(Math.PI / 2);
        pin.position.set(px, 0.35 + offsetY + (pIdx === 1 ? -0.003 : 0.002), 0.009);
        group.add(pin);
      });
    });
  } else if (item.type === 'SWITCH') {
    // Interruptor 4x2 ABNT (Altura 1.10m do piso)
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.05 });
    const switchRockerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.1 });

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.012), plateMat);
    plate.position.set(0, 1.10, 0);
    plate.castShadow = true;
    group.add(plate);

    // Tecla Gangue Basculante do Interruptor
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.045, 0.008), switchRockerMat);
    rocker.position.set(0, 1.10, 0.008);
    rocker.rotation.x = 0.08; // Ângulo de acionamento
    group.add(rocker);
  } else if (item.type === 'VALVE') {
    // Registro de Pressão / Gaveta Hidráulico Cromado (1.0m do piso)
    const valveGroup = new THREE.Group();
    valveGroup.position.set(0, 1.0, 0);

    const pipeStub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 16), mats.chrome);
    pipeStub.rotateX(Math.PI / 2);
    valveGroup.add(pipeStub);

    const canopla = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 24), mats.chrome);
    canopla.rotateX(Math.PI / 2);
    canopla.position.set(0, 0, 0.01);
    valveGroup.add(canopla);

    // Volante Estrela / Alavanca do Registro
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 6), mats.chrome);
    knob.rotateX(Math.PI / 2);
    knob.position.set(0, 0, 0.04);
    valveGroup.add(knob);

    group.add(valveGroup);
  } else if (item.type === 'TAP') {
    // Torneira de Parede / Bancada Cromada
    const tapGroup = new THREE.Group();
    tapGroup.position.set(0, 0.95, 0);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 16), mats.chrome);
    base.position.set(0, 0.02, 0);
    tapGroup.add(base);

    // Bica Curva
    const spoutH = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 16), mats.chrome);
    spoutH.position.set(0, 0.12, 0);
    tapGroup.add(spoutH);

    const spoutV = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 16), mats.chrome);
    spoutV.rotateX(Math.PI / 2);
    spoutV.position.set(0, 0.20, 0.07);
    tapGroup.add(spoutV);

    const aerator = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 16), mats.chrome);
    aerator.position.set(0, 0.18, 0.14);
    tapGroup.add(aerator);

    group.add(tapGroup);
  } else if (item.type === 'LAMP' || item.type === 'LIGHT') {
    // Plafom / Spot de Teto Embutido
    const lampGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24);
    const lampMesh = new THREE.Mesh(lampGeo, mats.chrome);
    lampMesh.position.set(0, WALL_H - 0.01, 0);
    group.add(lampMesh);

    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.005, 24), new THREE.MeshBasicMaterial({ color: 0xfffaed }));
    diffuser.position.set(0, WALL_H - 0.015, 0);
    group.add(diffuser);

    const light = new THREE.PointLight(0xfffaed, 1.2, 7);
    light.position.set(0, WALL_H - 0.15, 0);
    group.add(light);
  } else if (item.type === 'CAR_SEDAN') {
    const carMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3, metalness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const bodyGeo = new THREE.BoxGeometry(1.8, 0.6, 4.5);
    const bodyMesh = new THREE.Mesh(bodyGeo, carMat);
    bodyMesh.position.set(0, 0.55, 0);
    group.add(bodyMesh);

    const cabinGeo = new THREE.BoxGeometry(1.5, 0.55, 2.2);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.position.set(0, 1.1, -0.2);
    group.add(cabinMesh);

    [[-0.9, 0.35, 1.3], [0.9, 0.35, 1.3], [-0.9, 0.35, -1.3], [0.9, 0.35, -1.3]].forEach(([wx, wy, wz]) => {
      const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.position.set(wx, wy, wz);
      group.add(wheelMesh);
    });
  } else if (item.type === 'CAR_SUV') {
    const suvMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const bodyGeo = new THREE.BoxGeometry(1.9, 0.8, 4.8);
    const bodyMesh = new THREE.Mesh(bodyGeo, suvMat);
    bodyMesh.position.set(0, 0.7, 0);
    group.add(bodyMesh);

    const cabinGeo = new THREE.BoxGeometry(1.7, 0.7, 2.8);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.position.set(0, 1.45, -0.2);
    group.add(cabinMesh);

    [[-0.95, 0.45, 1.4], [0.95, 0.45, 1.4], [-0.95, 0.45, -1.4], [0.95, 0.45, -1.4]].forEach(([wx, wy, wz]) => {
      const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.position.set(wx, wy, wz);
      group.add(wheelMesh);
    });
  } else if (item.type === 'MOTORCYCLE') {
    const motoMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const frameGeo = new THREE.BoxGeometry(0.4, 0.5, 1.4);
    const frameMesh = new THREE.Mesh(frameGeo, motoMat);
    frameMesh.position.set(0, 0.6, 0);
    group.add(frameMesh);

    [[0, 0.35, 0.7], [0, 0.35, -0.7]].forEach(([wx, wy, wz]) => {
      const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.position.set(wx, wy, wz);
      group.add(wheelMesh);
    });
  } else if (item.type === 'PICKUP_TRUCK') {
    const truckMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.6 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const bodyGeo = new THREE.BoxGeometry(2.0, 0.8, 5.2);
    const bodyMesh = new THREE.Mesh(bodyGeo, truckMat);
    bodyMesh.position.set(0, 0.7, 0);
    group.add(bodyMesh);

    const cabinGeo = new THREE.BoxGeometry(1.8, 0.75, 2.0);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
    cabinMesh.position.set(0, 1.45, 0.6);
    group.add(cabinMesh);

    [[-1.0, 0.45, 1.6], [1.0, 0.45, 1.6], [-1.0, 0.45, -1.6], [1.0, 0.45, -1.6]].forEach(([wx, wy, wz]) => {
      const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.32, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.position.set(wx, wy, wz);
      group.add(wheelMesh);
    });
  } else if (item.type === 'BICYCLE') {
    const bikeMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.5, metalness: 0.5 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    const frameGeo = new THREE.BoxGeometry(0.1, 0.4, 1.2);
    const frameMesh = new THREE.Mesh(frameGeo, bikeMat);
    frameMesh.position.set(0, 0.5, 0);
    group.add(frameMesh);

    [[0, 0.3, 0.6], [0, 0.3, -0.6]].forEach(([wx, wy, wz]) => {
      const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.position.set(wx, wy, wz);
      group.add(wheelMesh);
    });
  } else if (item.type === 'PLAYER_SPAWN') {
    const ringGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.1, 16);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.05;
    group.add(ringMesh);

    const capsuleGeo = new THREE.CapsuleGeometry(0.35, 1.1, 8, 16);
    const capsuleMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.4 });
    const capsuleMesh = new THREE.Mesh(capsuleGeo, capsuleMat);
    capsuleMesh.position.y = 0.95;
    capsuleMesh.castShadow = true;
    group.add(capsuleMesh);

    const arrowGeo = new THREE.ConeGeometry(0.25, 0.5, 12);
    arrowGeo.rotateX(-Math.PI / 2);
    const arrowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
    arrowMesh.position.set(0, 1.8, 0.4);
    group.add(arrowMesh);
  } else if (item.type === 'ENEMY_SPAWN') {
    const ringGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.1, 16);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.05;
    group.add(ringMesh);

    const enemyGeo = new THREE.OctahedronGeometry(0.5);
    const enemyMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.7 });
    const enemyMesh = new THREE.Mesh(enemyGeo, enemyMat);
    enemyMesh.position.y = 0.9;
    enemyMesh.castShadow = true;
    group.add(enemyMesh);
  } else if (item.type === 'CHECKPOINT') {
    const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.5, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.8, roughness: 0.2 });
    const poleMesh = new THREE.Mesh(poleGeo, poleMat);
    poleMesh.position.y = 1.25;
    poleMesh.castShadow = true;
    group.add(poleMesh);

    const flagGeo = new THREE.BoxGeometry(0.02, 0.6, 0.9);
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0, 2.0, 0.45);
    flagMesh.castShadow = true;
    group.add(flagMesh);
  } else if (item.type === 'TRIGGER_BOX') {
    const w = item.bimData?.width || 3.0;
    const h = item.bimData?.height || 2.5;
    const d = item.bimData?.depth || 3.0;
    const triggerGeo = new THREE.BoxGeometry(w, h, d);
    const triggerMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      transmission: 0.8
    });
    const triggerMesh = new THREE.Mesh(triggerGeo, triggerMat);
    triggerMesh.position.y = h / 2;
    group.add(triggerMesh);
  } else if (item.type === 'POOL_INGROUND_TILE') {
    // In-Ground Swimming Pool (Composite Structure: Sunken Ceramic Basin + Coping Border + Recessed Water Mesh)
    const pW = item.bimData?.width || 4.0;
    const pD = item.bimData?.depth || 8.0;
    const pDepth = item.bimData?.poolDepth || 1.5;
    const wallThick = 0.2;
    const borderW = 0.4;
    const borderH = 0.08;

    // 1. External Coping Border Frame around ground hole
    const borderNSGeo = new THREE.BoxGeometry(pW + borderW * 2, borderH, borderW);
    const borderNorth = new THREE.Mesh(borderNSGeo, mats.poolBorder);
    borderNorth.position.set(0, borderH / 2, -pD / 2 - borderW / 2);
    borderNorth.castShadow = true;
    borderNorth.receiveShadow = true;
    group.add(borderNorth);

    const borderSouth = new THREE.Mesh(borderNSGeo, mats.poolBorder);
    borderSouth.position.set(0, borderH / 2, pD / 2 + borderW / 2);
    borderSouth.castShadow = true;
    borderSouth.receiveShadow = true;
    group.add(borderSouth);

    const borderEWGeo = new THREE.BoxGeometry(borderW, borderH, pD);
    const borderEast = new THREE.Mesh(borderEWGeo, mats.poolBorder);
    borderEast.position.set(pW / 2 + borderW / 2, borderH / 2, 0);
    borderEast.castShadow = true;
    borderEast.receiveShadow = true;
    group.add(borderEast);

    const borderWest = new THREE.Mesh(borderEWGeo, mats.poolBorder);
    borderWest.position.set(-pW / 2 - borderW / 2, borderH / 2, 0);
    borderWest.castShadow = true;
    borderWest.receiveShadow = true;
    group.add(borderWest);

    // 2. Sunken Blue Ceramic Mosaic Basin Structure (Fundo e 4 Paredes no Buraco)
    const bottomGeo = new THREE.BoxGeometry(pW, wallThick, pD);
    const bottomMesh = new THREE.Mesh(bottomGeo, mats.poolTile);
    bottomMesh.position.set(0, -pDepth - wallThick / 2, 0);
    bottomMesh.receiveShadow = true;
    group.add(bottomMesh);

    const wallLRGeo = new THREE.BoxGeometry(wallThick, pDepth + borderH, pD);
    const wallLeft = new THREE.Mesh(wallLRGeo, mats.poolTile);
    wallLeft.position.set(-pW / 2 - wallThick / 2, (-pDepth + borderH) / 2, 0);
    wallLeft.receiveShadow = true;
    group.add(wallLeft);

    const wallRight = new THREE.Mesh(wallLRGeo, mats.poolTile);
    wallRight.position.set(pW / 2 + wallThick / 2, (-pDepth + borderH) / 2, 0);
    wallRight.receiveShadow = true;
    group.add(wallRight);

    const wallFBGeo = new THREE.BoxGeometry(pW + wallThick * 2, pDepth + borderH, wallThick);
    const wallFront = new THREE.Mesh(wallFBGeo, mats.poolTile);
    wallFront.position.set(0, (-pDepth + borderH) / 2, pD / 2 + wallThick / 2);
    wallFront.receiveShadow = true;
    group.add(wallFront);

    const wallBack = new THREE.Mesh(wallFBGeo, mats.poolTile);
    wallBack.position.set(0, (-pDepth + borderH) / 2, -pD / 2 - wallThick / 2);
    wallBack.receiveShadow = true;
    group.add(wallBack);

    // 3. Submerged Steps (Prainha / Degraus de Entrada)
    const stepW = pW - 0.2;
    const stepDepth = 0.55;
    for (let s = 0; s < 3; s++) {
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stepW, 0.14, stepDepth), mats.poolTile);
      stepMesh.position.set(0, -0.25 - s * 0.25, -pD / 2 + stepDepth / 2 + s * stepDepth);
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
    }

    // 4. Photorealistic Semi-Transparent Water Plane
    const waterGeo = new THREE.PlaneGeometry(pW, pD);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.poolWater);
    waterMesh.position.set(0, -0.10, 0); // 10cm abaixo do solo, dentro do buraco
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    // 5. Underwater LED Spotlights
    [-pD / 4, pD / 4].forEach((zPos) => {
      const ledGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16);
      ledGeo.rotateZ(Math.PI / 2);
      const ledMesh = new THREE.Mesh(ledGeo, mats.chrome);
      ledMesh.position.set(-pW / 2 + 0.02, -pDepth * 0.45, zPos);
      group.add(ledMesh);

      const poolLight = new THREE.PointLight(0x38bdf8, 1.2, pW * 1.8);
      poolLight.position.set(-pW / 2 + 0.2, -pDepth * 0.45, zPos);
      group.add(poolLight);
    });

    // 6. Stainless Steel 3D Ladder
    const ladderGroup = new THREE.Group();
    ladderGroup.position.set(pW / 2 - 0.4, 0, pD / 2 - 0.5);
    const railGeo = new THREE.CylinderGeometry(0.02, 0.02, pDepth + 0.35, 16);
    const rail1 = new THREE.Mesh(railGeo, mats.chrome);
    rail1.position.set(-0.2, -pDepth / 2 + 0.15, 0);
    rail1.castShadow = true;
    const rail2 = new THREE.Mesh(railGeo, mats.chrome);
    rail2.position.set(0.2, -pDepth / 2 + 0.15, 0);
    rail2.castShadow = true;
    ladderGroup.add(rail1);
    ladderGroup.add(rail2);

    const numRungs = Math.max(2, Math.floor(pDepth / 0.35));
    for (let r = 0; r < numRungs; r++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 12), mats.chrome);
      rung.rotateZ(Math.PI / 2);
      rung.position.set(0, -0.25 - r * 0.35, 0);
      rung.castShadow = true;
      ladderGroup.add(rung);
    }
    group.add(ladderGroup);
  } else if (item.type === 'POOL_RAISED_FIBER') {
    // In-Ground / Semi-Inground Fiberglass Pool (Casco de Fibra com Furo no Solo + Água)
    const fW = item.bimData?.width || 2.6;
    const fD = item.bimData?.depth || 5.0;
    const fH = item.bimData?.poolDepth || 1.2;
    const wallThick = 0.15;
    const deckBorder = 0.35;
    const deckH = 0.08;

    // 1. Wood / Composite Deck Coping Rim around hole
    const deckNSGeo = new THREE.BoxGeometry(fW + deckBorder * 2, deckH, deckBorder);
    const deckNorth = new THREE.Mesh(deckNSGeo, mats.poolDeckWood);
    deckNorth.position.set(0, deckH / 2, -fD / 2 - deckBorder / 2);
    deckNorth.castShadow = true;
    deckNorth.receiveShadow = true;
    group.add(deckNorth);

    const deckSouth = new THREE.Mesh(deckNSGeo, mats.poolDeckWood);
    deckSouth.position.set(0, deckH / 2, fD / 2 + deckBorder / 2);
    deckSouth.castShadow = true;
    deckSouth.receiveShadow = true;
    group.add(deckSouth);

    const deckEWGeo = new THREE.BoxGeometry(deckBorder, deckH, fD);
    const deckEast = new THREE.Mesh(deckEWGeo, mats.poolDeckWood);
    deckEast.position.set(fW / 2 + deckBorder / 2, deckH / 2, 0);
    deckEast.castShadow = true;
    deckEast.receiveShadow = true;
    group.add(deckEast);

    const deckWest = new THREE.Mesh(deckEWGeo, mats.poolDeckWood);
    deckWest.position.set(-fW / 2 - deckBorder / 2, deckH / 2, 0);
    deckWest.castShadow = true;
    deckWest.receiveShadow = true;
    group.add(deckWest);

    // 2. Cobalt Blue Fiberglass Basin going down into ground hole
    const bottomGeo = new THREE.BoxGeometry(fW, wallThick, fD);
    const bottomMesh = new THREE.Mesh(bottomGeo, mats.poolFiberBlue);
    bottomMesh.position.set(0, -fH - wallThick / 2, 0);
    bottomMesh.receiveShadow = true;
    group.add(bottomMesh);

    const wallLRGeo = new THREE.BoxGeometry(wallThick, fH + deckH, fD);
    const wallLeft = new THREE.Mesh(wallLRGeo, mats.poolFiberBlue);
    wallLeft.position.set(-fW / 2 - wallThick / 2, (-fH + deckH) / 2, 0);
    wallLeft.receiveShadow = true;
    group.add(wallLeft);

    const wallRight = new THREE.Mesh(wallLRGeo, mats.poolFiberBlue);
    wallRight.position.set(fW / 2 + wallThick / 2, (-fH + deckH) / 2, 0);
    wallRight.receiveShadow = true;
    group.add(wallRight);

    const wallFBGeo = new THREE.BoxGeometry(fW + wallThick * 2, fH + deckH, wallThick);
    const wallFront = new THREE.Mesh(wallFBGeo, mats.poolFiberBlue);
    wallFront.position.set(0, (-fH + deckH) / 2, fD / 2 + wallThick / 2);
    wallFront.receiveShadow = true;
    group.add(wallFront);

    const wallBack = new THREE.Mesh(wallFBGeo, mats.poolFiberBlue);
    wallBack.position.set(0, (-fH + deckH) / 2, -fD / 2 - wallThick / 2);
    wallBack.receiveShadow = true;
    group.add(wallBack);

    // 3. Molded Internal Bench & Steps inside the hole
    for (let s = 0; s < 3; s++) {
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(fW - 0.15, 0.14, 0.45), mats.poolFiberBlue);
      stepMesh.position.set(0, -0.25 - s * 0.22, -fD / 2 + 0.3 + s * 0.45);
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
    }

    // 4. Semi-Transparent Physical Water Surface inside the hole
    const waterGeo = new THREE.PlaneGeometry(fW, fD);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.poolWater);
    waterMesh.position.set(0, -0.08, 0);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    // 5. Underwater LED Spotlight
    const ledMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), mats.chrome);
    ledMesh.rotateZ(Math.PI / 2);
    ledMesh.position.set(-fW / 2 + 0.02, -fH * 0.45, 0);
    group.add(ledMesh);

    const poolLight = new THREE.PointLight(0x38bdf8, 1.2, fW * 1.8);
    poolLight.position.set(-fW / 2 + 0.2, -fH * 0.45, 0);
    group.add(poolLight);
  } else if (item.type === 'POOL_ROUND_SPA') {
    // Luxury Elevated Relevo Spa Jacuzzi with Hardwood Cabinet, Interior Bucket Seats, Headrests, Hydro Jets & Steps
    const spaSize = item.bimData?.width || 2.4;
    const spaH = item.bimData?.poolDepth || 0.88;
    const innerRadius = (spaSize / 2) - 0.20;
    const rimH = 0.08;

    // 1. Elevated Cabinet Exterior Siding (Gabinete em Madeira Nobre Ripada em Relevo)
    const cabinetGeo = new THREE.BoxGeometry(spaSize, spaH - rimH, spaSize);
    const cabinetMesh = new THREE.Mesh(cabinetGeo, mats.poolDeckWood);
    cabinetMesh.position.set(0, (spaH - rimH) / 2, 0);
    cabinetMesh.castShadow = true;
    cabinetMesh.receiveShadow = true;
    group.add(cabinetMesh);

    // 2. White Porcelain / Acrylic Top Deck Rim with Bevel (Borda Superior)
    const rimGeo = new THREE.BoxGeometry(spaSize + 0.08, rimH, spaSize + 0.08);
    const rimMesh = new THREE.Mesh(rimGeo, mats.ceramic);
    rimMesh.position.set(0, spaH - rimH / 2, 0);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    group.add(rimMesh);

    // 3. Molded Acrylic Interior Basin (Cuba Anatômica Rebaixada)
    const spaTub = new THREE.Mesh(new THREE.CylinderGeometry(innerRadius, innerRadius * 0.92, spaH - 0.1, 32), mats.ceramic);
    spaTub.position.set(0, spaH / 2, 0);
    spaTub.receiveShadow = true;
    group.add(spaTub);

    // 4. Ergonomic Seating Bench inside tub
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(innerRadius * 0.9, innerRadius * 0.85, 0.35, 32), mats.ceramic);
    bench.position.set(0, 0.35 / 2 + 0.15, 0);
    bench.receiveShadow = true;
    group.add(bench);

    // 5. 4 Silicone Headrest Pillows at the top rim corners
    for (let p = 0; p < 4; p++) {
      const angle = (p / 4) * Math.PI * 2 + Math.PI / 4;
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), mats.fabricDark);
      pillow.rotateY(-angle);
      pillow.position.set(Math.cos(angle) * (innerRadius + 0.04), spaH + 0.04, Math.sin(angle) * (innerRadius + 0.04));
      pillow.castShadow = true;
      group.add(pillow);
    }

    // 6. Chrome Hydrotherapy Jets with underwater glow
    for (let j = 0; j < 8; j++) {
      const angle = (j / 8) * Math.PI * 2;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 16), mats.chrome);
      jet.rotateX(Math.PI / 2);
      jet.position.set(Math.cos(angle) * (innerRadius * 0.91), 0.52, Math.sin(angle) * (innerRadius * 0.91));
      group.add(jet);
    }

    // 7. Bubbling Semi-Transparent Water Plane at Top
    const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(innerRadius, innerRadius, 0.02, 32), mats.poolWater);
    waterMesh.position.set(0, spaH - 0.06, 0);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    // 8. Underwater LED Mood Light
    const spaLight = new THREE.PointLight(0x00e5ff, 1.4, innerRadius * 4);
    spaLight.position.set(0, 0.45, 0);
    group.add(spaLight);

    // 9. Exterior 2-Step Access Stairs (Escada de Madeira de Acesso ao Spa)
    for (let s = 0; s < 2; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.35), mats.poolDeckWood);
      step.position.set(0, (s + 1) * 0.22, spaSize / 2 + 0.22 + (1 - s) * 0.30);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
  } else if (item.type === 'RIVER_STREAM') {
    // Natural Meandering Stream with Pebble Riverbed, Rock Boulders & Wooden Garden Footbridge
    const rL = item.bimData?.depth || 10.0;
    const rW = item.bimData?.width || 3.5;
    const riverHeight = 0.16;

    // 1. Natural Pebble Riverbed Foundation
    const bedGeo = new THREE.BoxGeometry(rL, riverHeight, rW);
    const bedMesh = new THREE.Mesh(bedGeo, mats.riverBed);
    bedMesh.position.set(0, riverHeight / 2, 0);
    bedMesh.receiveShadow = true;
    group.add(bedMesh);

    // Sloping Earthen & Stone Margins along banks
    const bankGeo = new THREE.BoxGeometry(rL, riverHeight + 0.06, 0.35);
    const bank1 = new THREE.Mesh(bankGeo, mats.riverBed);
    bank1.position.set(0, (riverHeight + 0.06) / 2, rW / 2 - 0.15);
    group.add(bank1);

    const bank2 = new THREE.Mesh(bankGeo, mats.riverBed);
    bank2.position.set(0, (riverHeight + 0.06) / 2, -rW / 2 + 0.15);
    group.add(bank2);

    // 2. Translucent Flowing River Water Sheet (Visível acima do solo)
    const waterGeo = new THREE.PlaneGeometry(rL, rW - 0.4);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, mats.riverWater);
    waterMesh.position.set(0, riverHeight + 0.02, 0);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    // 3. Clusters of Natural River Rocks along banks
    for (let k = -rL / 2 + 1; k <= rL / 2 - 1; k += 1.2) {
      if (Math.abs(k) < 1.2) continue; // Leave center open for bridge
      const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + Math.sin(k * 3) * 0.1), mats.riverBed);
      rock1.position.set(k, riverHeight + 0.08, rW / 2 - 0.15);
      rock1.castShadow = true;
      group.add(rock1);

      const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + Math.cos(k * 3) * 0.1), mats.riverBed);
      rock2.position.set(k + 0.4, riverHeight + 0.08, -rW / 2 + 0.15);
      rock2.castShadow = true;
      group.add(rock2);
    }

    // 4. Arched Wooden Garden Footbridge (Passarela de Madeira / Ponte Japonesa)
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(0, riverHeight, 0);

    const bridgeW = 1.3;
    const bridgeL = rW + 0.8;
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, 0.08, bridgeL), mats.woodDark);
    bridgeDeck.position.set(0, 0.14, 0);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    bridgeGroup.add(bridgeDeck);

    // 4 Wooden Posts & 2 Curved Handrails
    [-bridgeW / 2 + 0.05, bridgeW / 2 - 0.05].forEach((px) => {
      [-bridgeL / 2 + 0.1, bridgeL / 2 - 0.1].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), mats.woodDark);
        post.position.set(px, 0.45, pz);
        post.castShadow = true;
        bridgeGroup.add(post);
      });

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, bridgeL), mats.woodDark);
      rail.position.set(px, 0.76, 0);
      rail.castShadow = true;
      bridgeGroup.add(rail);
    });

    group.add(bridgeGroup);
  } else if (item.type === 'OCEAN_BEACH') {
    // Coastal Shore Scene: Sloping Sandy Beach, Turquoise Ocean, Nautical Wooden Pier & Sun Loungers
    const oL = item.bimData?.depth || 16.0;
    const oW = item.bimData?.width || 10.0;
    const waterBaseH = 0.10;

    // 1. Sloping Golden Beach Sand Shoreline (Faixa de Areia da Praia)
    const sandGeo = new THREE.BoxGeometry(oL, waterBaseH + 0.06, 3.5);
    const sandMesh = new THREE.Mesh(sandGeo, mats.beachSand);
    sandMesh.position.set(0, (waterBaseH + 0.06) / 2, oW / 2 - 1.75);
    sandMesh.receiveShadow = true;
    group.add(sandMesh);

    // 2. Ocean Bed Foundation
    const bedGeo = new THREE.BoxGeometry(oL, waterBaseH, oW);
    const bedMesh = new THREE.Mesh(bedGeo, mats.riverBed);
    bedMesh.position.set(0, waterBaseH / 2, 0);
    group.add(bedMesh);

    // 3. Deep Turquoise Tropical Ocean Water Sheet (Visível acima do solo)
    const oceanGeo = new THREE.PlaneGeometry(oL, oW - 2.8);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMesh = new THREE.Mesh(oceanGeo, mats.oceanWater);
    oceanMesh.position.set(0, waterBaseH + 0.03, -1.4);
    oceanMesh.receiveShadow = true;
    group.add(oceanMesh);

    // 4. White Sea Foam Shoreline Wave Crest
    const foamGeo = new THREE.BoxGeometry(oL, 0.03, 0.45);
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, transparent: true, opacity: 0.92 });
    const foamMesh = new THREE.Mesh(foamGeo, foamMat);
    foamMesh.position.set(0, waterBaseH + 0.04, oW / 2 - 3.5);
    group.add(foamMesh);

    // 5. Nautical Wooden Pier / Boardwalk extending over the water
    const pierGroup = new THREE.Group();
    pierGroup.position.set(-oL / 3, 0, 0);

    const pierW = 1.6;
    const pierL = oW - 3.0;
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(pierW, 0.08, pierL), mats.poolDeckWood);
    pierDeck.position.set(0, waterBaseH + 0.18, -1.0);
    pierDeck.castShadow = true;
    pierDeck.receiveShadow = true;
    pierGroup.add(pierDeck);

    // Pier Pilings entering water
    for (let pz = -pierL / 2; pz <= pierL / 2; pz += 2.0) {
      [-pierW / 2 + 0.1, pierW / 2 - 0.1].forEach((px) => {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, waterBaseH + 0.25, 12), mats.woodDark);
        piling.position.set(px, (waterBaseH + 0.25) / 2, pz - 1.0);
        piling.castShadow = true;
        pierGroup.add(piling);
      });
    }

    group.add(pierGroup);

    // 6. Beach Sun Loungers & Parasol on Sand
    const sunLoungeGroup = new THREE.Group();
    sunLoungeGroup.position.set(oL / 4, waterBaseH + 0.06, oW / 2 - 1.8);

    // 2 Wooden Sunbeds
    [-0.6, 0.6].forEach((lx) => {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.15, 1.8), mats.fabricLight);
      lounger.position.set(lx, 0.08, 0);
      lounger.castShadow = true;
      sunLoungeGroup.add(lounger);
    });

    // Parasol (Guarda-Sol de Praia)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), mats.woodDark);
    pole.position.set(0, 1.05, -0.4);
    pole.castShadow = true;
    sunLoungeGroup.add(pole);

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.45, 16), mats.fabricWarm);
    canopy.position.set(0, 2.0, -0.4);
    canopy.castShadow = true;
    sunLoungeGroup.add(canopy);

    group.add(sunLoungeGroup);
  } else if (item.type === 'GATE_SWING_SINGLE') {
    // Single-Leaf Swing Gate (1.2m) – Ornamental Steel Grill + Stone Pillar
    const gW = item.bimData?.width || 1.2;
    const gH = 1.8;
    const barCount = Math.max(4, Math.round(gW / 0.12));

    // Left stone pillar
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.25, gH + 0.4, 0.25), mats.ceramic);
    pillar.position.set(-gW / 2 - 0.13, (gH + 0.4) / 2, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    // Top & bottom steel frame rails
    [gH, 0.05].forEach((yp) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.06, 0.04), mats.chrome);
      rail.position.set(0, yp, 0);
      rail.castShadow = true;
      group.add(rail);
    });

    // Vertical bars with spear tips
    for (let b = 0; b < barCount; b++) {
      const bx = -gW / 2 + (b + 0.5) * (gW / barCount);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, gH - 0.1, 8), mats.chrome);
      bar.position.set(bx, gH / 2, 0);
      bar.castShadow = true;
      group.add(bar);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13, 8), mats.chrome);
      tip.position.set(bx, gH + 0.06, 0);
      group.add(tip);
    }

    // Hinge cylinder & handle
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 12), mats.chrome);
    hinge.position.set(-gW / 2, gH * 0.7, 0);
    group.add(hinge);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06), mats.chrome);
    handle.position.set(gW / 2 - 0.06, gH * 0.5, 0);
    group.add(handle);

  } else if (item.type === 'GATE_SWING_DOUBLE') {
    // Double-Leaf Swing Gate (2.4m) – Two ornamental steel leaves + two pillars
    const gW = item.bimData?.width || 2.4;
    const leafW = gW / 2;
    const gH = 1.8;
    const barCount = Math.max(3, Math.round(leafW / 0.12));

    // Two stone pillars with caps
    [-gW / 2 - 0.14, gW / 2 + 0.14].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, gH + 0.5, 0.28), mats.ceramic);
      pillar.position.set(px, (gH + 0.5) / 2, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.36), mats.ceramic);
      cap.position.set(px, gH + 0.5 + 0.05, 0);
      group.add(cap);
    });

    // Two steel leaves, mirror each other around center
    [-1, 1].forEach((side) => {
      const cx = side * leafW / 2;
      [gH, 0.05].forEach((yp) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.06, 0.04), mats.chrome);
        rail.position.set(cx, yp, 0);
        rail.castShadow = true;
        group.add(rail);
      });
      for (let b = 0; b < barCount; b++) {
        const bx = cx - leafW / 2 + (b + 0.5) * (leafW / barCount);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, gH - 0.1, 8), mats.chrome);
        bar.position.set(bx, gH / 2, 0);
        group.add(bar);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13, 8), mats.chrome);
        tip.position.set(bx, gH + 0.06, 0);
        group.add(tip);
      }
    });

    // Center dual handles
    [-0.08, 0.08].forEach((hx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), mats.chrome);
      h.position.set(hx, gH * 0.5, 0);
      group.add(h);
    });

  } else if (item.type === 'GATE_SLIDING_LARGE') {
    // Sliding Gate (3.0m) – Heavy steel lattice panel on bottom track rail
    const gW = item.bimData?.width || 3.0;
    const gH = 1.9;
    const barCount = Math.max(10, Math.round(gW / 0.14));

    // Stone pillar (fixed side)
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.3, gH + 0.5, 0.3), mats.ceramic);
    pillar.position.set(-gW / 2 - 0.15, (gH + 0.5) / 2, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    // Motor box on pillar top
    const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), mats.woodDark);
    motorBox.position.set(-gW / 2 - 0.15, gH + 0.5 + 0.11, 0);
    motorBox.castShadow = true;
    group.add(motorBox);

    // Track rail
    const track = new THREE.Mesh(new THREE.BoxGeometry(gW * 1.8, 0.04, 0.06), mats.chrome);
    track.position.set(gW * 0.4, 0.02, 0);
    group.add(track);

    // Gate panel top + bottom frame rails
    [gH, 0.05].forEach((yp) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.07, 0.05), mats.chrome);
      rail.position.set(0, yp, 0);
      group.add(rail);
    });

    // Horizontal cross-members
    for (let r = 1; r <= 4; r++) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.04, 0.04), mats.chrome);
      cross.position.set(0, r * (gH / 5), 0);
      group.add(cross);
    }

    // Vertical bars
    for (let b = 0; b < barCount; b++) {
      const bx = -gW / 2 + (b + 0.5) * (gW / barCount);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, gH, 8), mats.chrome);
      bar.position.set(bx, gH / 2, 0);
      group.add(bar);
    }

    // Roller wheel at bottom of gate panel
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), mats.chrome);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-gW / 2 + 0.2, 0.06, 0);
    group.add(wheel);

  } else if (item.type === 'GATE_AUTOMATIC_LARGE') {
    // Automatic Gate (4.0m) – Two motorized aluminum slatted leaves + concrete pillars
    const gW = item.bimData?.width || 4.0;
    const leafW = gW / 2;
    const gH = 2.1;
    const slatCount = 6;
    const slatHeight = gH / slatCount;

    // Two reinforced concrete pillars
    [-gW / 2 - 0.22, gW / 2 + 0.22].forEach((px, pi) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, gH + 0.8, 0.36), mats.ceramic);
      pillar.position.set(px, (gH + 0.8) / 2, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), mats.ceramic);
      cap.position.set(px, gH + 0.8 + 0.06, 0);
      group.add(cap);
      // Intercom keypad on right pillar
      if (pi === 1) {
        const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.21, 0.06), mats.woodDark);
        keypad.position.set(px - 0.16, gH * 0.55, 0.2);
        group.add(keypad);
      }
    });

    // Two aluminum slatted panel leaves
    [-1, 1].forEach((side) => {
      const cx = side * leafW / 2;
      for (let r = 0; r < slatCount; r++) {
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(leafW - 0.08, slatHeight - 0.04, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 })
        );
        slat.position.set(cx, (r + 0.5) * slatHeight, 0);
        slat.castShadow = true;
        group.add(slat);
      }
      // Frame verticals
      [cx - leafW / 2 + 0.04, cx + leafW / 2 - 0.04].forEach((fx) => {
        const fv = new THREE.Mesh(new THREE.BoxGeometry(0.07, gH, 0.07), mats.chrome);
        fv.position.set(fx, gH / 2, 0);
        group.add(fv);
      });
      // Motor arm
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 10), mats.chrome);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(cx, gH + 0.06, 0.3);
      group.add(arm);
    });

    // LED status bar on top
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.05, 0.05), mats.chrome);
    ledBar.position.set(0, gH + 0.025, 0);
    group.add(ledBar);
    const gateLight = new THREE.PointLight(0x00e5ff, 0.5, 3.5);
    gateLight.position.set(0, gH + 0.2, 0.2);
    group.add(gateLight);

  } else {
    // Generic fallback furniture box
    const boxGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const boxMesh = new THREE.Mesh(boxGeo, mats.woodLight);
    boxMesh.position.set(0, 0.4, 0);
    group.add(boxMesh);
  }

  group.position.set(item.x, 0, -item.y);
  group.rotation.y = (item.rotation || 0) * (Math.PI / 180);

  const bimMetadata: BimMetadata = {
    bimType: 'IfcFurnishingElement',
    itemType: item.type,
    material: item.bimData?.material || 'Standard',
    cost: item.bimData?.cost || 300,
    ...(item.bimData || {})
  };

  group.userData = bimMetadata;
  group.traverse((child) => {
    child.userData = { ...bimMetadata };
  });

  return group;
}

export type GroundTerrainType = 'earth' | 'grass' | 'concrete' | 'asphalt' | 'tiles' | 'wood' | 'greybox';

export const GROUND_TERRAIN_CONFIGS: Record<
  GroundTerrainType,
  { label: string; color: number; roughness: number; metalness: number; textureType?: 'grass' | 'tile' | 'wood' | 'brick' | 'greybox' }
> = {
  earth: { label: 'Terreno: Terra / Solo Marrom', color: 0x6e4e37, roughness: 0.85, metalness: 0.0 },
  grass: { label: 'Terreno: Grama / Jardim', color: 0x3d7e43, roughness: 0.9, metalness: 0.0, textureType: 'grass' },
  concrete: { label: 'Terreno: Cimento / Calçada', color: 0x8c8c94, roughness: 0.7, metalness: 0.1 },
  asphalt: { label: 'Terreno: Asfalto / Vaga', color: 0x38383c, roughness: 0.8, metalness: 0.2 },
  tiles: { label: 'Terreno: Piso Cerâmico', color: 0xdededc, roughness: 0.3, metalness: 0.1, textureType: 'tile' },
  wood: { label: 'Terreno: Deck de Madeira', color: 0x8a5a36, roughness: 0.6, metalness: 0.0, textureType: 'wood' },
  greybox: { label: 'Prototipagem: Greybox / Grid Games', color: 0x71717a, roughness: 0.9, metalness: 0.0, textureType: 'greybox' }
};

/**
 * Builds full 3D Scene object containing Floor Planes, Miter-Joined Wall Geometries, Furniture, and Vegetation.
 */
export function build3DSceneObjects(
  chains: WallChain[],
  chainProperties: Record<number, { height: number; thickness: number }>,
  hostedObjs: HostedObject[],
  floors: FloorPolygon[],
  items: ItemObject[],
  wiresPipes: WireOrPipe[] = [],
  groundTerrain: GroundTerrainType = 'earth',
  roofs: RoofPolygon[] = []
): THREE.Group {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'WebCAD_Project_Root';

  const mats = createMaterialLibrary();

  // Helper function to calculate 1:1 real-world UV coordinates on 3D geometry faces
  const computeWallUVs = (geometry: THREE.BufferGeometry) => {
    geometry.computeBoundingBox();
    const posAttr = geometry.attributes.position;
    const normAttr = geometry.attributes.normal;
    if (!posAttr) return;
    const count = posAttr.count;
    const uvs = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);

      let nx = 0, ny = 0, nz = 0;
      if (normAttr) {
        nx = normAttr.getX(i);
        ny = normAttr.getY(i);
        nz = normAttr.getZ(i);
      }

      if (Math.abs(ny) > 0.5) {
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = z * 0.5;
      } else if (Math.abs(nx) > Math.abs(nz)) {
        uvs[i * 2] = z * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      } else {
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      }
    }

    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  };

  // 0. Build Base Ground Terrain Plane covering full grid
  let minX = -40, maxX = 40, minY = -40, maxY = 40;
  chains.forEach((chain) => {
    chain.forEach((pt) => {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    });
  });
  const groundWidth = Math.max(400, (maxX - minX) * 4);
  const groundHeight = Math.max(400, (maxY - minY) * 4);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  // 0. Build Base Ground Terrain Plane with Hole Cutouts for In-Ground Pools
  const groundShape = new THREE.Shape();
  const halfGW = groundWidth / 2;
  const halfGH = groundHeight / 2;
  groundShape.moveTo(-halfGW, -halfGH);
  groundShape.lineTo(halfGW, -halfGH);
  groundShape.lineTo(halfGW, halfGH);
  groundShape.lineTo(-halfGW, halfGH);
  groundShape.closePath();

  // Only cut out holes for in-ground pools (POOL_INGROUND_TILE) so natural landscape (river/beach) and elevated spa do not create rectangular cuts
  items.forEach((it) => {
    if (it.type === 'POOL_INGROUND_TILE' || it.type === 'POOL_RAISED_FIBER') {
      const pW = (it.bimData?.width || (it.type === 'POOL_INGROUND_TILE' ? 4.0 : 2.6));
      const pD = (it.bimData?.depth || (it.type === 'POOL_INGROUND_TILE' ? 8.0 : 5.0));

      const relX = it.x - centerX;
      const relY = it.y - centerY;

      const hole = new THREE.Path();
      const rad = ((it.rotation || 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const hw = pW / 2;
      const hd = pD / 2;

      const corners = [
        { x: -hw, y: -hd },
        { x: hw, y: -hd },
        { x: hw, y: hd },
        { x: -hw, y: hd }
      ].map((c) => ({
        x: relX + (c.x * cos - c.y * sin),
        y: relY + (c.x * sin + c.y * cos)
      }));

      hole.moveTo(corners[0].x, corners[0].y);
      hole.lineTo(corners[1].x, corners[1].y);
      hole.lineTo(corners[2].x, corners[2].y);
      hole.lineTo(corners[3].x, corners[3].y);
      hole.closePath();
      groundShape.holes.push(hole);
    }
  });

  const baseGroundGeo = new THREE.ShapeGeometry(groundShape);
  baseGroundGeo.rotateX(-Math.PI / 2);
  computeWallUVs(baseGroundGeo);

  const terrainConfig = GROUND_TERRAIN_CONFIGS[groundTerrain] || GROUND_TERRAIN_CONFIGS.earth;

  const baseGroundMat = new THREE.MeshStandardMaterial({
    color: terrainConfig.color,
    roughness: terrainConfig.roughness,
    metalness: terrainConfig.metalness,
    side: THREE.FrontSide
  });

  const baseGroundMesh = new THREE.Mesh(baseGroundGeo, baseGroundMat);
  baseGroundMesh.name = 'WebCAD_Base_Ground_Terrain';
  baseGroundMesh.position.set(centerX, -0.005, -centerY);
  baseGroundMesh.receiveShadow = true;

  if (terrainConfig.textureType) {
    const texSrc = generateProceduralTexture(terrainConfig.textureType);
    if (texSrc) {
      applyDynamicTexture(baseGroundMesh, texSrc, { repeatX: 24, repeatY: 24 });
    }
  }

  const groundBim: BimMetadata = {
    bimType: 'IfcSite',
    roomName: 'Terreno / Piso Base Geral',
    zone: 'service',
    material: terrainConfig.label,
    area: groundWidth * groundHeight
  };
  baseGroundMesh.userData = groundBim;
  rootGroup.add(baseGroundMesh);

  // 1. Build Floors (Slabs)
  floors.forEach((f, idx) => {
    const w = Math.abs(f.x2 - f.x1);
    const h = Math.abs(f.y2 - f.y1);
    const centerX = (f.x1 + f.x2) / 2;
    const centerY = (f.y1 + f.y2) / 2;

    const floorGeo = new THREE.BoxGeometry(w, 0.1, h);
    let floorMat = mats.floorWood;
    if (f.type === 'TILE') floorMat = mats.floorTile;
    else if (f.type === 'CONCRETE') floorMat = mats.floorConcrete;
    else if (f.type === 'MARBLE') floorMat = mats.floorMarble;
    else if (f.type === 'GRASS') floorMat = mats.floorGrass;

    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(centerX, -0.05, -centerY);
    floorMesh.receiveShadow = true;

    // Apply per-object custom texture if set on floor bimData
    if (f.bimData?.texture && f.bimData.texture !== 'default') {
      const texSrc = f.bimData.texture.startsWith('data:')
        ? f.bimData.texture
        : generateProceduralTexture(f.bimData.texture as any);
      if (texSrc) {
        applyDynamicTexture(floorMesh, texSrc, {
          repeatX: f.bimData.textureRepeatX || 4,
          repeatY: f.bimData.textureRepeatY || 4
        });
      }
    }

    const floorBim: BimMetadata = {
      bimType: 'IfcSlab',
      roomName: f.label || `Room ${idx + 1}`,
      zone: f.zone || 'social',
      material: f.type,
      cost: f.bimData?.cost || (f.type === 'TILE' ? 120 : 180),
      area: w * h
    };

    floorMesh.userData = floorBim;
    rootGroup.add(floorMesh);
  });

  // Helper function to extrude smooth continuous 3D wall ribbons (curved or straight)
  const createWallRibbonMesh = (
    p1: Point2D,
    p2: Point2D,
    arcCtrl: Point2D | null,
    thick: number,
    ta: number,
    tb: number,
    yBottom: number,
    yTop: number,
    material: THREE.Material
  ): THREE.Mesh | null => {
    const hSub = yTop - yBottom;
    if (hSub <= 0.001 || tb - ta <= 0.0001) return null;

    const numSteps = arcCtrl ? Math.max(8, Math.ceil(36 * (tb - ta))) : 2;
    const outerPoints: Point2D[] = [];
    const innerPoints: Point2D[] = [];

    const getPtAndNorm = (t: number) => {
      let pt: Point2D;
      let dx: number;
      let dy: number;

      if (arcCtrl) {
        pt = {
          x: (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * arcCtrl.x + t * t * p2.x,
          y: (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * arcCtrl.y + t * t * p2.y
        };
        dx = 2 * (1 - t) * (arcCtrl.x - p1.x) + 2 * t * (p2.x - arcCtrl.x);
        dy = 2 * (1 - t) * (arcCtrl.y - p1.y) + 2 * t * (p2.y - arcCtrl.y);
      } else {
        pt = {
          x: p1.x + (p2.x - p1.x) * t,
          y: p1.y + (p2.y - p1.y) * t
        };
        dx = p2.x - p1.x;
        dy = p2.y - p1.y;
      }

      let len = Math.hypot(dx, dy);
      if (len < 0.00001) {
        dx = p2.x - p1.x;
        dy = p2.y - p1.y;
        len = Math.hypot(dx, dy) || 1;
      }
      const nx = -dy / len;
      const ny = dx / len;
      return { pt, nx, ny };
    };

    for (let k = 0; k <= numSteps; k++) {
      const t = ta + (tb - ta) * (k / numSteps);
      const { pt, nx, ny } = getPtAndNorm(t);
      outerPoints.push({
        x: pt.x + (thick / 2) * nx,
        y: pt.y + (thick / 2) * ny
      });
      innerPoints.push({
        x: pt.x - (thick / 2) * nx,
        y: pt.y - (thick / 2) * ny
      });
    }

    const shape = new THREE.Shape();
    shape.moveTo(outerPoints[0].x, outerPoints[0].y);
    for (let k = 1; k < outerPoints.length; k++) {
      shape.lineTo(outerPoints[k].x, outerPoints[k].y);
    }
    for (let k = innerPoints.length - 1; k >= 0; k--) {
      shape.lineTo(innerPoints[k].x, innerPoints[k].y);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: hSub, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    if (yBottom !== 0) {
      geo.translate(0, yBottom, 0);
    }
    geo.computeVertexNormals();
    computeWallUVs(geo);

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // 3. Architectural EdgesGeometry Outline for crisp wall & room boundary definition
    try {
      const edgesGeo = new THREE.EdgesGeometry(geo, 25);
      const edgesMat = new THREE.LineBasicMaterial({ color: 0x27272a, linewidth: 1.5 });
      const outline = new THREE.LineSegments(edgesGeo, edgesMat);
      mesh.add(outline);
    } catch (e) {}

    return mesh;
  };

  // 2. Build Wall Chains with Solid Corner Joins & Smooth Continuous Curved Geometry
  chains.forEach((chain, cIdx) => {
    if (chain.length < 2) return;
    const props = chainProperties[cIdx] || { height: WALL_H, thickness: 0.2 };
    const height = props.height || WALL_H;
    const thick = props.thickness || 0.2;

    const wallTexture = (props as any).texture;
    let wallMat: THREE.Material = mats.whiteWall;
    if (wallTexture && wallTexture !== 'default') {
      wallMat = mats.whiteWall.clone();
      const texSrc = wallTexture.startsWith('data:')
        ? wallTexture
        : generateProceduralTexture(wallTexture as any);
      if (texSrc) {
        applyDynamicTexture(wallMat, texSrc, { repeatX: 4, repeatY: 4 });
      }
    }

    for (let i = 0; i < chain.length - 1; i++) {
      const p1 = chain[i];
      const p2 = chain[i + 1];
      const arcCtrl = (p2 as any).arcControl || null;

      const segHosts = hostedObjs
        .filter((o) => o.chainIdx === cIdx && o.segmentIdx === i)
        .sort((a, b) => a.t - b.t);

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const chordLen = Math.hypot(dx, dy);

      // Trim segment ends at corner intersections to prevent mesh overlap & Z-fighting
      const trimDist = thick * 0.45;
      const trimT = chordLen > 0 ? Math.min(0.35, trimDist / chordLen) : 0;
      const segStartT = i > 0 ? trimT : 0;
      const segEndT = i < chain.length - 2 ? 1 - trimT : 1;

      if (segHosts.length === 0) {
        // Full wall segment with no openings
        const wallMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, segStartT, segEndT, 0, height, wallMat);
        if (wallMesh) rootGroup.add(wallMesh);

        // Architectural Baseboard (Rodapé 10cm)
        const baseboardMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick + 0.024, segStartT, segEndT, 0, 0.10, mats.baseboard);
        if (baseboardMesh) rootGroup.add(baseboardMesh);
      } else {
        // Wall segment with hosted openings (doors, windows)
        let currT = segStartT;
        segHosts.forEach((host) => {
          let hostW = 0.9;
          if (host.type === 'DOOR') hostW = 0.9;
          else if (host.type === 'WINDOW') hostW = 1.2;
          else if (host.type === 'WINDOW_DOUBLE') hostW = 1.5;
          else if (host.type === 'WINDOW_LARGE') hostW = 2.0;
          else if (host.type === 'ARCH') hostW = 1.2;
          else if (host.type === 'GATE_SWING_SINGLE') hostW = host.width || host.bimData?.width || 1.2;
          else if (host.type === 'GATE_SWING_DOUBLE') hostW = host.width || host.bimData?.width || 2.4;
          else if (host.type === 'GATE_SLIDING_LARGE') hostW = host.width || host.bimData?.width || 3.0;
          else if (host.type === 'GATE_AUTOMATIC_LARGE') hostW = host.width || host.bimData?.width || 4.0;
          else if (host.type === 'OUTLET') hostW = 0.0;
          else hostW = host.width || 1.0;

          const tW = chordLen > 0 ? hostW / chordLen : 0.1;
          const tStart = Math.max(segStartT, host.t - tW / 2);
          const tEnd = Math.min(segEndT, host.t + tW / 2);

          // Solid wall section before opening
          if (tStart > currT) {
            const solidMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, currT, tStart, 0, height, wallMat);
            if (solidMesh) rootGroup.add(solidMesh);

            const baseboardMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick + 0.024, currT, tStart, 0, 0.10, mats.baseboard);
            if (baseboardMesh) rootGroup.add(baseboardMesh);
          }

          // Wall section at opening (header wall above, sill wall below for window)
          let headH = 2.1;
          if (host.type === 'DOOR') headH = 2.1;
          else if (host.type === 'WINDOW' || host.type === 'WINDOW_DOUBLE') headH = 2.1;
          else if (host.type === 'WINDOW_LARGE') headH = 2.0;
          else if (host.type === 'ARCH') headH = 2.3;
          else if (host.type === 'GATE_SWING_SINGLE') headH = host.height || 2.1;
          else if (host.type === 'GATE_SWING_DOUBLE') headH = host.height || 2.1;
          else if (host.type === 'GATE_SLIDING_LARGE') headH = host.height || 2.2;
          else if (host.type === 'GATE_AUTOMATIC_LARGE') headH = host.height || 2.4;
          else headH = host.height || 2.1;

          if (headH < height) {
            const headMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, tStart, tEnd, headH, height, wallMat);
            if (headMesh) rootGroup.add(headMesh);
          }
          if (host.type === 'WINDOW' || host.type === 'WINDOW_DOUBLE' || host.type === 'WINDOW_LARGE') {
            const sillH = host.type === 'WINDOW_LARGE' ? 0.2 : 0.9;
            const sillMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, tStart, tEnd, 0, sillH, wallMat);
            if (sillMesh) rootGroup.add(sillMesh);

            const sillBaseboard = createWallRibbonMesh(p1, p2, arcCtrl, thick + 0.024, tStart, tEnd, 0, 0.10, mats.baseboard);
            if (sillBaseboard) rootGroup.add(sillBaseboard);
          }

          currT = Math.max(currT, tEnd);
        });

        // Solid wall section after last opening
        if (currT < segEndT) {
          const endMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, currT, segEndT, 0, height, wallMat);
          if (endMesh) rootGroup.add(endMesh);

          const endBaseboard = createWallRibbonMesh(p1, p2, arcCtrl, thick + 0.024, currT, segEndT, 0, 0.10, mats.baseboard);
          if (endBaseboard) rootGroup.add(endBaseboard);
        }
      }
    }

    // Corner pillar joins quina-com-quina (Sharp 90° square architectural corners)
    chain.forEach((pt) => {
      const pillarGeo = new THREE.BoxGeometry(thick, height, thick);
      computeWallUVs(pillarGeo);
      const pillarMesh = new THREE.Mesh(pillarGeo, wallMat);
      pillarMesh.position.set(pt.x, height / 2, -pt.y);
      pillarMesh.castShadow = true;
      pillarMesh.receiveShadow = true;

      try {
        const edgesGeo = new THREE.EdgesGeometry(pillarGeo, 25);
        const edgesMat = new THREE.LineBasicMaterial({ color: 0x27272a, linewidth: 1.5 });
        const outline = new THREE.LineSegments(edgesGeo, edgesMat);
        pillarMesh.add(outline);
      } catch (e) {}

      rootGroup.add(pillarMesh);
    });
  });

  // 3. Build MEP Wires and Pipes
  wiresPipes.forEach((wp) => {
    if (wp.points.length < 2) return;
    const mat = wp.kind === 'WIRE' ? mats.wire : mats.pipe;
    const r = wp.kind === 'WIRE' ? 0.02 : 0.04;

    for (let i = 0; i < wp.points.length - 1; i++) {
      const p1 = wp.points[i];
      const p2 = wp.points[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.01) continue;

      const segGeo = new THREE.CylinderGeometry(r, r, len, 12);
      const segMesh = new THREE.Mesh(segGeo, mat);
      segMesh.position.set((p1.x + p2.x) / 2, wp.kind === 'WIRE' ? 2.4 : 0.5, -(p1.y + p2.y) / 2);
      segMesh.rotation.z = Math.atan2(dx, dy);
      rootGroup.add(segMesh);
    }
  });

  // 4. Build Furniture, Doors, Windows & Vegetation Items
  items.forEach((it) => {
    let itemGroup: THREE.Group;
    if (it.bimData?.glbModelUrl) {
      itemGroup = new THREE.Group();
      itemGroup.position.set(it.x, 0, -it.y);
      itemGroup.rotation.y = -((it.rotation || 0) * Math.PI) / 180;
      loadExternalGLTFModel(it.bimData.glbModelUrl, itemGroup).catch((err) =>
        console.warn('Erro ao carregar modelo GLB customizado:', err)
      );
    } else if (it.type === 'TREE' || it.type === 'FLOWER') {
      itemGroup = buildVegetationMesh(it, mats);
    } else {
      itemGroup = buildFurnitureMesh(it, mats);
    }

    if (
      it.bimData?.texture &&
      it.bimData.texture !== 'default' &&
      !it.bimData?.glbModelUrl &&
      !it.type.startsWith('POOL') &&
      it.type !== 'RIVER_STREAM' &&
      it.type !== 'OCEAN_BEACH'
    ) {
      const texSrc = it.bimData.texture.startsWith('data:')
        ? it.bimData.texture
        : generateProceduralTexture(it.bimData.texture as any);
      if (texSrc) {
        applyDynamicTexture(itemGroup, texSrc, {
          repeatX: it.bimData.textureRepeatX || 4,
          repeatY: it.bimData.textureRepeatY || 4
        });
      }
    }

    rootGroup.add(itemGroup);
  });

  // 5. Build Hosted Objects (Doors, Windows, Arches, Outlets) on Walls
  hostedObjs.forEach((host) => {
    const chain = chains[host.chainIdx];
    if (!chain || !chain[host.segmentIdx] || !chain[host.segmentIdx + 1]) return;
    const p1 = chain[host.segmentIdx];
    const p2 = chain[host.segmentIdx + 1];

    let hx = p1.x + (p2.x - p1.x) * host.t;
    let hy = p1.y + (p2.y - p1.y) * host.t;
    let wallAngle = Math.atan2(-(p2.y - p1.y), p2.x - p1.x);

    if ((p2 as any).arcControl) {
      const ctrl = (p2 as any).arcControl;
      const t = host.t;
      hx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
      hy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
      const dx = 2 * (1 - t) * (ctrl.x - p1.x) + 2 * t * (p2.x - ctrl.x);
      const dy = 2 * (1 - t) * (ctrl.y - p1.y) + 2 * t * (p2.y - ctrl.y);
      wallAngle = Math.atan2(-dy, dx);
    }

    let hostMesh: THREE.Group;
    if (host.bimData?.glbModelUrl) {
      hostMesh = new THREE.Group();
      hostMesh.position.set(hx, 0, -hy);
      hostMesh.rotation.y = wallAngle;
      loadExternalGLTFModel(host.bimData.glbModelUrl, hostMesh).catch((err) =>
        console.warn('Erro ao carregar esquadria GLB customizada:', err)
      );
    } else {
      const hostItem: ItemObject = {
        id: host.id,
        type: host.type as ItemObject['type'],
        x: hx,
        y: hy,
        rotation: wallAngle * (180 / Math.PI),
        bimData: {
          width: host.width,
          height: host.height,
          ...(host.bimData || {})
        }
      };
      hostMesh = buildFurnitureMesh(hostItem, mats);
    }

    rootGroup.add(hostMesh);
  });

  // 6. Build Roofs (Multi-modelos 3D: Caixote/Platibanda, 4 Águas, 2 Águas, 1 Água, Mansarda, Vidro)
  const roofCeramicMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.65,
    metalness: 0.05
  });

  const platibandaMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f5,
    roughness: 0.85,
    metalness: 0.02
  });

  const flatRoofMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.9,
    metalness: 0.05
  });

  const glassRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.94,
    opacity: 1,
    transparent: true,
    roughness: 0.05,
    ior: 1.5,
    reflectivity: 0.9
  });

  const metalFrameMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.25,
    metalness: 0.85
  });

  if (roofs && roofs.length > 0) {
    roofs.forEach((rf) => {
      const width = Math.abs(rf.x2 - rf.x1);
      const depth = Math.abs(rf.y2 - rf.y1);
      if (width < 0.1 || depth < 0.1) return;

      const centerX = (rf.x1 + rf.x2) / 2;
      const centerY = (rf.y1 + rf.y2) / 2;
      const rType = rf.roofType || 'HIPPED';

      const roofGroup = new THREE.Group();
      roofGroup.name = 'WebCAD_Roof_Mesh';
      roofGroup.position.set(centerX, 2.8, -centerY);

      if (rType === 'CAIXOTE') {
        // Modelo Caixote / Platibanda Moderna: 4 muretas verticais perimetrais com pingadeira e laje interna oculta
        const parapetH = 0.65;
        const wallThick = 0.18;
        const totalW = width + wallThick * 2;
        const totalD = depth + wallThick * 2;

        // Parede Frontal da Platibanda
        const frontWall = new THREE.Mesh(new THREE.BoxGeometry(totalW, parapetH, wallThick), platibandaMat);
        frontWall.position.set(0, parapetH / 2, -depth / 2 - wallThick / 2);
        frontWall.castShadow = true;
        frontWall.receiveShadow = true;
        roofGroup.add(frontWall);

        // Parede Traseira da Platibanda
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(totalW, parapetH, wallThick), platibandaMat);
        backWall.position.set(0, parapetH / 2, depth / 2 + wallThick / 2);
        backWall.castShadow = true;
        backWall.receiveShadow = true;
        roofGroup.add(backWall);

        // Parede Esquerda da Platibanda
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, parapetH, depth), platibandaMat);
        leftWall.position.set(-width / 2 - wallThick / 2, parapetH / 2, 0);
        leftWall.castShadow = true;
        leftWall.receiveShadow = true;
        roofGroup.add(leftWall);

        // Parede Direita da Platibanda
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, parapetH, depth), platibandaMat);
        rightWall.position.set(width / 2 + wallThick / 2, parapetH / 2, 0);
        rightWall.castShadow = true;
        rightWall.receiveShadow = true;
        roofGroup.add(rightWall);

        // Laje / Telha Interna Embutida Rebaixada com Caimento
        const innerSlab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, depth), flatRoofMat);
        innerSlab.position.set(0, 0.1, 0);
        innerSlab.rotation.x = 0.03; // Leve caimento de água pluvial oculta
        innerSlab.receiveShadow = true;
        roofGroup.add(innerSlab);

        // Pingadeira / Capping Metálico Superior
        const capMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.3, metalness: 0.8 });
        const capTop = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.05, 0.03, wallThick + 0.04), capMat);
        capTop.position.set(0, parapetH + 0.015, -depth / 2 - wallThick / 2);
        roofGroup.add(capTop);
      } else if (rType === 'GABLE') {
        // Telhado 2 Águas
        const roofHeight = Math.max(0.9, Math.min(width, depth) * 0.38);
        const roofGeo = buildGableRoofGeometry(width, depth, roofHeight);
        const roofMesh = new THREE.Mesh(roofGeo, roofCeramicMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);
      } else if (rType === 'SHED') {
        // Telhado 1 Água (Meia-Água)
        const roofHeight = Math.max(0.7, Math.min(width, depth) * 0.28);
        const roofGeo = buildShedRoofGeometry(width, depth, roofHeight);
        const roofMesh = new THREE.Mesh(roofGeo, roofCeramicMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);
      } else if (rType === 'GLASS') {
        // Cobertura de Vidro & Pergolado
        const glassGeo = new THREE.BoxGeometry(width + 0.2, 0.04, depth + 0.2);
        const glassMesh = new THREE.Mesh(glassGeo, glassRoofMat);
        glassMesh.position.set(0, 0.2, 0);
        roofGroup.add(glassMesh);

        // Perfis metálicos estruturais (vigas longitudinais e transversais)
        const numBeams = Math.max(3, Math.round(width / 1.0));
        for (let b = 0; b <= numBeams; b++) {
          const bx = -width / 2 + (width / numBeams) * b;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, depth + 0.2), metalFrameMat);
          beam.position.set(bx, 0.1, 0);
          beam.castShadow = true;
          roofGroup.add(beam);
        }
      } else if (rType === 'MANSARD') {
        // Telhado Mansarda Clássico
        const roofHeight = Math.max(1.1, Math.min(width, depth) * 0.45);
        const roofGeo = buildMansardRoofGeometry(width, depth, roofHeight);
        const roofMesh = new THREE.Mesh(roofGeo, roofCeramicMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);
      } else {
        // Default: HIPPED (Telhado 4 Águas Colonial)
        const roofHeight = Math.max(0.8, Math.min(width, depth) * 0.35);
        const roofGeo = buildHippedRoofGeometry(width, depth, roofHeight);
        const roofMesh = new THREE.Mesh(roofGeo, roofCeramicMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        roofGroup.add(roofMesh);
      }

      rootGroup.add(roofGroup);
    });
  }

  return rootGroup;
}

/**
 * Helper to build 3D Hipped Roof Geometry (Telhado 4 Águas com Cumeeira e Beiral de 40cm)
 */
function buildHippedRoofGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const overhang = 0.4;
  const w = width + overhang * 2;
  const d = depth + overhang * 2;
  const halfW = w / 2;
  const halfD = d / 2;

  let ridgeHalfLen = 0;
  let isXLonger = true;

  if (w >= d) {
    ridgeHalfLen = (w - d) / 2;
    isXLonger = true;
  } else {
    ridgeHalfLen = (d - w) / 2;
    isXLonger = false;
  }

  let r1: [number, number, number];
  let r2: [number, number, number];

  if (isXLonger) {
    r1 = [-ridgeHalfLen, height, 0];
    r2 = [ridgeHalfLen, height, 0];
  } else {
    r1 = [0, height, -ridgeHalfLen];
    r2 = [0, height, ridgeHalfLen];
  }

  const v0 = [-halfW, 0, -halfD];
  const v1 = [halfW, 0, -halfD];
  const v2 = [halfW, 0, halfD];
  const v3 = [-halfW, 0, halfD];

  const triangles: number[] = [];

  if (isXLonger) {
    triangles.push(...v0, ...r1, ...v1);
    triangles.push(...v1, ...r1, ...r2);
    triangles.push(...v1, ...r2, ...v2);
    triangles.push(...v2, ...r2, ...v3);
    triangles.push(...v3, ...r2, ...r1);
    triangles.push(...v3, ...r1, ...v0);
    triangles.push(...v0, ...v1, ...v2);
    triangles.push(...v0, ...v2, ...v3);
  } else {
    triangles.push(...v0, ...r1, ...v1);
    triangles.push(...v1, ...r1, ...r2);
    triangles.push(...v1, ...r2, ...v2);
    triangles.push(...v2, ...r2, ...v3);
    triangles.push(...v3, ...r2, ...r1);
    triangles.push(...v3, ...r1, ...v0);
    triangles.push(...v0, ...v1, ...v2);
    triangles.push(...v0, ...v2, ...v3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Helper to build 3D Gable Roof Geometry (Telhado 2 Águas com Oitões)
 */
function buildGableRoofGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const overhang = 0.4;
  const w = width + overhang * 2;
  const d = depth + overhang * 2;
  const halfW = w / 2;
  const halfD = d / 2;

  const r1: [number, number, number] = [-halfW, height, 0];
  const r2: [number, number, number] = [halfW, height, 0];

  const v0 = [-halfW, 0, -halfD];
  const v1 = [halfW, 0, -halfD];
  const v2 = [halfW, 0, halfD];
  const v3 = [-halfW, 0, halfD];

  const triangles: number[] = [
    // Front Slope
    ...v0, ...r1, ...v1,
    ...v1, ...r1, ...r2,
    // Back Slope
    ...v2, ...r2, ...v3,
    ...v3, ...r2, ...r1,
    // Left Gable Triangle
    ...v3, ...r1, ...v0,
    // Right Gable Triangle
    ...v1, ...r2, ...v2,
    // Base
    ...v0, ...v1, ...v2,
    ...v0, ...v2, ...v3
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Helper to build 3D Shed Roof Geometry (Telhado 1 Água / Meia-Água)
 */
function buildShedRoofGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const overhang = 0.4;
  const w = width + overhang * 2;
  const d = depth + overhang * 2;
  const halfW = w / 2;
  const halfD = d / 2;

  const r0: [number, number, number] = [-halfW, height, -halfD];
  const r1: [number, number, number] = [halfW, height, -halfD];

  const v0 = [-halfW, 0, halfD];
  const v1 = [halfW, 0, halfD];

  const triangles: number[] = [
    // Main Slope
    ...v0, ...r0, ...v1,
    ...v1, ...r0, ...r1,
    // Back Wall
    ...r0, ...[-halfW, 0, -halfD], ...r1,
    ...r1, ...[-halfW, 0, -halfD], ...[halfW, 0, -halfD],
    // Left Wedge
    ...[-halfW, 0, -halfD], ...r0, ...v0,
    // Right Wedge
    ...v1, ...r1, ...[halfW, 0, -halfD],
    // Base
    ...[-halfW, 0, -halfD], ...[halfW, 0, -halfD], ...v1,
    ...[-halfW, 0, -halfD], ...v1, ...v0
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Helper to build 3D Mansard Roof Geometry (Telhado Mansarda)
 */
function buildMansardRoofGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const overhang = 0.3;
  const w = width + overhang * 2;
  const d = depth + overhang * 2;
  const halfW = w / 2;
  const halfD = d / 2;
  const curbH = height * 0.75;
  const curbW = halfW * 0.65;
  const curbD = halfD * 0.65;

  const v0 = [-halfW, 0, -halfD];
  const v1 = [halfW, 0, -halfD];
  const v2 = [halfW, 0, halfD];
  const v3 = [-halfW, 0, halfD];

  const c0: [number, number, number] = [-curbW, curbH, -curbD];
  const c1: [number, number, number] = [curbW, curbH, -curbD];
  const c2: [number, number, number] = [curbW, curbH, curbD];
  const c3: [number, number, number] = [-curbW, curbH, curbD];

  const t0: [number, number, number] = [0, height, 0];

  const triangles: number[] = [
    // Lower Curb Slopes
    ...v0, ...c0, ...v1,
    ...v1, ...c0, ...c1,
    ...v1, ...c1, ...v2,
    ...v2, ...c1, ...c2,
    ...v2, ...c2, ...v3,
    ...v3, ...c2, ...c3,
    ...v3, ...c3, ...v0,
    ...v0, ...c3, ...c0,
    // Upper Peak Slopes
    ...c0, ...t0, ...c1,
    ...c1, ...t0, ...c2,
    ...c2, ...t0, ...c3,
    ...c3, ...t0, ...c0,
    // Base
    ...v0, ...v1, ...v2,
    ...v0, ...v2, ...v3
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export interface LoadedGLTFResult {
  group: THREE.Group;
  size: { width: number; height: number; depth: number };
  boundingBox: THREE.Box3;
}

/**
 * 1. Importação de Modelos 3D externos (.glb / .gltf com suporte DRACO)
 * Loads an external 3D GLTF/GLB model file or URL and integrates it into Three.js scene.
 */
export async function loadExternalGLTFModel(
  fileOrUrl: File | ArrayBuffer | string,
  targetContainer?: THREE.Scene | THREE.Group,
  options: { scale?: number; position?: THREE.Vector3 } = {}
): Promise<LoadedGLTFResult> {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getDracoLoader());

  let arrayBuffer: ArrayBuffer;
  if (fileOrUrl instanceof File) {
    arrayBuffer = await fileOrUrl.arrayBuffer();
  } else if (fileOrUrl instanceof ArrayBuffer) {
    arrayBuffer = fileOrUrl;
  } else {
    // String URL or Data URL
    return new Promise((resolve, reject) => {
      loader.load(
        fileOrUrl,
        (gltf) => {
          const modelGroup = gltf.scene;
          const res = processAndCenterLoadedGLTF(modelGroup, targetContainer, options);
          resolve(res);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  return new Promise((resolve, reject) => {
    loader.parse(
      arrayBuffer,
      '',
      (gltf) => {
        const modelGroup = gltf.scene;
        const res = processAndCenterLoadedGLTF(modelGroup, targetContainer, options);
        resolve(res);
      },
      (err) => reject(err)
    );
  });
}

function processAndCenterLoadedGLTF(
  modelGroup: THREE.Group,
  targetContainer?: THREE.Scene | THREE.Group,
  options: { scale?: number; position?: THREE.Vector3 } = {}
): LoadedGLTFResult {
  modelGroup.name = `ImportedGLTF_${Date.now()}`;

  // Enable shadows and sanitize PBR textures
  modelGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;

      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((mat) => {
        if (!mat) return;

        if ('map' in mat && mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.needsUpdate = true;
        }

        if ('emissiveMap' in mat && (mat as any).emissiveMap) {
          (mat as any).emissiveMap.colorSpace = THREE.SRGBColorSpace;
        }

        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          mat.roughness = Math.min(1.0, Math.max(0.05, mat.roughness ?? 0.7));
          mat.metalness = Math.min(1.0, Math.max(0.0, mat.metalness ?? 0.1));
          mat.envMapIntensity = 1.0;
        }
        mat.needsUpdate = true;
      });
    }
  });

  // Calculate Bounding Box and center at y = 0
  const bbox = new THREE.Box3().setFromObject(modelGroup);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  const center = new THREE.Vector3();
  bbox.getCenter(center);

  // Position base on ground plane
  modelGroup.position.x -= center.x;
  modelGroup.position.z -= center.z;
  modelGroup.position.y -= bbox.min.y;

  if (options.scale) {
    modelGroup.scale.setScalar(options.scale);
  }

  if (options.position) {
    modelGroup.position.add(options.position);
  }

  if (targetContainer) {
    targetContainer.add(modelGroup);
  }

  return {
    group: modelGroup,
    size: {
      width: parseFloat(size.x.toFixed(2)),
      height: parseFloat(size.y.toFixed(2)),
      depth: parseFloat(size.z.toFixed(2))
    },
    boundingBox: bbox
  };
}

/**
 * 2. Importação de Modelos 3D externos (.obj)
 * Loads an external Wavefront .OBJ 3D model file or string and integrates it into Three.js scene.
 */
export async function loadExternalOBJModel(
  fileOrUrl: File | ArrayBuffer | string,
  targetContainer?: THREE.Scene | THREE.Group,
  options: { scale?: number; position?: THREE.Vector3 } = {}
): Promise<LoadedGLTFResult> {
  const loader = new OBJLoader();

  let textContent: string;
  if (fileOrUrl instanceof File) {
    textContent = await fileOrUrl.text();
  } else if (fileOrUrl instanceof ArrayBuffer) {
    const decoder = new TextDecoder('utf-8');
    textContent = decoder.decode(fileOrUrl);
  } else {
    return new Promise((resolve, reject) => {
      loader.load(
        fileOrUrl,
        (objGroup) => {
          const res = processAndCenterLoadedOBJ(objGroup, targetContainer, options);
          resolve(res);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  const objGroup = loader.parse(textContent);
  return processAndCenterLoadedOBJ(objGroup, targetContainer, options);
}

function processAndCenterLoadedOBJ(
  objGroup: THREE.Group,
  targetContainer?: THREE.Scene | THREE.Group,
  options: { scale?: number; position?: THREE.Vector3 } = {}
): LoadedGLTFResult {
  objGroup.name = `ImportedOBJ_${Date.now()}`;

  // Process materials, default fallback material, and shadows
  objGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;

      if (!child.material || (Array.isArray(child.material) && child.material.length === 0)) {
        child.material = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.7, metalness: 0.1 });
      } else {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => {
          if (!mat || mat.type === 'MeshBasicMaterial') {
            mat = new THREE.MeshStandardMaterial({ color: (mat as any)?.color || 0xcccccc, roughness: 0.7 });
          }
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.roughness = Math.min(1.0, Math.max(0.05, mat.roughness ?? 0.7));
            mat.metalness = Math.min(1.0, Math.max(0.0, mat.metalness ?? 0.1));
          }
          mat.needsUpdate = true;
        });
      }
    }
  });

  // Calculate Bounding Box and center at y = 0
  const bbox = new THREE.Box3().setFromObject(objGroup);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  const center = new THREE.Vector3();
  bbox.getCenter(center);

  // Position base on ground plane
  objGroup.position.x -= center.x;
  objGroup.position.z -= center.z;
  objGroup.position.y -= bbox.min.y;

  if (options.scale) {
    objGroup.scale.setScalar(options.scale);
  }

  if (options.position) {
    objGroup.position.add(options.position);
  }

  if (targetContainer) {
    targetContainer.add(objGroup);
  }

  return {
    group: objGroup,
    size: {
      width: parseFloat(size.x.toFixed(2)),
      height: parseFloat(size.y.toFixed(2)),
      depth: parseFloat(size.z.toFixed(2))
    },
    boundingBox: bbox
  };
}

export interface DynamicTextureOptions {
  repeatX?: number;
  repeatY?: number;
  rotation?: number;
  roughness?: number;
  metalness?: number;
}

/**
 * 2. Aplicação Dinâmica de Texturas
 * Loads texture images (File or URL) and applies them dynamically to materials/meshes with UV repeating and needsUpdate=true.
 */
export async function applyDynamicTexture(
  target: THREE.Material | THREE.Mesh | THREE.Object3D | THREE.Material[],
  textureSource: string | File,
  options: DynamicTextureOptions = {}
): Promise<THREE.Texture> {
  const { repeatX = 4, repeatY = 4, rotation = 0, roughness, metalness } = options;

  let url = '';
  if (textureSource instanceof File) {
    url = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.readAsDataURL(textureSource);
    });
  } else {
    url = textureSource;
  }

  const textureLoader = new THREE.TextureLoader();
  const texture = await new Promise<THREE.Texture>((resolve, reject) => {
    textureLoader.load(
      url,
      (tex) => resolve(tex),
      undefined,
      (err) => reject(err)
    );
  });

  // Configure UV repeating & wrapping to avoid stretching
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  if (rotation) {
    texture.rotation = rotation;
  }
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  // Apply texture to target material(s) / mesh / group
  const applyToMaterial = (mat: THREE.Material) => {
    if ('map' in mat) {
      (mat as any).map = texture;
    }
    if ('color' in mat && (mat as any).color) {
      (mat as any).color.setHex(0xffffff); // Reset material base color to white so texture image renders brightly
    }
    if (roughness !== undefined && 'roughness' in mat) {
      (mat as any).roughness = roughness;
    }
    if (metalness !== undefined && 'metalness' in mat) {
      (mat as any).metalness = metalness;
    }
    mat.needsUpdate = true;
  };

  if (Array.isArray(target)) {
    target.forEach((m: THREE.Material) => applyToMaterial(m));
  } else if (target instanceof THREE.Material) {
    applyToMaterial(target);
  } else if (target instanceof THREE.Mesh) {
    if (Array.isArray(target.material)) {
      target.material = target.material.map((m: THREE.Material) => m.clone());
      target.material.forEach((m: THREE.Material) => applyToMaterial(m));
    } else if (target.material) {
      target.material = target.material.clone();
      applyToMaterial(target.material);
    }
  } else if (target instanceof THREE.Object3D) {
    target.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m: THREE.Material) => m.clone());
          child.material.forEach((m: THREE.Material) => applyToMaterial(m));
        } else if (child.material) {
          child.material = child.material.clone();
          applyToMaterial(child.material);
        }
      }
    });
  }

  return texture;
}

/**
 * Generates seamless procedural canvas texture data URLs for quick testing (Wood, Tile, Brick, Marble, Grass).
 */
export function generateProceduralTexture(
  type: 'wood' | 'tile' | 'brick' | 'marble' | 'grass' | 'greybox' | 'wall' | 'fabric' | 'concrete'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (type === 'wood') {
    // Photorealistic European Hardwood Planks with Woodgrain & Bevels
    ctx.fillStyle = '#9c704c';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    const numRows = 512 / plankH;
    for (let r = 0; r < numRows; r++) {
      const y = r * plankH;
      // Slight tone shift per plank
      const shade = (Math.sin(r * 2.3) * 12);
      ctx.fillStyle = `rgba(${Math.round(150 + shade)}, ${Math.round(105 + shade)}, ${Math.round(70 + shade)}, 0.35)`;
      ctx.fillRect(0, y, 512, plankH);

      // Fine organic grain lines
      for (let g = 0; g < 16; g++) {
        const gy = y + (g / 16) * plankH;
        ctx.strokeStyle = 'rgba(65, 42, 25, 0.18)';
        ctx.lineWidth = 1 + (g % 2);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(128, gy + (Math.sin(g + r) * 6), 384, gy - (Math.cos(g + r) * 5), 512, gy);
        ctx.stroke();
      }

      // Horizontal Bevel V-Groove
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();

      // Vertical plank seam
      const seamOffset = (r % 2 === 0 ? 180 : 360);
      ctx.beginPath();
      ctx.moveTo(seamOffset, y);
      ctx.lineTo(seamOffset, y + plankH);
      ctx.stroke();
    }
  } else if (type === 'tile') {
    // 80x80 Polished Porcelain Tiles with Subtle Veining & 2mm Grout
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle stone clouds
    for (let i = 0; i < 8; i++) {
      const radGrad = ctx.createRadialGradient(Math.random() * 512, Math.random() * 512, 10, 256, 256, 200);
      radGrad.addColorStop(0, 'rgba(226, 232, 240, 0.4)');
      radGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, 512, 512);
    }

    // Tile Grout Grid
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 0); ctx.lineTo(256, 512);
    ctx.moveTo(0, 256); ctx.lineTo(512, 256);
    ctx.stroke();

    // Tile Border Specular Highlight (Bevel simulation)
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeRect(258, 2, 252, 252);
    ctx.strokeRect(2, 258, 252, 252);
    ctx.strokeRect(258, 258, 252, 252);
  } else if (type === 'marble') {
    // Carrara White Marble with Organic Flowing Veins
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, 512, 512);

    const drawVein = (color: string, width: number, startX: number, startY: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(startX + 140, startY + 120, startX - 80, startY + 280, startX + 220, 512);
      ctx.stroke();
    };

    drawVein('rgba(148, 163, 184, 0.35)', 4, 80, 0);
    drawVein('rgba(100, 116, 139, 0.4)', 2, 85, 0);
    drawVein('rgba(217, 119, 6, 0.15)', 2, 280, 0); // Gold accent vein
    drawVein('rgba(148, 163, 184, 0.25)', 3, 360, 0);
  } else if (type === 'wall') {
    // Fine Satin Plaster Paint Texture (Micro-grain)
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, 512, 512);

    const imgData = ctx.getImageData(0, 0, 512, 512);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 8;
      data[i] = Math.min(255, Math.max(0, data[i] + noise));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (type === 'fabric') {
    // Woven Linen / Cotton Texture
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 4) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    for (let y = 0; y < 512; y += 4) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
  } else if (type === 'concrete') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(51, 65, 85, 0.15)' : 'rgba(241, 245, 249, 0.15)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else if (type === 'brick') {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.5;
    const rowH = 32;
    for (let y = 0; y <= 512; y += rowH) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      const offset = (y / rowH) % 2 === 0 ? 0 : 64;
      for (let x = offset; x <= 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rowH); ctx.stroke();
      }
    }
  } else if (type === 'grass') {
    ctx.fillStyle = '#1e5e22';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#2e7d32';
    for (let i = 0; i < 3000; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 3);
    }
  } else if (type === 'greybox') {
    ctx.fillStyle = '#71717a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#52525b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillRect(256, 256, 256, 256);
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, 512, 512);
  } else if (type === ('pool_tile' as any)) {
    // 2.5cm Glass Mosaic Pool Tesserae (Ladrilhos Pastilha Azul Piscina)
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 512);

    const tesseraSize = 32;
    const numTess = 512 / tesseraSize;
    for (let r = 0; r < numTess; r++) {
      for (let c = 0; c < numTess; c++) {
        const x = c * tesseraSize;
        const y = r * tesseraSize;

        // Gradient hue variation per tessera (cobalt, turquoise, sky blue, sapphire)
        const hueShift = (Math.sin(r * 12.3 + c * 7.7) + 1) * 0.5;
        const blueVal = Math.round(180 + hueShift * 60);
        const greenVal = Math.round(100 + hueShift * 75);
        ctx.fillStyle = `rgb(2, ${greenVal}, ${blueVal})`;
        ctx.fillRect(x + 1, y + 1, tesseraSize - 2, tesseraSize - 2);

        // Glass tessera top highlight reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(x + 1, y + 1, tesseraSize - 2, 4);
      }
    }

    // 1mm White Waterproof Grout Grid
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += tesseraSize) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  } else if (type === ('pool_water' as any)) {
    // Water Caustics & Wave Ripple Refraction Pattern
    ctx.fillStyle = '#00aaff';
    ctx.fillRect(0, 0, 512, 512);

    // Deep water glow gradient
    const centerGrad = ctx.createRadialGradient(256, 256, 20, 256, 256, 280);
    centerGrad.addColorStop(0, 'rgba(56, 189, 248, 0.95)');
    centerGrad.addColorStop(0.5, 'rgba(2, 132, 199, 0.9)');
    centerGrad.addColorStop(1, 'rgba(3, 105, 161, 0.98)');
    ctx.fillStyle = centerGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Caustic light webs (Raios de Sol Refratados na Água)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2.5;
    for (let w = 0; w < 16; w++) {
      ctx.beginPath();
      const sx = (w * 37) % 512;
      const sy = (w * 53) % 512;
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(
        (sx + 80) % 512,
        (sy + 40) % 512,
        (sx + 160) % 512,
        (sy - 30) % 512,
        (sx + 240) % 512,
        (sy + 60) % 512
      );
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/png');
}

/**
 * Generates a 360° texture with azure blue sky + clouds above horizon, and dark charcoal ground below floor grid.
 */
export function generateCloudSkyTexture(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Upper Sky Hemisphere (y: 0 -> 256): Azure Blue Sky with Clouds
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#0f3460'); // Deep Zenith Blue
  skyGrad.addColorStop(0.35, '#1e64b8'); // Azure Blue
  skyGrad.addColorStop(0.7, '#439be8'); // Sky Blue
  skyGrad.addColorStop(0.92, '#bce0fd'); // Soft Horizon Glow
  skyGrad.addColorStop(1.0, '#27272a'); // Horizon Line

  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 256);

  // 2. Lower Ground Hemisphere (y: 256 -> 512): Dark Charcoal Black Base Below Grid
  const groundGrad = ctx.createLinearGradient(0, 256, 0, 512);
  groundGrad.addColorStop(0.0, '#27272a');
  groundGrad.addColorStop(0.08, '#121215');
  groundGrad.addColorStop(1.0, '#09090b');

  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, 256, 1024, 256);

  // 3. Draw Soft Procedural Clouds on Upper Sky Hemisphere (y < 210)
  const drawCloudCluster = (cx: number, cy: number, rx: number, ry: number) => {
    const cloudGrad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    cloudGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.9)');
    cloudGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.65)');
    cloudGrad.addColorStop(0.85, 'rgba(235, 245, 255, 0.2)');
    cloudGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const cloudClusters = [
    { x: 150, y: 100, rx: 140, ry: 40 },
    { x: 240, y: 90, rx: 100, ry: 30 },
    { x: 450, y: 120, rx: 160, ry: 45 },
    { x: 560, y: 110, rx: 120, ry: 35 },
    { x: 780, y: 90, rx: 150, ry: 40 },
    { x: 880, y: 100, rx: 90, ry: 25 },
    { x: 300, y: 150, rx: 170, ry: 50 },
    { x: 680, y: 130, rx: 160, ry: 45 },
    { x: 940, y: 120, rx: 110, ry: 35 }
  ];

  cloudClusters.forEach((c) => {
    drawCloudCluster(c.x, c.y, c.rx, c.ry);
    drawCloudCluster(c.x + 40, c.y - 12, c.rx * 0.7, c.ry * 0.8);
    drawCloudCluster(c.x - 35, c.y + 10, c.rx * 0.85, c.ry * 0.75);
  });

  return canvas.toDataURL('image/png');
}
