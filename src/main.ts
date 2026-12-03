import Phaser from 'phaser';
import { createGameConfig } from './game/GameConfig';
import { GAME_EVENTS } from './game/SceneKeys';
import { MenuApp } from './ui/MenuApp';
import './styles.css';
import './ui/career-map.css';

const appRoot = document.querySelector<HTMLElement>('#app');
const loadingScreen = document.querySelector<HTMLElement>('#loading-screen');

if (!appRoot) {
  throw new Error('The application root element #app was not found.');
}

const game = new Phaser.Game(createGameConfig('game-background'));
const menu = new MenuApp(appRoot);

game.events.once(GAME_EVENTS.READY, () => {
  loadingScreen?.remove();
  menu.mount();
});

window.addEventListener('beforeunload', () => {
  menu.destroy();
  game.destroy(true);
}, { once: true });
