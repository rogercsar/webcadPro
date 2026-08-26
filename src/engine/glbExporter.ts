import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { WallChain, HostedObject, FloorPolygon, ItemObject, WireOrPipe } from '../lib/types';
import { build3DSceneObjects } from './threeRenderEngine';

export interface ExportGLBOptions {
  filename?: string;
  binary?: boolean;
}

/**
 * 3D GLB Export via Three.js with Embedded BIM Metadata (GLTFExporter)
 * 
 * 1. Programmatically builds 3D scene from CAD data (walls, floors, furniture, vegetation).
 * 2. Injects semantic properties (bimType, roomName, zone, material, cost) into object/mesh userData.
 * 3. GLTFExporter natively converts mesh.userData into GLB "extras" JSON properties block.
 * 4. Triggers direct browser file download of binary .glb package (application/octet-stream).
 */
export function exportProjectToGLB(
  chains: WallChain[],
  chainProperties: Record<number, { height: number; thickness: number }>,
  hostedObjs: HostedObject[],
  floors: FloorPolygon[],
  items: ItemObject[],
  wiresPipes: WireOrPipe[] = [],
  options: ExportGLBOptions = {}
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      // 1. Create offscreen Three.js scene
      const scene = new THREE.Scene();
      scene.name = 'WebCADPro_BIM_Scene';

      // 2. Build 3D mesh hierarchy with embedded BIM userData
      const projectRoot = build3DSceneObjects(
        chains,
        chainProperties,
        hostedObjs,
        floors,
        items,
        wiresPipes
      );

      scene.add(projectRoot);

      // 3. Configure GLTFExporter
      const exporter = new GLTFExporter();
      const exportOptions = {
        trs: false,
        onlyVisible: true,
        binary: options.binary !== false, // Default true (.glb)
        embedImages: true,
        maxTextureSize: 4096
      };

      // 4. Parse scene and export binary GLB
      exporter.parse(
        scene,
        (gltf) => {
          let blob: Blob;
          if (gltf instanceof ArrayBuffer) {
            blob = new Blob([gltf], { type: 'application/octet-stream' });
          } else {
            const output = JSON.stringify(gltf, null, 2);
            blob = new Blob([output], { type: 'application/json' });
          }

          // Trigger direct browser file download
          const filename = options.filename || 'webcad_bim_model.glb';
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          resolve(blob);
        },
        (error) => {
          console.error('Error exporting 3D GLB model:', error);
          reject(error);
        },
        exportOptions
      );
    } catch (err) {
      console.error('GLB Export exception:', err);
      reject(err);
    }
  });
}
