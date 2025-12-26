import * as THREE from "three";
import { HexStack } from "../blocks/HexStack";

export class HexCell {
  public mesh: THREE.Object3D;
  public occupied = false;
  public stack: HexStack | null = null;
  public q: number;
  public r: number;

  constructor(mesh: THREE.Object3D, q: number, r: number) {
    this.mesh = mesh;
    this.q = q;
    this.r = r;
  }

  public getWorldPosition(): THREE.Vector3 {
    const v = new THREE.Vector3();
    this.mesh.getWorldPosition(v);
    return v;
  }
}