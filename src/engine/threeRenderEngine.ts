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
export function createMaterialLibrary() {
  return {
    whiteWall: new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.8 }),
    floorWood: new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.6 }),
    floorTile: new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.3 }),
    floorConcrete: new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.9 }),
    floorMarble: new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.1, metalness: 0.1 }),
    floorGrass: new THREE.MeshStandardMaterial({ color: 0x27ae60, roughness: 0.9 }),

    // Furniture materials
    ceramic: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.1 }),
    ceramicDark: new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.8 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.8 }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.7 }),
    fabricGrey: new THREE.MeshStandardMaterial({ color: 0x708090, roughness: 1.0 }),
    fabricDark: new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 1.0 }),
    mattress: new THREE.MeshStandardMaterial({ color: 0xfffff0, roughness: 0.9 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xbdc3c7, roughness: 0.1, metalness: 0.9 }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x3498db,
      transmission: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.8
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xe0f7fa,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.96,
      ior: 1.52,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    }),

    // Vegetation Materials
    trunkWood: new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.9 }),
    foliageGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 }),
    foliageLightGreen: new THREE.MeshStandardMaterial({ color: 0x66bb6a, roughness: 0.7 }),
    flowerPetal: new THREE.MeshStandardMaterial({ color: 0xe91e63, roughness: 0.5 }),
    flowerCenter: new THREE.MeshStandardMaterial({ color: 0xfbc02d, roughness: 0.5 }),
    potTerracotta: new THREE.MeshStandardMaterial({ color: 0xd84315, roughness: 0.8 }),

    // MEP Materials
    wire: new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.5 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x3498db, roughness: 0.5 })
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
    // 3D Door Frame & Hinged Leaf
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.1), mats.woodDark);
    frameL.position.set(-0.45, 1.05, 0);
    group.add(frameL);

    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.1), mats.woodDark);
    frameR.position.set(0.45, 1.05, 0);
    group.add(frameR);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.1), mats.woodDark);
    frameT.position.set(0, 2.1, 0);
    group.add(frameT);

    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.05, 0.04), mats.woodLight);
    leaf.position.set(0.44, 1.025, 0.2);
    leaf.rotation.y = 0.6; // Open angle
    group.add(leaf);
  } else if (item.type === 'WINDOW' || item.type === 'WINDOW_DOUBLE' || item.type === 'WINDOW_LARGE') {
    const wWidth = item.type === 'WINDOW_LARGE' ? 2.0 : item.type === 'WINDOW_DOUBLE' ? 1.5 : 1.2;
    const wHeight = item.type === 'WINDOW_LARGE' ? 1.8 : 1.2;
    const posY = item.type === 'WINDOW_LARGE' ? 1.1 : 1.45;
    const frameThick = 0.05;
    const frameDepth = 0.12;

    // 1. Hollow Outer Frame (Left, Right, Top, Bottom)
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameThick, wHeight, frameDepth), mats.woodDark);
    frameL.position.set(-wWidth / 2 + frameThick / 2, posY, 0);
    frameL.castShadow = true;
    group.add(frameL);

    const frameR = new THREE.Mesh(new THREE.BoxGeometry(frameThick, wHeight, frameDepth), mats.woodDark);
    frameR.position.set(wWidth / 2 - frameThick / 2, posY, 0);
    frameR.castShadow = true;
    group.add(frameR);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(wWidth, frameThick, frameDepth), mats.woodDark);
    frameT.position.set(0, posY + wHeight / 2 - frameThick / 2, 0);
    frameT.castShadow = true;
    group.add(frameT);

    const frameB = new THREE.Mesh(new THREE.BoxGeometry(wWidth, frameThick, frameDepth), mats.woodDark);
    frameB.position.set(0, posY - wHeight / 2 + frameThick / 2, 0);
    frameB.castShadow = true;
    group.add(frameB);

    // 2. Physical Glass Pane(s)
    const glassW = wWidth - frameThick * 2;
    const glassH = wHeight - frameThick * 2;

    if (item.type === 'WINDOW_DOUBLE') {
      const paneW = glassW / 2 - 0.01;
      const glassMesh1 = new THREE.Mesh(new THREE.BoxGeometry(paneW, glassH, 0.015), mats.glass);
      glassMesh1.position.set(-paneW / 2 - 0.005, posY, 0);
      group.add(glassMesh1);

      const glassMesh2 = new THREE.Mesh(new THREE.BoxGeometry(paneW, glassH, 0.015), mats.glass);
      glassMesh2.position.set(paneW / 2 + 0.005, posY, 0);
      group.add(glassMesh2);

      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.03, glassH, frameDepth * 0.8), mats.chrome);
      mullion.position.set(0, posY, 0);
      group.add(mullion);
    } else {
      const glassMesh = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, 0.015), mats.glass);
      glassMesh.position.set(0, posY, 0);
      group.add(glassMesh);
    }
  } else if (item.type === 'BED') {
    // Bed frame
    const frameGeo = new THREE.BoxGeometry(1.6, 0.3, 2.0);
    const frameMesh = new THREE.Mesh(frameGeo, mats.woodDark);
    frameMesh.position.set(0, 0.15, 0);
    group.add(frameMesh);

    // Mattress
    const matGeo = new THREE.BoxGeometry(1.5, 0.25, 1.9);
    const matMesh = new THREE.Mesh(matGeo, mats.mattress);
    matMesh.position.set(0, 0.4, 0);
    group.add(matMesh);

    // Headboard
    const headGeo = new THREE.BoxGeometry(1.6, 0.9, 0.1);
    const headMesh = new THREE.Mesh(headGeo, mats.woodDark);
    headMesh.position.set(0, 0.45, -0.95);
    group.add(headMesh);

    // Pillows
    const pillowGeo = new THREE.BoxGeometry(0.6, 0.12, 0.4);
    const p1 = new THREE.Mesh(pillowGeo, mats.fabricGrey);
    p1.position.set(-0.35, 0.55, -0.65);
    group.add(p1);

    const p2 = new THREE.Mesh(pillowGeo, mats.fabricGrey);
    p2.position.set(0.35, 0.55, -0.65);
    group.add(p2);
  } else if (item.type === 'SOFA') {
    // Base seat
    const baseGeo = new THREE.BoxGeometry(2.0, 0.3, 0.9);
    const baseMesh = new THREE.Mesh(baseGeo, mats.fabricDark);
    baseMesh.position.set(0, 0.15, 0);
    group.add(baseMesh);

    // Backrest
    const backGeo = new THREE.BoxGeometry(2.0, 0.5, 0.25);
    const backMesh = new THREE.Mesh(backGeo, mats.fabricDark);
    backMesh.position.set(0, 0.45, -0.325);
    group.add(backMesh);

    // Armrests
    const armGeo = new THREE.BoxGeometry(0.25, 0.45, 0.9);
    const armL = new THREE.Mesh(armGeo, mats.fabricDark);
    armL.position.set(-0.875, 0.375, 0);
    group.add(armL);
    const armR = new THREE.Mesh(armGeo, mats.fabricDark);
    armR.position.set(0.875, 0.375, 0);
    group.add(armR);
  } else if (item.type === 'TABLE') {
    // Top
    const topGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.04, 32);
    const topMesh = new THREE.Mesh(topGeo, mats.glass);
    topMesh.position.set(0, 0.75, 0);
    group.add(topMesh);

    // 4 Chrome Legs
    const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.73, 16);
    const pos = [
      [-0.35, 0.365, -0.35],
      [0.35, 0.365, -0.35],
      [-0.35, 0.365, 0.35],
      [0.35, 0.365, 0.35]
    ];
    pos.forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.chrome);
      leg.position.set(lx, ly, lz);
      group.add(leg);
    });
  } else if (item.type === 'TOILET') {
    // Ceramic Bowl
    const bowlGeo = new THREE.CylinderGeometry(0.2, 0.16, 0.4, 24);
    const bowlMesh = new THREE.Mesh(bowlGeo, mats.ceramic);
    bowlMesh.position.set(0, 0.2, 0.1);
    group.add(bowlMesh);

    // Water
    const waterGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16);
    const waterMesh = new THREE.Mesh(waterGeo, mats.water);
    waterMesh.position.set(0, 0.38, 0.1);
    group.add(waterMesh);

    // Tank
    const tankGeo = new THREE.BoxGeometry(0.42, 0.48, 0.22);
    const tankMesh = new THREE.Mesh(tankGeo, mats.ceramic);
    tankMesh.position.set(0, 0.45, -0.2);
    group.add(tankMesh);
  } else if (item.type === 'SHOWER') {
    // Glass enclosure box
    const glassGeoL = new THREE.BoxGeometry(0.02, 2.0, 0.9);
    const glassL = new THREE.Mesh(glassGeoL, mats.glass);
    glassL.position.set(-0.45, 1.0, 0);
    group.add(glassL);

    const glassGeoF = new THREE.BoxGeometry(0.9, 2.0, 0.02);
    const glassF = new THREE.Mesh(glassGeoF, mats.glass);
    glassF.position.set(0, 1.0, -0.45);
    group.add(glassF);

    // Chrome Shower Head
    const headGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.02, 24);
    const headMesh = new THREE.Mesh(headGeo, mats.chrome);
    headMesh.position.set(0, 2.0, 0);
    group.add(headMesh);
  } else if (item.type === 'STOVE') {
    // Stove Body
    const bodyGeo = new THREE.BoxGeometry(0.65, 0.85, 0.65);
    const bodyMesh = new THREE.Mesh(bodyGeo, mats.ceramic);
    bodyMesh.position.set(0, 0.425, 0);
    group.add(bodyMesh);

    // Oven Glass
    const glassGeo = new THREE.BoxGeometry(0.5, 0.35, 0.02);
    const glassMesh = new THREE.Mesh(glassGeo, mats.ceramicDark);
    glassMesh.position.set(0, 0.4, 0.33);
    group.add(glassMesh);

    // 4 Burners
    const burnerGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16);
    const bPos = [
      [-0.18, 0.86, -0.18],
      [0.18, 0.86, -0.18],
      [-0.18, 0.86, 0.18],
      [0.18, 0.86, 0.18]
    ];
    bPos.forEach(([bx, by, bz]) => {
      const burner = new THREE.Mesh(burnerGeo, mats.woodDark);
      burner.position.set(bx, by, bz);
      group.add(burner);
    });
  } else if (item.type === 'FRIDGE') {
    const fridgeGeo = new THREE.BoxGeometry(0.75, 1.85, 0.75);
    const fridgeMesh = new THREE.Mesh(fridgeGeo, mats.chrome);
    fridgeMesh.position.set(0, 0.925, 0);
    group.add(fridgeMesh);

    // Door handles
    const handleGeo = new THREE.BoxGeometry(0.03, 0.4, 0.04);
    const h1 = new THREE.Mesh(handleGeo, mats.ceramicDark);
    h1.position.set(-0.25, 1.2, 0.39);
    group.add(h1);
  } else if (item.type.includes('SINK')) {
    // Cabinet
    const cabGeo = new THREE.BoxGeometry(0.9, 0.85, 0.55);
    const cabMesh = new THREE.Mesh(cabGeo, mats.woodDark);
    cabMesh.position.set(0, 0.425, 0);
    group.add(cabMesh);

    // Ceramic Countertop & Basin
    const topGeo = new THREE.BoxGeometry(0.95, 0.05, 0.6);
    const topMesh = new THREE.Mesh(topGeo, mats.ceramic);
    topMesh.position.set(0, 0.875, 0);
    group.add(topMesh);

    // Faucet
    const faucetGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.25, 16);
    const faucetMesh = new THREE.Mesh(faucetGeo, mats.chrome);
    faucetMesh.position.set(0, 1.0, -0.18);
    group.add(faucetMesh);
  } else if (item.type === 'WARDROBE') {
    const wGeo = new THREE.BoxGeometry(1.8, 2.2, 0.6);
    const wMesh = new THREE.Mesh(wGeo, mats.woodLight);
    wMesh.position.set(0, 1.1, 0);
    group.add(wMesh);
  } else if (item.type === 'TV') {
    // Console table
    const consoleGeo = new THREE.BoxGeometry(1.6, 0.45, 0.45);
    const consoleMesh = new THREE.Mesh(consoleGeo, mats.woodDark);
    consoleMesh.position.set(0, 0.225, 0);
    group.add(consoleMesh);

    // TV Screen
    const tvGeo = new THREE.BoxGeometry(1.4, 0.8, 0.05);
    const tvMesh = new THREE.Mesh(tvGeo, mats.ceramicDark);
    tvMesh.position.set(0, 0.9, 0);
    group.add(tvMesh);
  } else if (item.type === 'LAMP') {
    // Ceiling Lamp Base
    const lampGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const lampMesh = new THREE.Mesh(lampGeo, mats.ceramic);
    lampMesh.position.set(0, WALL_H - 0.1, 0);
    group.add(lampMesh);

    const light = new THREE.PointLight(0xfffaed, 1.0, 6);
    light.position.set(0, WALL_H - 0.2, 0);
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

    const edges = new THREE.EdgesGeometry(triggerGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, linewidth: 2 });
    const wireframe = new THREE.LineSegments(edges, lineMat);
    wireframe.position.y = h / 2;
    group.add(wireframe);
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

  const baseGroundGeo = new THREE.PlaneGeometry(groundWidth, groundHeight, 32, 32);
  const terrainConfig = GROUND_TERRAIN_CONFIGS[groundTerrain] || GROUND_TERRAIN_CONFIGS.earth;

  const baseGroundMat = new THREE.MeshStandardMaterial({
    color: terrainConfig.color,
    roughness: terrainConfig.roughness,
    metalness: terrainConfig.metalness,
    side: THREE.FrontSide
  });

  const baseGroundMesh = new THREE.Mesh(baseGroundGeo, baseGroundMat);
  baseGroundMesh.name = 'WebCAD_Base_Ground_Terrain';
  baseGroundMesh.rotation.x = -Math.PI / 2;
  baseGroundMesh.position.set(centerX, -0.01, -centerY);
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

  // Helper function to calculate 1:1 real-world UV coordinates on 3D wall geometry faces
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
        // Top or bottom horizontal face
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = z * 0.5;
      } else if (Math.abs(nx) > Math.abs(nz)) {
        // Vertical face oriented along Z axis
        uvs[i * 2] = z * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      } else {
        // Vertical face oriented along X axis
        uvs[i * 2] = x * 0.5;
        uvs[i * 2 + 1] = y * 0.5;
      }
    }

    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  };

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
      } else {
        // Wall segment with hosted openings (doors, windows)
        let currT = segStartT;
        segHosts.forEach((host) => {
          const hostW = host.type === 'DOOR' ? 0.9 : host.type === 'WINDOW' ? 1.2 : 0.0;
          const tW = chordLen > 0 ? hostW / chordLen : 0.1;
          const tStart = Math.max(segStartT, host.t - tW / 2);
          const tEnd = Math.min(segEndT, host.t + tW / 2);

          // Solid wall section before opening
          if (tStart > currT) {
            const solidMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, currT, tStart, 0, height, wallMat);
            if (solidMesh) rootGroup.add(solidMesh);
          }

          // Wall section at opening (header wall above, sill wall below for window)
          const headH = host.type === 'DOOR' ? 2.1 : host.type === 'WINDOW' ? 2.1 : 0;
          if (headH < height) {
            const headMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, tStart, tEnd, headH, height, wallMat);
            if (headMesh) rootGroup.add(headMesh);
          }
          if (host.type === 'WINDOW') {
            const sillMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, tStart, tEnd, 0, 1.0, wallMat);
            if (sillMesh) rootGroup.add(sillMesh);
          }

          currT = Math.max(currT, tEnd);
        });

        // Solid wall section after last opening
        if (currT < segEndT) {
          const endMesh = createWallRibbonMesh(p1, p2, arcCtrl, thick, currT, segEndT, 0, height, wallMat);
          if (endMesh) rootGroup.add(endMesh);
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

    if (it.bimData?.texture && it.bimData.texture !== 'default' && !it.bimData?.glbModelUrl) {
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
        bimData: host.bimData
      };
      hostMesh = buildFurnitureMesh(hostItem, mats);
    }

    rootGroup.add(hostMesh);
  });

  // 6. Build Roofs (Coberturas 3D de 4 Águas com Cumeeira e Beiral)
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.65,
    metalness: 0.1
  });

  if (roofs && roofs.length > 0) {
    roofs.forEach((rf) => {
      const width = Math.abs(rf.x2 - rf.x1);
      const depth = Math.abs(rf.y2 - rf.y1);
      if (width < 0.1 || depth < 0.1) return;

      const centerX = (rf.x1 + rf.x2) / 2;
      const centerY = (rf.y1 + rf.y2) / 2;

      const roofHeight = Math.max(0.8, Math.min(width, depth) * 0.35);
      const roofGeo = buildHippedRoofGeometry(width, depth, roofHeight);

      const roofMesh = new THREE.Mesh(roofGeo, roofMat);
      roofMesh.position.set(centerX, 2.8, -centerY);
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;

      rootGroup.add(roofMesh);
    });
  } else {
    // Automatic Roof Fallback: Generate roof over full building footprint if floors or walls exist
    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;

    if (floors.length > 0) {
      floors.forEach((f) => {
        const fxMin = Math.min(f.x1, f.x2);
        const fxMax = Math.max(f.x1, f.x2);
        const fyMin = Math.min(f.y1, f.y2);
        const fyMax = Math.max(f.y1, f.y2);
        if (fxMin < bMinX) bMinX = fxMin;
        if (fxMax > bMaxX) bMaxX = fxMax;
        if (fyMin < bMinY) bMinY = fyMin;
        if (fyMax > bMaxY) bMaxY = fyMax;
      });
    } else if (chains.length > 0) {
      chains.forEach((ch) => {
        ch.forEach((pt) => {
          if (pt.x < bMinX) bMinX = pt.x;
          if (pt.x > bMaxX) bMaxX = pt.x;
          if (pt.y < bMinY) bMinY = pt.y;
          if (pt.y > bMaxY) bMaxY = pt.y;
        });
      });
    }

    if (bMinX < bMaxX && bMinY < bMaxY) {
      const width = bMaxX - bMinX;
      const depth = bMaxY - bMinY;

      if (width >= 2 && depth >= 2) {
        const centerX = (bMinX + bMaxX) / 2;
        const centerY = (bMinY + bMaxY) / 2;
        const roofHeight = Math.max(1.0, Math.min(width, depth) * 0.32);

        const roofGeo = buildHippedRoofGeometry(width, depth, roofHeight);
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.position.set(centerX, 2.8, -centerY);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;

        rootGroup.add(roofMesh);
      }
    }
  }

  return rootGroup;
}

/**
 * Helper to build 3D Hipped Roof Geometry (Telhado 4 Águas com Cumeeira e Beiral de 50cm)
 */
function buildHippedRoofGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const overhang = 0.5; // 50cm eave overhang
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
    // Face 1 (Front - z negative)
    triangles.push(...v0, ...r1, ...v1);
    triangles.push(...v1, ...r1, ...r2);
    // Face 2 (Right - x positive)
    triangles.push(...v1, ...r2, ...v2);
    // Face 3 (Back - z positive)
    triangles.push(...v2, ...r2, ...v3);
    triangles.push(...v3, ...r2, ...r1);
    // Face 4 (Left - x negative)
    triangles.push(...v3, ...r1, ...v0);
    // Bottom eave cap (y = 0)
    triangles.push(...v0, ...v1, ...v2);
    triangles.push(...v0, ...v2, ...v3);
  } else {
    // Face 1 (Front - z negative)
    triangles.push(...v0, ...r1, ...v1);
    // Face 2 (Right - x positive)
    triangles.push(...v1, ...r1, ...r2);
    triangles.push(...v1, ...r2, ...v2);
    // Face 3 (Back - z positive)
    triangles.push(...v2, ...r2, ...v3);
    // Face 4 (Left - x negative)
    triangles.push(...v3, ...r2, ...r1);
    triangles.push(...v3, ...r1, ...v0);
    // Bottom eave cap
    triangles.push(...v0, ...v1, ...v2);
    triangles.push(...v0, ...v2, ...v3);
  }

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
  type: 'wood' | 'tile' | 'brick' | 'marble' | 'grass' | 'greybox'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (type === 'wood') {
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 4;
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,40,30,0.15)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.moveTo(0, Math.random() * 512);
      ctx.quadraticCurveTo(256, Math.random() * 512, 512, Math.random() * 512);
      ctx.stroke();
    }
  } else if (type === 'tile') {
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#b0bec5';
    ctx.lineWidth = 6;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
  } else if (type === 'brick') {
    ctx.fillStyle = '#b71c1c';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#d7ccc8';
    ctx.lineWidth = 4;
    const rowH = 32;
    for (let y = 0; y <= 512; y += rowH) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      const offset = (y / rowH) % 2 === 0 ? 0 : 64;
      for (let x = offset; x <= 512; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rowH); ctx.stroke();
      }
    }
  } else if (type === 'marble') {
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(120, 144, 156, 0.4)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.random() * 512, 0);
      ctx.bezierCurveTo(Math.random() * 512, 170, Math.random() * 512, 340, Math.random() * 512, 512);
      ctx.stroke();
    }
  } else if (type === 'grass') {
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#43a047';
    for (let i = 0; i < 2000; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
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

    ctx.fillStyle = '#f4f4f5';
    ctx.font = 'bold 28px Fira Code, monospace';
    ctx.fillText('1m', 20, 48);
    ctx.fillText('BLOCKOUT', 20, 90);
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
