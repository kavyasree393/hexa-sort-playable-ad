import { Game } from "./core/Game";

const canvas = document.querySelector<HTMLCanvasElement>("#app")!;

const game = new Game(canvas);
game.start();
