import * as THREE from "three";
import { CONFIG, COLORS } from "../core/Config";
import { hexToWorld } from "../utils/HexMath";
import { HexCell } from "./HexCell";
import { HexStack } from "../blocks/HexStack";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export class HexGrid {
  private group = new THREE.Group();
  private cells: HexCell[] = [];

  private static gridModel: THREE.Object3D | null = null;
  private static loader = new GLTFLoader();

  constructor(parent: THREE.Object3D) {
    this.init(parent);
  }

  private async init(parent: THREE.Object3D): Promise<void> {
    await this.loadGridModel();
    this.createGrid();
    this.centerGrid();
    parent.add(this.group);
    this.placeInitialStacks();
  }

  private async loadGridModel(): Promise<void> {
    if (HexGrid.gridModel) return;

    const gltf = await HexGrid.loader.loadAsync(
      "/assets/models/NewHexaModel.glb"
    );

    HexGrid.gridModel = gltf.scene.children[0];
  }

  private createGrid(): void {
    if (!HexGrid.gridModel) return;

    for (let q = -CONFIG.GRID_RADIUS; q <= CONFIG.GRID_RADIUS; q++) {
      for (let r = -CONFIG.GRID_RADIUS; r <= CONFIG.GRID_RADIUS; r++) {
        const s = -q - r;
        if (Math.abs(s) > CONFIG.GRID_RADIUS) continue;

        const tile = HexGrid.gridModel.clone(true);

        tile.scale.set(0.95, 0.95, 0.58);
        tile.position.copy(hexToWorld(q, r, CONFIG.HEX_SIZE));

        tile.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = false;
            c.receiveShadow = true;
          }
        });

        this.group.add(tile);
        this.cells.push(new HexCell(tile, q, r));
      }
    }
  }

  private placeInitialStacks(): void {
    const positions = [
      { q: 0, r: 0 },
      { q: 0, r: -2 },
      { q: 0, r: 2 },
      { q: -2, r: 1 },
      { q: 1, r: 0 },
    ];

    const stackColors = [
      COLORS.BLUE,
      COLORS.BLUE,
      COLORS.YELLOW,
      COLORS.GREEN,
      COLORS.PURPLE,
    ];

    positions.forEach((pos, i) => {
      const cell = this.getCellByAxial(pos.q, pos.r);
      if (!cell) return;

      const stack = this.createPureStack(stackColors[i]);

      const cellWorld = cell.getWorldPosition();
      const stackWorld = new THREE.Vector3(
        cellWorld.x,
        this.getCellTopY(),
        cellWorld.z
      );

      this.group.worldToLocal(stackWorld);
      stack.position.copy(stackWorld);

      this.group.add(stack);

      cell.occupied = true;
      cell.stack = stack;
    });
  }

  private createPureStack(color: number): HexStack {
    const height = 3 + Math.floor(Math.random() * 2);
    return new HexStack(new Array(height).fill(color));
  }

  private centerGrid(): void {
    const box = new THREE.Box3().setFromObject(this.group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    this.group.position.sub(center);
  }

  public getClosestFreeCell(
    worldPos: THREE.Vector3,
    maxDistance = 1.2
  ): HexCell | null {
    let closest: HexCell | null = null;
    let minDist = Infinity;

    for (const cell of this.cells) {
      if (cell.occupied) continue;

      const cellPos = cell.getWorldPosition();
      const dx = cellPos.x - worldPos.x;
      const dz = cellPos.z - worldPos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < minDist && dist <= maxDistance) {
        minDist = dist;
        closest = cell;
      }
    }

    return closest;
  }

  public getCellByAxial(q: number, r: number): HexCell | null {
    return this.cells.find((c) => c.q === q && c.r === r) || null;
  }

  public getNeighborCells(cell: HexCell): HexCell[] {
    const dirs = [
      { dq: 1, dr: 0 },
      { dq: -1, dr: 0 },
      { dq: 0, dr: 1 },
      { dq: 0, dr: -1 },
      { dq: 1, dr: -1 },
      { dq: -1, dr: 1 },
    ];

    return dirs
      .map((d) => this.getCellByAxial(cell.q + d.dq, cell.r + d.dr))
      .filter(Boolean) as HexCell[];
  }

  public getCellTopY(): number {
    const pos = new THREE.Vector3();
    this.group.getWorldPosition(pos);
    return pos.y + 0.05;
  }

  public getMaxStackTopY(): number {
    let maxY = this.getCellTopY();

    for (const cell of this.cells) {
      if (!cell.occupied || !cell.stack) continue;

      const stackPos = new THREE.Vector3();
      cell.stack.getWorldPosition(stackPos);
      const topY = stackPos.y + cell.stack.getTotalHeight();

      if (topY > maxY) maxY = topY;
    }

    return maxY;
  }

  public getGroup(): THREE.Group {
    return this.group;
  }

  public getCells(): HexCell[] {
    return this.cells;
  }
}