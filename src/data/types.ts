export const SLOT_IDS = ['A', 'B', 'C'] as const;

export type SlotId = (typeof SLOT_IDS)[number];
export type MusicGenre =
  | 'Rock'
  | 'Heavy Metal'
  | 'Punk'
  | 'Alternative'
  | 'Indie'
  | 'Pop'
  | 'Hip-hop'
  | 'MPB'
  | 'Electronic';

export type Instrument =
  | 'Vocalista'
  | 'Guitarra'
  | 'Baixo'
  | 'Bateria'
  | 'Teclado'
  | 'DJ / Produtor'
  | 'Multi-instrumentista';

export type Difficulty = 'Relaxada' | 'Clássica' | 'Implacável';

export interface ApartmentState {
  energy: number;
  hunger: number;
  mood: number;
  bandChemistry: number;
  fridgeStock: number;
  clockMinutes: number;
  practiceSessions: number;
}

export const DEFAULT_APARTMENT_STATE: ApartmentState = {
  energy: 82,
  hunger: 72,
  mood: 68,
  bandChemistry: 12,
  fridgeStock: 5,
  clockMinutes: 9 * 60,
  practiceSessions: 0
};

export interface OpenPeepsAppearance {
  seed: string; headVariant: string; expressionVariant: string; facialHairVariant: string;
  facialHairProbability: number; accessoriesVariant: string; accessoriesProbability: number;
  skinColor: string; clothingColor: string; backgroundColor: string;
}

export interface CharacterProfile {
  realName: string;
  stageName: string;
  age: number;
  genre: MusicGenre;
  instrument: Instrument;
  portrait: string;
  appearance?: OpenPeepsAppearance;
  difficulty: Difficulty;
}

export type BandMemberTrait = 'criativo' | 'disciplinado' | 'ambicioso' | 'tranquilo';
export interface BandMember {
  id: string;
  name: string;
  instrument: string;
  trait: BandMemberTrait;
  skill: number;
  bond: number;
  /** Accumulated fatigue from touring; 0 rested, 100 fully exhausted. */
  fatigue?: number;
}
export interface BandEvent {
  id: string;
  kind: 'creative-disagreement' | 'schedule-pressure' | 'new-idea';
  title: string;
  description: string;
  choices: Array<{ id: string; label: string }>;
}

export type CareerLocation = 'apartment' | 'rehearsal' | 'studio' | 'venue' | 'music-shop' | 'record-store';
export type CareerCity = 'hometown' | 'porto-vesper' | 'serra-brava';
export type SubstanceId = 'energy-drink' | 'alcohol' | 'cannabis' | 'stimulant';
export interface HealthState { physical: number; mental: number; dependency: number; intoxication: number; coordination: number; lastUseDay: number; }
export interface SubstanceRecord { id: SubstanceId; day: number; label: string; }
export interface BandAlbum { id: string; title: string; trackIds: string[]; quality: number; grade?: string; released: boolean; productionCost?: number; releaseDay?: number; promotionBoostFromDay?: number; promotionBoostUntilDay?: number; promotionBoostMultiplier?: number; }
export interface OwnedInstrument { id:string; category:string; name:string; brand:string; quality:number; price:number; description:string; condition:number; acquiredDay:number; }


export type ManagerOfferType = 'interview' | 'radio' | 'showcase' | 'private-event' | 'record-label' | 'distribution' | 'festival' | 'sponsorship' | 'tour' | 'collaboration' | 'advertising';
export type ManagerOfferStatus = 'pending' | 'active' | 'completed' | 'declined' | 'expired';
export interface BandManagerOffer {
  id: string;
  type: ManagerOfferType;
  title: string;
  source: string;
  description: string;
  terms: string;
  createdDay: number;
  expiresDay: number;
  status: ManagerOfferStatus;
  cashReward: number;
  fameReward: number;
  weeklyPayout: number;
  commissionPercent: number;
  durationDays: number;
  requiredShows: number;
  completedShows: number;
  /** Identifies the album promoted by a release tour; absent for standard tours. */
  tourKind?: 'standard' | 'album-release';
  tourAlbumId?: string;
  /** Additional followers gained when an album-release tour is completed. */
  fansReward?: number;
  /** Public reputation gained when an album-release tour is completed. */
  reputationReward?: number;
}
export interface BandManagerState {
  name: string;
  agency: string;
  hiredDay: number;
  trust: number;
  offers: BandManagerOffer[];
  nextOfferDay: number;
  /** Earliest day on which another tour may be accepted after the previous tour and recovery period. */
  nextTourEligibleDay?: number;
  lastProcessedDay: number;
  lastMaintenanceDay: number;
  maintenanceReport: string;
  completedDeals: number;
  declinedDeals: number;
}

export interface BandSimulationState {
  version: 1;
  currentLocation?: CareerLocation;
  currentCity?: CareerCity;
  fame?: number;
  fameDay?: number;
  fameEarnedToday?: number;
  /** Total audience members who actively follow the band. */
  fans?: number;
  fansDay?: number;
  fansEarnedToday?: number;
  /** Last career day processed by recurring album royalties. */
  albumRevenueProcessedDay?: number;
  /** Durable ledger of monthly album royalty payments. */
  financialHistory?: string[];
  health?: HealthState;
  substanceHistory?: SubstanceRecord[];
  albums?: BandAlbum[];
  ownedInstruments?: string[];
  instrumentInventory?: OwnedInstrument[];
  /** Instrument currently equipped by the band leader. */
  equippedInstrumentId?: string;
  /** Instrument explicitly selected for the next studio recording. */
  recordingInstrumentId?: string;
  manager?: BandManagerState;
  energy: number;
  mood: number;
  chemistry: number;
  musicianship: number;
  songwriting: number;
  production: number;
  songs: Array<{ id: string; title: string; theme: string; quality: number; recorded: boolean; arrangement?: string; hook?: string; recordingType?: string; mix?: string; grade?: string; recordingInstrumentId?: string; releaseStatus?: 'demo' | 'single' | 'album' }>;
  members: BandMember[];
  activityCount: number;
  pendingEvent: BandEvent | null;
  log: string[];
  challenge: null | {
    type: 'rhythm' | 'composition' | 'mixing' | 'performance';
    step: number;
    score: number;
    pattern?: string[];
    theme?: string;
    stage?: 'theme' | 'arrangement' | 'hook' | 'title' | 'format' | 'balance' | 'effects' | 'master';
    selections?: string[];
    streak?: number;
    bestStreak?: number;
    mistakes?: number;
    timingScore?: number;
    timingHits?: number;
  };
}

export interface CareerSave {
  schemaVersion: 1;
  slotId: SlotId;
  character: CharacterProfile;
  createdAt: string;
  updatedAt: string;
  day: number;
  cash: number;
  reputation: number;
  careerStage: string;
  playTimeSeconds: number;
  apartment?: ApartmentState;
  gameplay?: BandSimulationState;
}

export interface SlotSummary {
  slotId: SlotId;
  save: CareerSave | null;
}

export interface GameSettings {
  reducedMotion: boolean;
  interfaceScale: 'normal' | 'large';
}

export const DEFAULT_SETTINGS: GameSettings = {
  reducedMotion: false,
  interfaceScale: 'normal'
};

export const GENRES: MusicGenre[] = [
  'Rock', 'Heavy Metal', 'Punk', 'Alternative', 'Indie',
  'Pop', 'Hip-hop', 'MPB', 'Electronic'
];

export const INSTRUMENTS: Instrument[] = [
  'Vocalista', 'Guitarra', 'Baixo', 'Bateria',
  'Teclado', 'DJ / Produtor', 'Multi-instrumentista'
];

export const PORTRAITS = [
  { id: 'ember', label: 'Brasa', color: '#b96f48', initials: 'B' },
  { id: 'midnight', label: 'Meia-noite', color: '#526b83', initials: 'B' },
  { id: 'moss', label: 'Musgo', color: '#73816a', initials: 'B' },
  { id: 'violet', label: 'Violeta', color: '#82708d', initials: 'B' },
  { id: 'ivory', label: 'Marfim', color: '#a69a80', initials: 'B' },
  { id: 'crimson', label: 'Carmesim', color: '#984f57', initials: 'B' },
  { id: 'peep-84', label: 'Open Peeps 01', color: '#665f58', initials: 'P' },
  { id: 'peep-86', label: 'Open Peeps 02', color: '#586c79', initials: 'P' },
  { id: 'peep-101', label: 'Open Peeps 03', color: '#777064', initials: 'P' },
  { id: 'peep-105', label: 'Open Peeps 04', color: '#705b51', initials: 'P' },
  { id: 'peep-53', label: 'Open Peeps 05', color: '#6a6d62', initials: 'P' },
  { id: 'peep-29', label: 'Open Peeps 06', color: '#6a5550', initials: 'P' }
] as const;