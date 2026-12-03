import Phaser from 'phaser';
import { GAME_EVENTS } from '../SceneKeys';
import type { GameSystem } from './GameSystem';

export interface ViewportState {
  width: number;
  height: number;
  aspectRatio: number;
  orientation: 'landscape' | 'portrait';
  layout: 'compact' | 'tablet' | 'desktop';
}

export class ViewportSystem implements GameSystem {
  private active = false;

  constructor(private readonly game: Phaser.Game) {}

  start(): void {
    if (this.active) return;
    this.active = true;
    this.game.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize);
    this.publish(this.game.scale.width, this.game.scale.height);
  }

  shutdown(): void {
    if (!this.active) return;
    this.game.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize);
    this.active = false;
  }

  private readonly handleResize = (gameSize: Phaser.Structs.Size): void => {
    this.publish(gameSize.width, gameSize.height);
  };

  private publish(width: number, height: number): void {
    const safeWidth = Math.max(1, Math.round(width));
    const safeHeight = Math.max(1, Math.round(height));
    const aspectRatio = safeWidth / safeHeight;
    const layout = safeWidth < 640 ? 'compact' : safeWidth < 1024 ? 'tablet' : 'desktop';

    const state: ViewportState = {
      width: safeWidth,
      height: safeHeight,
      aspectRatio: Number(aspectRatio.toFixed(3)),
      orientation: safeWidth >= safeHeight ? 'landscape' : 'portrait',
      layout
    };

    this.game.events.emit(GAME_EVENTS.VIEWPORT_CHANGED, state);
  }
}
