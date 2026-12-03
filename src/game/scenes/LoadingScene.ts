import Phaser from 'phaser';
import { SCENE_KEYS } from '../SceneKeys';

export class LoadingScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.LOADING });
  }

  create(): void {
    // Asset loading will be added here as the project begins bundling game content.
    // The HTML loading layer remains visible until MainMenuScene signals readiness.
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }
}
