import Phaser from 'phaser';
import { CareerCityScene } from './scenes/CareerCityScene';

export const createCareerMapConfig = (parent: HTMLElement): Phaser.Types.Core.GameConfig => ({
  type: Phaser.AUTO,
  parent,
  width: 1024,
  height: 640,
  transparent: true,
  backgroundColor: 'rgba(0,0,0,0)',
  scene: [CareerCityScene],
  scale: { mode: Phaser.Scale.RESIZE, width: 1024, height: 640, expandParent: false },
  render: { antialias: false, pixelArt: true, roundPixels: true },
  input: { activePointers: 2 }
});
