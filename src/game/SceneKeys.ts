export const SCENE_KEYS = {
  BOOT: 'BootScene',
  LOADING: 'LoadingScene',
  MAIN_MENU: 'MainMenuScene',
  ATMOSPHERE: 'AtmosphereScene'
} as const;

export const GAME_EVENTS = {
  READY: 'bandgame:ready',
  SHUTDOWN: 'bandgame:shutdown',
  VIEWPORT_CHANGED: 'viewport:changed',
  MOTION_PREFERENCE_CHANGED: 'bandgame:motion-preference'
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];
