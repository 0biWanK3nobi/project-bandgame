export const SCENE_KEYS = {
  BOOT: 'BootScene',
  LOADING: 'LoadingScene',
  MAIN_MENU: 'MainMenuScene',
  ATMOSPHERE: 'AtmosphereScene',
  APARTMENT: 'ApartmentScene'
} as const;

export const GAME_EVENTS = {
  READY: 'bandgame:ready',
  SHUTDOWN: 'bandgame:shutdown',
  VIEWPORT_CHANGED: 'viewport:changed',
  MOTION_PREFERENCE_CHANGED: 'bandgame:motion-preference',
  APARTMENT_EXIT: 'bandgame:apartment-exit',
  APARTMENT_MAP: 'bandgame:apartment-open-map'
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];
