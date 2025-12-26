import * as THREE from "three";

export function hexToWorld(
  q: number,
  r: number,
  size: number
): THREE.Vector3 {
  const x = size * (3 / 2) * q;
  const z = size * Math.sqrt(3) * (r + q / 2);

  return new THREE.Vector3(x, 0, z);
}