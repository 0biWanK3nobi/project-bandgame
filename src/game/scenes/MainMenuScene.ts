import Phaser from 'phaser';
import { SCENE_KEYS, GAME_EVENTS } from '../SceneKeys';
import { SystemRegistry } from '../systems/SystemRegistry';
import { ViewportSystem } from '../systems/ViewportSystem';

export class MainMenuScene extends Phaser.Scene {
  private readonly systems = new SystemRegistry();

  constructor() {
    super({ key: SCENE_KEYS.MAIN_MENU });
  }

  create(): void {
    this.systems.register('viewport', new ViewportSystem(this.game));
    this.systems.startAll();

    this.scene.launch(SCENE_KEYS.ATMOSPHERE);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);

    this.game.events.emit(GAME_EVENTS.READY);
  }

  private readonly handleShutdown = (): void => {
    this.systems.shutdownAll();
    this.game.events.emit(GAME_EVENTS.SHUTDOWN);
  };
}
