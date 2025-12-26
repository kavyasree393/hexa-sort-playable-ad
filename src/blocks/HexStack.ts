import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export class HexStack extends THREE.Group {
  private colors: number[] = [];
  private meshes: THREE.Object3D[] = [];

  private static baseModel: THREE.Object3D | null = null;
  private static modelHeight = 0;
  private static HEIGHT_SCALE = 0.58;

  private static loader = new GLTFLoader();

  constructor(colors: number[]) {
    super();
    this.colors = [...colors];

    if (HexStack.baseModel) {
      this.build();
    } else {
      this.loadModel().then(() => this.build());
    }
  }

  private async loadModel(): Promise<void> {
    if (HexStack.baseModel) return;

    const gltf = await HexStack.loader.loadAsync(
      "/assets/models/NewHexaModel.glb"
    );

    const model = gltf.scene.children[0];
    HexStack.baseModel = model;

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    HexStack.modelHeight = size.y;
  }

  private build(): void {
    for (const m of this.meshes) this.remove(m);
    this.meshes = [];

    if (!HexStack.baseModel) return;

    this.colors.forEach((color, i) => {
      const block = HexStack.baseModel!.clone(true);

      block.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;

          const baseColor = new THREE.Color(color);

          mesh.material = new THREE.MeshStandardMaterial({
            color: baseColor,
            roughness: 0.15,
            metalness: 0.05,
            emissive: baseColor,
            emissiveIntensity: 0.35
          });

          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });

      block.scale.set(0.95, 0.95, HexStack.HEIGHT_SCALE);

      const effectiveHeight = HexStack.modelHeight * HexStack.HEIGHT_SCALE;

      block.position.y = i * effectiveHeight + effectiveHeight / 2;

      this.meshes.push(block);
      this.add(block);
    });
  }

  public getTopColor(): number | null {
    return this.colors.length ? this.colors[this.colors.length - 1] : null;
  }

  public extractTopMatching(color: number): number[] {
    const extracted: number[] = [];

    while (this.colors.length && this.colors[this.colors.length - 1] === color) {
      extracted.push(this.colors.pop()!);
    }

    if (extracted.length) this.build();
    return extracted;
  }

  public addBlocks(colors: number[]): void {
    this.colors.push(...colors);
    this.build();
  }

  public isEmpty(): boolean {
    return this.colors.length === 0;
  }

  public getTotalHeight(): number {
    return this.colors.length * HexStack.modelHeight;
  }

  public getBlockCount(): number {
    return this.colors.length;
  }
}