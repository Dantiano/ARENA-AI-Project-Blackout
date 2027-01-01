import * as THREE from 'three';
import { buildOperatorFigure } from './models';

export interface BlockoutStats {
  heightMeters: number;
  meshes: number;
  triangles: number;
  vertices: number;
}

function countGeometry(geometry: THREE.BufferGeometry): Pick<BlockoutStats, 'triangles' | 'vertices'> {
  const position = geometry.getAttribute('position');
  const vertices = position?.count ?? 0;
  const triangles = geometry.index ? geometry.index.count / 3 : Math.max(0, (vertices || 0) / 3);
  return { triangles: Math.round(triangles), vertices };
}

export function getOperatorBlockoutStats(): BlockoutStats {
  const figure = buildOperatorFigure('specialist');
  let meshes = 0;
  let triangles = 0;
  let vertices = 0;
  const bounds = new THREE.Box3();

  figure.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    meshes += 1;
    const stats = countGeometry(object.geometry);
    triangles += stats.triangles;
    vertices += stats.vertices;
    object.updateWorldMatrix(true, false);
    bounds.expandByObject(object);
  });

  return {
    heightMeters: Number((bounds.max.y - bounds.min.y).toFixed(3)),
    meshes,
    triangles,
    vertices,
  };
}
