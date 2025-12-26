import * as THREE from "three";
import { HexStack } from "../blocks/HexStack";
import { COLORS } from "./Config";
import { gsap } from "gsap";

export class BottomStackManager {
  private group = new THREE.Group();
  private stacks: HexStack[] = [];
  private spawnSound: HTMLAudioElement;

  private readonly positions = [
    new THREE.Vector3(-2.4, 0, 6.5),
    new THREE.Vector3(0, 0, 6.5),
    new THREE.Vector3(2.4, 0, 6.5),
  ];

  constructor(parent: THREE.Object3D) {
    parent.add(this.group);

    this.spawnSound = new Audio("/assets/sounds/bubble-pop-06-351337.mp3");
    this.spawnSound.volume = 0.6;

    this.spawnStacksSequential();
  }

  private async spawnStacksSequential(): Promise<void> {
    this.clear();

    const slideOffset = 2.0;

    const palette = [
      COLORS.BLUE,
      COLORS.YELLOW,
      COLORS.PURPLE,
      COLORS.CYAN,
      COLORS.GREEN,
    ];

    const shuffled = [...palette].sort(() => Math.random() - 0.5);
    const forcedColor1 = shuffled[0];
    const forcedColor2 = shuffled[1];

    for (let i = 0; i < this.positions.length; i++) {
      const pos = this.positions[i];

      let stack: HexStack;

      if (i === 0) {
        stack = this.createPureStack(forcedColor1);
      } else if (i === 1) {
        stack = this.createPureStack(forcedColor2);
      } else {
        stack = this.createRandomStack();
      }

      stack.position.set(pos.x + slideOffset, pos.y, pos.z);

      this.group.add(stack);
      this.stacks.push(stack);

      gsap.to(stack.position, {
        x: pos.x,
        duration: 0.3,
        ease: "power2.out",
        onComplete: () => {
          this.playSpawnSound();
        },
      });

      await this.delay(350);
    }
  }

  private createPureStack(color: number): HexStack {
    const height = 2 + Math.floor(Math.random() * 4);
    return new HexStack(new Array(height).fill(color));
  }

  private createRandomStack(): HexStack {
    const colors = [
      COLORS.BLUE,
      COLORS.YELLOW,
      COLORS.PURPLE,
      COLORS.CYAN,
      COLORS.GREEN,
    ];

    const height = 2 + Math.floor(Math.random() * 4);
    const blocks: number[] = [];

    for (let i = 0; i < height; i++) {
      blocks.push(colors[Math.floor(Math.random() * colors.length)]);
    }

    return new HexStack(blocks);
  }

  private clear(): void {
    this.stacks.forEach((s) => this.group.remove(s));
    this.stacks = [];
  }

  public consumeStack(stack: HexStack): void {
    this.stacks = this.stacks.filter((s) => s !== stack);

    if (this.stacks.length === 0) {
      this.spawnStacksSequential();
    }
  }

  public resetStack(stack: HexStack): void {
    const index = this.stacks.indexOf(stack);
    if (index !== -1) {
      stack.position.copy(this.positions[index]);
    }
  }

  public getStacks(): HexStack[] {
    return this.stacks;
  }

  private playSpawnSound(): void {
    const sound = this.spawnSound.cloneNode(true) as HTMLAudioElement;
    sound.volume = this.spawnSound.volume;
    sound.play().catch(() => {});
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}