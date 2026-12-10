import { isOpenPeepsAppearance } from '../data/appearance';
import { INSTRUMENT_CATALOG } from '../gameplay/MusicIndustry';
import {
  DEFAULT_SETTINGS,
  DEFAULT_APARTMENT_STATE,
  GENRES,
  INSTRUMENTS,
  PORTRAITS,
  SLOT_IDS,
  type ApartmentState,
  type CareerSave,
  type BandSimulationState,
  type CharacterProfile,
  type GameSettings,
  type SlotId,
  type SlotSummary
} from '../data/types';

const SAVE_KEY = 'bandgame:save-slots:v1';
const SETTINGS_KEY = 'bandgame:settings:v1';
const SAVE_SCHEMA_VERSION = 1;

interface SaveEnvelope {
  schemaVersion: number;
  slots: Partial<Record<SlotId, CareerSave>>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isSlotId(value: unknown): value is SlotId {
  return SLOT_IDS.includes(value as SlotId);
}

function isCharacterProfile(value: unknown): value is CharacterProfile {
  if (!value || typeof value !== 'object') return false;
  const character = value as Partial<CharacterProfile>;
  return typeof character.realName === 'string'
    && character.realName.trim().length >= 2
    && character.realName.length <= 32
    && typeof character.stageName === 'string'
    && character.stageName.trim().length >= 2
    && character.stageName.length <= 24
    && Number.isInteger(character.age)
    && character.age! >= 18
    && character.age! <= 65
    && GENRES.includes(character.genre as (typeof GENRES)[number])
    && INSTRUMENTS.includes(character.instrument as (typeof INSTRUMENTS)[number])
    && PORTRAITS.some((portrait) => portrait.id === character.portrait)
    && (character.appearance === undefined || isOpenPeepsAppearance(character.appearance))
    && ['Relaxada', 'Clássica', 'Implacável'].includes(character.difficulty ?? '');
}

function isApartmentState(value: unknown): value is ApartmentState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<ApartmentState>;
  return Number.isInteger(state.energy) && state.energy! >= 0 && state.energy! <= 100
    && Number.isInteger(state.hunger) && state.hunger! >= 0 && state.hunger! <= 100
    && Number.isInteger(state.mood) && state.mood! >= 0 && state.mood! <= 100
    && Number.isInteger(state.bandChemistry) && state.bandChemistry! >= 0 && state.bandChemistry! <= 100
    && Number.isInteger(state.fridgeStock) && state.fridgeStock! >= 0
    && Number.isInteger(state.clockMinutes) && state.clockMinutes! >= 0 && state.clockMinutes! < 1440
    && Number.isInteger(state.practiceSessions) && state.practiceSessions! >= 0;
}

function isBandSimulationState(value: unknown): value is BandSimulationState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<BandSimulationState>;
  const bounded = (number: unknown): boolean => Number.isInteger(number) && Number(number) >= 0 && Number(number) <= 100;
  const validSongs = Array.isArray(state.songs) && state.songs.length <= 500 && state.songs.every((song) =>
    !!song && typeof song.id === 'string' && song.id.length <= 100
      && typeof song.title === 'string' && song.title.length <= 80
      && typeof song.theme === 'string' && song.theme.length <= 40
      && bounded(song.quality) && typeof song.recorded === 'boolean'
  );
  const validLog = Array.isArray(state.log) && state.log.length <= 8
    && state.log.every((entry) => typeof entry === 'string' && entry.length <= 300);
  const validChallenge = state.challenge === null || (!!state.challenge
    && ['rhythm', 'composition', 'mixing', 'performance'].includes(state.challenge.type)
    && Number.isInteger(state.challenge.step) && state.challenge.step >= 0
    && Number.isInteger(state.challenge.score) && state.challenge.score >= 0
    && (state.challenge.type === 'rhythm' || state.challenge.type === 'performance'
      ? Array.isArray(state.challenge.pattern) && state.challenge.pattern.length > 0
        && state.challenge.pattern.length <= 12 && state.challenge.step < state.challenge.pattern.length
        && state.challenge.score <= state.challenge.step
        && state.challenge.pattern.every((note) => ['E', 'A', 'D', 'G'].includes(note))
      : state.challenge.score === 0 && state.challenge.pattern === undefined
        && Number.isInteger(state.challenge.step) && state.challenge.step >= 0
        && state.challenge.step <= (state.challenge.type === 'composition' ? 3 : 3)
        && ['theme','arrangement','hook','title','format','balance','effects','master'].includes(state.challenge.stage ?? '')
        && Array.isArray(state.challenge.selections) && state.challenge.selections.length === state.challenge.step));
  const validMembers = state.members === undefined || (Array.isArray(state.members) && state.members.length <= 3 && state.members.every((member) =>
    !!member && typeof member.id === 'string' && member.id.length <= 80
      && typeof member.name === 'string' && member.name.length <= 40
      && typeof member.instrument === 'string' && member.instrument.length <= 40
      && ['criativo', 'disciplinado', 'ambicioso', 'tranquilo'].includes(member.trait)
      && bounded(member.skill) && bounded(member.bond)
      && (member.fatigue === undefined || bounded(member.fatigue))));
  const validEvent = state.pendingEvent === undefined || state.pendingEvent === null || (!!state.pendingEvent
    && typeof state.pendingEvent.id === 'string'
    && ['creative-disagreement', 'schedule-pressure', 'new-idea'].includes(state.pendingEvent.kind)
    && typeof state.pendingEvent.title === 'string' && state.pendingEvent.title.length <= 100
    && typeof state.pendingEvent.description === 'string' && state.pendingEvent.description.length <= 300
    && Array.isArray(state.pendingEvent.choices) && state.pendingEvent.choices.length === 2
    && state.pendingEvent.choices.every((choice) => typeof choice.id === 'string' && typeof choice.label === 'string'));
  const h=state.health;
  const validHealth=h===undefined||(!!h&&bounded(h.physical)&&bounded(h.mental)&&bounded(h.dependency)&&bounded(h.intoxication)&&bounded(h.coordination)&&Number.isInteger(h.lastUseDay)&&h.lastUseDay!>=0);
  const validLocation=state.currentLocation===undefined||['apartment','rehearsal','studio','venue','music-shop','record-store'].includes(state.currentLocation);
  const validCity=state.currentCity===undefined||['hometown','porto-vesper','serra-brava'].includes(state.currentCity);
  const validFame=(state.fame===undefined||(Number.isInteger(state.fame)&&state.fame>=0&&state.fame<=1000000))
    &&(state.fameDay===undefined||(Number.isInteger(state.fameDay)&&state.fameDay>=1))
    &&(state.fameEarnedToday===undefined||(Number.isInteger(state.fameEarnedToday)&&state.fameEarnedToday>=0&&state.fameEarnedToday<=1000000000));
  const validFans=(state.fans===undefined||(Number.isInteger(state.fans)&&state.fans>=0&&state.fans<=100000000))
    &&(state.fansDay===undefined||(Number.isInteger(state.fansDay)&&state.fansDay>=1))
    &&(state.fansEarnedToday===undefined||(Number.isInteger(state.fansEarnedToday)&&state.fansEarnedToday>=0&&state.fansEarnedToday<=100000000));
  const validHistory=state.substanceHistory===undefined||(Array.isArray(state.substanceHistory)&&state.substanceHistory.length<=20&&state.substanceHistory.every(item=>!!item&&['energy-drink','alcohol','cannabis','stimulant'].includes(item.id)&&Number.isInteger(item.day)&&item.day>=1&&typeof item.label==='string'));
  const validAlbums=state.albums===undefined||(Array.isArray(state.albums)&&state.albums.length<=100&&state.albums.every(album=>!!album&&typeof album.id==='string'&&typeof album.title==='string'&&album.title.length<=40&&Array.isArray(album.trackIds)&&album.trackIds.length===3&&bounded(album.quality)&&typeof album.released==='boolean'));
  const catalogIds = new Set(INSTRUMENT_CATALOG.map(item => item.id));
  const legacyEquipmentIds = ['guitar','bass','drums','keyboard','microphone'];
  const validEquipment = (state.ownedInstruments===undefined||(Array.isArray(state.ownedInstruments)&&state.ownedInstruments.length<=40&&state.ownedInstruments.every(id=>typeof id==='string'&&(catalogIds.has(id)||legacyEquipmentIds.includes(id)))))
    && (state.instrumentInventory===undefined||(Array.isArray(state.instrumentInventory)&&state.instrumentInventory.length<=40&&state.instrumentInventory.every(item=>!!item&&catalogIds.has(item.id)&&typeof item.name==='string'&&item.name.length<=100&&typeof item.brand==='string'&&item.brand.length<=80&&typeof item.category==='string'&&Number.isInteger(item.quality)&&item.quality>=0&&item.quality<=100&&Number.isInteger(item.price)&&item.price>=0&&Number.isInteger(item.condition)&&item.condition>=0&&item.condition<=100&&Number.isInteger(item.acquiredDay)&&item.acquiredDay>=1)))
    && (state.equippedInstrumentId===undefined||(typeof state.equippedInstrumentId==='string'&&(state.instrumentInventory??[]).some(item=>item.id===state.equippedInstrumentId)))
    && (state.recordingInstrumentId===undefined||(typeof state.recordingInstrumentId==='string'&&(state.instrumentInventory??[]).some(item=>item.id===state.recordingInstrumentId)));
  const validManager = state.manager === undefined || (
    !!state.manager
    && typeof state.manager.name === 'string' && state.manager.name.length <= 60
    && typeof state.manager.agency === 'string' && state.manager.agency.length <= 80
    && Number.isInteger(state.manager.hiredDay) && state.manager.hiredDay >= 1
    && bounded(state.manager.trust)
    && Array.isArray(state.manager.offers) && state.manager.offers.length <= 160
    && state.manager.offers.every((offer) => !!offer
      && typeof offer.id === 'string' && offer.id.length <= 100
      && ['interview','radio','showcase','private-event','record-label','distribution','festival','sponsorship','tour','collaboration','advertising'].includes(offer.type)
      && typeof offer.title === 'string' && offer.title.length <= 120
      && typeof offer.source === 'string' && offer.source.length <= 100
      && typeof offer.description === 'string' && offer.description.length <= 500
      && typeof offer.terms === 'string' && offer.terms.length <= 500
      && Number.isInteger(offer.createdDay) && offer.createdDay >= 1
      && Number.isInteger(offer.expiresDay) && offer.expiresDay >= offer.createdDay
      && ['pending','active','completed','declined','expired'].includes(offer.status)
      && Number.isInteger(offer.cashReward) && offer.cashReward >= 0 && offer.cashReward <= 100000000
      && Number.isInteger(offer.fameReward) && offer.fameReward >= 0 && offer.fameReward <= 1000000
      && Number.isInteger(offer.weeklyPayout) && offer.weeklyPayout >= 0 && offer.weeklyPayout <= 100000
      && Number.isInteger(offer.commissionPercent) && offer.commissionPercent >= 0 && offer.commissionPercent <= 40
      && Number.isInteger(offer.durationDays) && offer.durationDays >= 0 && offer.durationDays <= 365
      && Number.isInteger(offer.requiredShows) && offer.requiredShows >= 0 && offer.requiredShows <= 20
      && Number.isInteger(offer.completedShows) && offer.completedShows >= 0 && offer.completedShows <= offer.requiredShows
      && (offer.tourKind === undefined || ['standard', 'album-release'].includes(offer.tourKind))
      && (offer.tourAlbumId === undefined || (typeof offer.tourAlbumId === 'string' && offer.tourAlbumId.length <= 100))
      && (offer.tourKind !== 'album-release' || typeof offer.tourAlbumId === 'string')
      && (offer.fansReward === undefined || (Number.isInteger(offer.fansReward) && offer.fansReward >= 0 && offer.fansReward <= 100000000))
      && (offer.reputationReward === undefined || (Number.isInteger(offer.reputationReward) && offer.reputationReward >= 0 && offer.reputationReward <= 100)))
    && Number.isInteger(state.manager.nextOfferDay) && state.manager.nextOfferDay >= 1
    && Number.isInteger(state.manager.lastProcessedDay) && state.manager.lastProcessedDay >= 1
    && Number.isInteger(state.manager.lastMaintenanceDay) && state.manager.lastMaintenanceDay >= 1
    && typeof state.manager.maintenanceReport === 'string' && state.manager.maintenanceReport.length <= 500
    && Number.isInteger(state.manager.completedDeals) && state.manager.completedDeals >= 0
    && Number.isInteger(state.manager.declinedDeals) && state.manager.declinedDeals >= 0
  );
  return validHealth&&validLocation&&validCity&&validFame&&validFans&&validHistory&&validAlbums&&validEquipment&&validManager&&state.version === 1 && bounded(state.energy) && bounded(state.mood)
    && bounded(state.chemistry) && bounded(state.musicianship)
    && bounded(state.songwriting) && bounded(state.production)
    && (state.activityCount === undefined || (Number.isInteger(state.activityCount) && state.activityCount >= 0))
    && validSongs && validLog && validChallenge && validMembers && validEvent;
}

function isCareerSave(value: unknown): value is CareerSave {
  if (!value || typeof value !== 'object') return false;
  const save = value as Partial<CareerSave>;
  const validTimestamp = (timestamp: unknown): timestamp is string =>
    typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp));

  return save.schemaVersion === SAVE_SCHEMA_VERSION
    && isSlotId(save.slotId)
    && isCharacterProfile(save.character)
    && validTimestamp(save.createdAt)
    && validTimestamp(save.updatedAt)
    && Number.isInteger(save.day)
    && save.day! >= 1
    && Number.isFinite(save.cash)
    && save.cash! >= 0
    && Number.isFinite(save.reputation)
    && save.reputation! >= 0
    && save.reputation! <= 100
    && typeof save.careerStage === 'string'
    && Number.isFinite(save.playTimeSeconds)
    && save.playTimeSeconds! >= 0
    && (save.apartment === undefined || isApartmentState(save.apartment))
    && (save.gameplay === undefined || isBandSimulationState(save.gameplay));
}

function emptyEnvelope(): SaveEnvelope {
  return { schemaVersion: SAVE_SCHEMA_VERSION, slots: {} };
}

export class SaveService {
  constructor(private readonly storage: StorageLike) {}

  listSlots(): SlotSummary[] {
    const envelope = this.readEnvelope();
    return SLOT_IDS.map((slotId) => ({
      slotId,
      save: envelope.slots[slotId] ?? null
    }));
  }

  getSlot(slotId: SlotId): CareerSave | null {
    return this.readEnvelope().slots[slotId] ?? null;
  }

  createCareer(slotId: SlotId, character: CharacterProfile, overwrite = false): CareerSave {
    if (!isCharacterProfile(character)) throw new Error('Os dados do músico são inválidos.');
    const envelope = this.readEnvelope();
    if (envelope.slots[slotId] && !overwrite) {
      throw new Error('Este slot já possui uma carreira.');
    }

    const now = new Date().toISOString();
    const save: CareerSave = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      slotId,
      character,
      createdAt: now,
      updatedAt: now,
      day: 1,
      cash: 250,
      reputation: 0,
      careerStage: 'Desconhecido',
      playTimeSeconds: 0,
      apartment: { ...DEFAULT_APARTMENT_STATE }
    };

    envelope.slots[slotId] = save;
    this.writeEnvelope(envelope);
    return save;
  }

  updateCareer(save: CareerSave): CareerSave {
    if (!isSlotId(save.slotId) || !isCareerSave(save)) {
      throw new Error('Dados de carreira inválidos.');
    }
    const envelope = this.readEnvelope();
    if (!envelope.slots[save.slotId]) {
      throw new Error('Não existe uma carreira nesse slot.');
    }

    const updated = { ...save, updatedAt: new Date().toISOString() };
    envelope.slots[save.slotId] = updated;
    this.writeEnvelope(envelope);
    return updated;
  }

  deleteCareer(slotId: SlotId): void {
    const envelope = this.readEnvelope();
    delete envelope.slots[slotId];
    this.writeEnvelope(envelope);
  }

  loadSettings(): GameSettings {
    try {
      const raw = this.storage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        reducedMotion: parsed.reducedMotion === true,
        interfaceScale: parsed.interfaceScale === 'large' ? 'large' : 'normal'
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: GameSettings): void {
    try {
      this.storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      throw new Error('Não foi possível salvar as preferências neste navegador.');
    }
  }

  private readEnvelope(): SaveEnvelope {
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return emptyEnvelope();

      const parsed = JSON.parse(raw) as Partial<SaveEnvelope>;
      if (parsed.schemaVersion !== SAVE_SCHEMA_VERSION || !parsed.slots || typeof parsed.slots !== 'object') {
        return emptyEnvelope();
      }

      const validSlots: SaveEnvelope['slots'] = {};
      for (const slotId of SLOT_IDS) {
        const candidate = parsed.slots[slotId];
        if (isCareerSave(candidate) && candidate.slotId === slotId) {
          validSlots[slotId] = candidate;
        }
      }
      return { schemaVersion: SAVE_SCHEMA_VERSION, slots: validSlots };
    } catch {
      return emptyEnvelope();
    }
  }

  private writeEnvelope(envelope: SaveEnvelope): void {
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(envelope));
    } catch {
      throw new Error('Não foi possível salvar. Verifique o espaço disponível no navegador.');
    }
  }
}

export function createBrowserSaveService(): SaveService {
  return new SaveService(window.localStorage);
}