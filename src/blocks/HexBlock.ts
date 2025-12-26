import * as THREE from "three";

export class HexBlock extends THREE.Mesh {
  colorId: number;

  constructor(color: number, colorId: number) {
    const geometry = new THREE.CylinderGeometry(0.85, 0.85, 0.35, 6);

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.1,
    });

    super(geometry, material);

    this.colorId = colorId;
    this.rotation.y = Math.PI / 6;
    this.castShadow = true;
    this.receiveShadow = true;
  }
}