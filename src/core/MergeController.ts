import * as THREE from "three";
import { HexGrid } from "../grid/HexGrid";
import { HexCell } from "../grid/HexCell";
import { HexStack } from "../blocks/HexStack";
import { gsap } from "gsap";

export class MergeController {
  private mergeSound: HTMLAudioElement;
  private destroySound: HTMLAudioElement;

  constructor(private grid: HexGrid) {
    this.mergeSound = new Audio("/assets/sounds/bubble-pop-406640.mp3");
    this.mergeSound.volume = 0.25;

    this.destroySound = new Audio("/assets/sounds/pop-423717.mp3");
    this.destroySound.volume = 0.35;
  }

  public tryMerge(startCell: HexCell): void {
    let didMerge = true;

    while (didMerge) {
      didMerge = false;

      const baseStack = startCell.stack;
      if (!baseStack) return;

      const baseColor = baseStack.getTopColor();
      if (baseColor == null) return;

      const neighbors = this.grid.getNeighborCells(startCell);

      for (const neighbor of neighbors) {
        if (!neighbor.stack) continue;

        const neighborStack = neighbor.stack;
        if (neighborStack.getTopColor() !== baseColor) continue;

        const extractedColors = neighborStack.extractTopMatching(baseColor);
        if (extractedColors.length === 0) continue;

        didMerge = true;

        extractedColors.forEach((color, index) => {
          const tempBlock = new HexStack([color]);
          this.grid.getGroup().add(tempBlock);

          const fromWorld = new THREE.Vector3();
          neighborStack.getWorldPosition(fromWorld);
          fromWorld.y += neighborStack.getTotalHeight() - 0.1;

          const fromLocal = fromWorld.clone();
          this.grid.getGroup().worldToLocal(fromLocal);
          tempBlock.position.copy(fromLocal);

          const toWorld = new THREE.Vector3();
          baseStack.getWorldPosition(toWorld);
          toWorld.y += baseStack.getTotalHeight();

          const delay = index * 0.05;

          this.animateMove(tempBlock, toWorld, delay, () => {
            this.playMergeSound();
            this.grid.getGroup().remove(tempBlock);
            baseStack.addBlocks([color]);

            this.checkDestroy(startCell);
          });
        });

        if (neighborStack.isEmpty()) {
          this.grid.getGroup().remove(neighborStack);
          neighbor.stack = null;
          neighbor.occupied = false;
        }
      }
    }
  }

  private checkDestroy(cell: HexCell): void {
    const stack = cell.stack;
    if (!stack) return;

    const topColor = stack.getTopColor();
    if (topColor == null) return;

    let count = 0;
    const colors = (stack as any).colors as number[];

    for (let i = colors.length - 1; i >= 0; i--) {
      if (colors[i] === topColor) count++;
      else break;
    }

    if (count < 10) return;

    this.animateDestroy(stack, count, () => {
      stack.extractTopMatching(topColor);

      if (stack.isEmpty()) {
        this.grid.getGroup().remove(stack);
        cell.stack = null;
        cell.occupied = false;
      }
    });
  }

  private animateDestroy(
    stack: HexStack,
    count: number,
    onComplete: () => void
  ): void {
    const meshes = (stack as any).meshes as THREE.Object3D[];
    const startIndex = meshes.length - count;

    this.destroySound.currentTime = 0;
    this.destroySound.play().catch(() => {});

    meshes
      .slice(startIndex)
      .reverse()
      .forEach((block, i) => {
        gsap.to(block.scale, {
          x: 0.01,
          y: 0.01,
          z: 0.01,
          duration: 0.15,
          delay: i * 0.06,
          ease: "power2.in"
        });

        gsap.to(block.position, {
          y: block.position.y - 0.12,
          duration: 0.22,
          delay: i * 0.06,
          ease: "power2.in"
        });
      });

    gsap.delayedCall(count * 0.06 + 0.25, onComplete);
  }

  private animateMove(
    from: THREE.Object3D,
    toWorldPos: THREE.Vector3,
    delay: number,
    onComplete: () => void
  ): void {
    const start = new THREE.Vector3();
    from.getWorldPosition(start);

    const end = toWorldPos.clone();

    const dir = new THREE.Vector3()
      .subVectors(end, start)
      .normalize();

    const arcHeight = 1.6;
    const forwardBias = 0.6;
    const duration = 0.5;

    const control = start.clone()
      .add(dir.multiplyScalar(forwardBias))
      .add(new THREE.Vector3(0, arcHeight, 0));

    const tObj = { t: 0 };

    gsap.to(tObj, {
      t: 1,
      delay,
      duration,
      ease: "power2.inOut",
      onUpdate: () => {
        const t = tObj.t;

        const p0 = start.clone().multiplyScalar((1 - t) * (1 - t));
        const p1 = control.clone().multiplyScalar(2 * (1 - t) * t);
        const p2 = end.clone().multiplyScalar(t * t);

        const worldPos = p0.add(p1).add(p2);
        from.parent?.worldToLocal(worldPos);
        from.position.copy(worldPos);
      },
      onComplete
    });
  }

  private playMergeSound(): void {
    this.mergeSound.currentTime = 0;
    this.mergeSound.play().catch(() => {});
  }
}