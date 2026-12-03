import Phaser from 'phaser';
import { AtmosphereScene } from './AtmosphereScene';
import { ApartmentScene } from './scenes/ApartmentScene';
import { BootScene } from './scenes/BootScene';
import { LoadingScene } from './scenes/LoadingScene';
import { MainMenuScene } from './scenes/MainMenuScene';

export const createGameConfig = (parent: string): Phaser.Types.Core.GameConfig => ({
  type: Phaser.AUTO,
  parent,
  backgroundColor: '#101216',
  transparent: false,
  scene: [BootScene, LoadingScene, MainMenuScene, AtmosphereScene, ApartmentScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: 1280,
    height: 720,
    expandParent: false
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false
  },
  input: {
    activePointers: 2
  },
  fps: {
    target: 60,
    forceSetTimeOut: false
  }
});
