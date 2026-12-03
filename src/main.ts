import Phaser from 'phaser';
import { AtmosphereScene } from './game/AtmosphereScene';
import { MenuApp } from './ui/MenuApp';
import './styles.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-background',
  backgroundColor: '#101216',
  transparent: false,
  scene: [AtmosphereScene],
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: true
  },
  input: {
    activePointers: 2
  }
});

const appRoot = document.querySelector<HTMLElement>('#app');

if (!appRoot) {
  throw new Error('The application root element #app was not found.');
}

const menu = new MenuApp(appRoot);
menu.mount();

window.addEventListener('beforeunload', () => {
  menu.destroy();
  game.destroy(true);
});