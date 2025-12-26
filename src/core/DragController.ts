import * as THREE from "three";
import { HexStack } from "../blocks/HexStack";
import { HexGrid } from "../grid/HexGrid";
import { BottomStackManager } from "./BottomStackManager";
import { MergeController } from "./MergeController";

const FLOAT_MARGIN = 0.6;

export class DragController {
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  private dragging: HexStack | null = null;
  private dragOffsetWorld = new THREE.Vector3();
  private dragY = 0;

  private mergeController: MergeController;
  private pickSound: HTMLAudioElement;
  private soundPlayed = false;

  constructor(
    private camera: THREE.Camera,
    private canvas: HTMLCanvasElement,
    private grid: HexGrid,
    private bottomStacks: BottomStackManager
  ) {
    this.mergeController = new MergeController(this.grid);

    this.pickSound = new Audio("/assets/sounds/pop-423717.mp3");
    this.pickSound.volume = 0.6;

    this.addEvents();
  }

  private addEvents(): void {
    this.canvas.addEventListener("pointerdown", this.onDown);
    window.addEventListener("pointermove", this.onMove);
    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("pointerleave", this.onUp);
  }

  private updatePointer(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onDown = (e: PointerEvent): void => {
    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(
      this.bottomStacks.getStacks(),
      true
    );
    if (!hits.length) return;

    let obj: THREE.Object3D | null = hits[0].object;
    while (obj && !(obj instanceof HexStack)) obj = obj.parent;
    if (!obj) return;

    if (!this.soundPlayed) {
      this.pickSound.currentTime = 0;
      this.pickSound.play().catch(() => {});
      this.soundPlayed = true;
    }

    this.dragging = obj;

    this.dragY = this.grid.getMaxStackTopY() + FLOAT_MARGIN;

    const hitWorld = hits[0].point.clone();
    const stackWorld = new THREE.Vector3();
    this.dragging.getWorldPosition(stackWorld);

    this.dragOffsetWorld.copy(stackWorld).sub(hitWorld);

    this.dragging.position.y = this.dragY;
  };

  private onMove = (e: PointerEvent): void => {
    if (!this.dragging) return;

    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const plane = new THREE.Plane(
      new THREE.Vector3(0, 1, 0),
      -this.grid.getCellTopY()
    );

    const hitWorld = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(plane, hitWorld)) return;

    hitWorld.add(this.dragOffsetWorld);
    hitWorld.y = this.dragY;

    const parent = this.dragging.parent!;
    parent.worldToLocal(hitWorld);

    this.dragging.position.copy(hitWorld);
  };

  private onUp = (): void => {
    if (!this.dragging) {
      this.soundPlayed = false;
      return;
    }

    const worldPos = new THREE.Vector3();
    this.dragging.getWorldPosition(worldPos);

    const cell = this.grid.getClosestFreeCell(worldPos);

    if (!cell) {
      this.bottomStacks.resetStack(this.dragging);
      this.dragging = null;
      this.soundPlayed = false;
      return;
    }

    const gridGroup = this.grid.getGroup();
    gridGroup.add(this.dragging);

    const cellWorld = cell.getWorldPosition();
    const snapWorld = new THREE.Vector3(
      cellWorld.x,
      this.grid.getCellTopY(),
      cellWorld.z
    );

    const snapLocal = snapWorld.clone();
    gridGroup.worldToLocal(snapLocal);
    this.dragging.position.copy(snapLocal);

    cell.occupied = true;
    cell.stack = this.dragging;

    this.bottomStacks.consumeStack(this.dragging);
    this.mergeController.tryMerge(cell);

    this.dragging = null;
    this.soundPlayed = false;
  };
}