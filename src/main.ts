import type Phaser from 'phaser';
import { MenuApp } from './ui/MenuApp';
import { createBrowserSaveService } from './services/SaveService';
import { GAME_EVENTS, SCENE_KEYS } from './game/SceneKeys';
import './styles.css';
import './ui/career-map.css';
import './apartment.css';
import './ui/text-career.css';

const appRoot = document.querySelector<HTMLElement>('#app');
const loadingScreen = document.querySelector<HTMLElement>('#loading-screen');

if (!appRoot) {
  throw new Error('The application root element #app was not found.');
}

// The career simulator is DOM/TypeScript driven. Phaser is loaded only when
// the player explicitly opens the legacy interactive apartment.
let game: Phaser.Game | null = null;
let gameInitialization: Promise<import('phaser').Game> | null = null;

const menu = new MenuApp(appRoot);

const handleApartmentExit = (): void => {
  if (!game) return;
  game.scene.stop(SCENE_KEYS.APARTMENT);
  document.body.classList.remove('apartment-active');
  menu.showCareerAfterApartment();
  game.scene.run(SCENE_KEYS.ATMOSPHERE);
};

const handleApartmentMap = (): void => {
  if (!game) return;
  game.scene.stop(SCENE_KEYS.APARTMENT);
  document.body.classList.remove('apartment-active');
  menu.showCareerMapAfterApartment();
  game.scene.run(SCENE_KEYS.ATMOSPHERE);
};

async function getApartmentGame(): Promise<import('phaser').Game> {
  if (game) return game;
  if (gameInitialization) return gameInitialization;

  gameInitialization = (async () => {
    const [{ default: Phaser }, { createGameConfig }] = await Promise.all([
      import('phaser'),
      import('./game/GameConfig')
    ]);

    const instance = new Phaser.Game(createGameConfig('game-background'));
    await new Promise<void>((resolve) => {
      instance.events.once(GAME_EVENTS.READY, resolve);
    });
    game = instance;
    instance.events.on(GAME_EVENTS.APARTMENT_EXIT, handleApartmentExit);
    instance.events.on(GAME_EVENTS.APARTMENT_MAP, handleApartmentMap);
    return instance;
  })();

  try {
    return await gameInitialization;
  } catch (error) {
    gameInitialization = null;
    throw error;
  }
}

const openApartment = async (event: Event): Promise<void> => {
  const detail = (event as CustomEvent<{ slotId: string }>).detail;
  if (!detail?.slotId) return;

  const save = createBrowserSaveService().getSlot(detail.slotId as import('./data/types').SlotId);
  if (!save) return;

  try {
    const instance = await getApartmentGame();
    if (instance.scene.isActive(SCENE_KEYS.APARTMENT)) return;
    document.body.classList.add('apartment-active');
    instance.scene.run(SCENE_KEYS.APARTMENT, { save });
  } catch (error) {
    document.body.classList.remove('apartment-active');
    window.alert(error instanceof Error
      ? `Não foi possível abrir o apartamento: ${error.message}`
      : 'Não foi possível abrir o apartamento.');
  }
};

window.addEventListener('bandgame:open-apartment', openApartment);

menu.mount();
loadingScreen?.remove();

window.addEventListener('beforeunload', () => {
  window.removeEventListener('bandgame:open-apartment', openApartment);
  if (game) {
    game.events.off(GAME_EVENTS.APARTMENT_EXIT, handleApartmentExit);
    game.events.off(GAME_EVENTS.APARTMENT_MAP, handleApartmentMap);
    game.destroy(true);
    game = null;
  }
  menu.destroy();
}, { once: true });
