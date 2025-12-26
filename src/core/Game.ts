import * as THREE from "three";
import { HexGrid } from "../grid/HexGrid";
import { BottomStackManager } from "../core/BottomStackManager";
import { DragController } from "../core/DragController";

export class Game {
  private scene!: THREE.Scene;
  private camera!: THREE.OrthographicCamera;
  private renderer!: THREE.WebGLRenderer;

  private worldRoot!: THREE.Group;
  private grid!: HexGrid;
  private bottomStacks!: BottomStackManager;
  private dragController!: DragController;

  constructor(private canvas: HTMLCanvasElement) {
    this.init();
  }

  private init(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf2f2f2);

    this.setupCamera();
    this.setupRenderer();
    this.setupLights();

    this.worldRoot = new THREE.Group();
    this.worldRoot.position.set(2, -0.5, 3);
    this.worldRoot.rotation.y = 0.8;
    this.scene.add(this.worldRoot);

    this.grid = new HexGrid(this.worldRoot);
    this.bottomStacks = new BottomStackManager(this.worldRoot);

    this.dragController = new DragController(
      this.camera,
      this.renderer.domElement,
      this.grid,
      this.bottomStacks
    );

    window.addEventListener("resize", this.onResize);
  }

  private setupCamera(): void {
    const aspect = window.innerWidth / window.innerHeight;
    const size = 7;

    this.camera = new THREE.OrthographicCamera(
      -size * aspect,
      size * aspect,
      size,
      -size,
      0.01,
      500
    );

    this.camera.position.set(6, 8, 6);
    this.camera.lookAt(0, -9, 0);
    this.camera.updateProjectionMatrix();
  }

  private setupRenderer(): void {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    });

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
  }

  private setupLights(): void {
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(6, 10, 4);
    keyLight.castShadow = true;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.1);
    fillLight.position.set(-6, 6, -4);
    this.scene.add(fillLight);

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);
  }

  private onResize = (): void => {
    const aspect = window.innerWidth / window.innerHeight;
    const size = 7;

    this.camera.left = -size * aspect;
    this.camera.right = size * aspect;
    this.camera.top = size;
    this.camera.bottom = -size;

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  public start(): void {
    const loop = () => {
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}