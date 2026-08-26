import * as THREE from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import {
  WallChain,
  HostedObject,
  FloorPolygon,
  ItemObject,
  WireOrPipe
} from '../lib/types';
import { build3DSceneObjects } from './threeRenderEngine';

export interface OBJExporterOptions {
  filename?: string;
}

/**
 * Converts WebCAD 3D scene elements into Wavefront .OBJ format and triggers browser download.
 */
export async function exportProjectToOBJ(
  chains: WallChain[],
  chainProperties: Record<number, { height: number; thickness: number }>,
  hostedObjs: HostedObject[],
  floors: FloorPolygon[],
  items: ItemObject[],
  wiresPipes: WireOrPipe[] = [],
  options: OBJExporterOptions = {}
): Promise<void> {
  const filename = options.filename || 'projeto.obj';

  // 1. Build complete 3D scene graph
  const projectRoot = build3DSceneObjects(
    chains,
    chainProperties,
    hostedObjs,
    floors,
    items,
    wiresPipes
  );

  const scene = new THREE.Scene();
  scene.add(projectRoot);

  // 2. Export 3D scene using Three.js OBJExporter
  const exporter = new OBJExporter();
  const objOutput = exporter.parse(scene);

  // 3. Trigger browser Blob file download
  const blob = new Blob([objOutput], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename.endsWith('.obj') ? filename : `${filename}.obj`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
