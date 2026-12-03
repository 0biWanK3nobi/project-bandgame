import Phaser from 'phaser';
import { createGameConfig } from './game/GameConfig';
import { GAME_EVENTS } from './game/SceneKeys';
import { MenuApp } from './ui/MenuApp';
import { createBrowserSaveService } from './services/SaveService';
import { SCENE_KEYS } from './game/SceneKeys';
import './styles.css';
import './ui/career-map.css';
import './apartment.css';
import './ui/text-career.css';

const appRoot = document.querySelector<HTMLElement>('#app');
const loadingScreen = document.querySelector<HTMLElement>('#loading-screen');

if (!appRoot) {
  throw new Error('The application root element #app was not found.');
}

const game = new Phaser.Game(createGameConfig('game-background'));
const menu = new MenuApp(appRoot);
const openApartment = (event: Event): void => {
  const detail = (event as CustomEvent<{ slotId: string }>).detail;
  if (!detail?.slotId) return;
  const save = createBrowserSaveService().getSlot(detail.slotId as import('./data/types').SlotId);
  if (!save) return;
  document.body.classList.add('apartment-active');
  game.scene.run(SCENE_KEYS.APARTMENT, { save });
};
window.addEventListener('bandgame:open-apartment', openApartment);
game.events.on(GAME_EVENTS.APARTMENT_EXIT, () => {
  game.scene.stop(SCENE_KEYS.APARTMENT);
  document.body.classList.remove('apartment-active');
  menu.showCareerAfterApartment();
  game.scene.run(SCENE_KEYS.ATMOSPHERE);
});

game.events.once(GAME_EVENTS.READY, () => {
  loadingScreen?.remove();
  menu.mount();
});

window.addEventListener('beforeunload', () => {
  window.removeEventListener('bandgame:open-apartment', openApartment);
  menu.destroy();
  game.destroy(true);
}, { once: true });
