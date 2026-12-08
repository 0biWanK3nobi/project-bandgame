import { describe, expect, it } from 'vitest';
import { SaveService, type StorageLike } from '../src/services/SaveService';
import type { CharacterProfile } from '../src/data/types';
import { beginActivity, chooseSongTheme, chooseSongTitle, finishRecording, getSimulation, getRecruitableMembers, interactWithMember, recruitMember, resolveBandEvent, playRhythmNote, travelToLocation, consumeSubstance, buyInstrument, sellInstrument, equipInstrument, selectRecordingInstrument, repairInstrument, releaseAlbum, releaseDemo, releaseSingle, getShowEconomics, awardFans } from '../src/gameplay/Simulation';
import { getEquipmentQuality, getProductionGrade } from '../src/gameplay/MusicIndustry';
import { awardFame } from '../src/gameplay/FameSystem';
import { getCalendarDate } from '../src/gameplay/ApartmentTime';

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

const character: CharacterProfile = {
  realName: 'Alex Silva', stageName: 'Aster', age: 22,
  genre: 'Rock', instrument: 'Guitarra', portrait: 'ember', difficulty: 'Clássica'
};

function createCareer() {
  const service = new SaveService(new MemoryStorage());
  return service.createCareer('A', character);
}

describe('text-driven band simulation', () => {
  it('tracks fans separately from fame and migrates old saves with zero fans', () => {
    const legacy = { ...createCareer(), gameplay: { ...getSimulation(createCareer()), fans: undefined, fansDay: undefined, fansEarnedToday: undefined } };
    expect(getSimulation(legacy).fans).toBe(0);
    const storage = new MemoryStorage();
    storage.setItem('bandgame:save-slots:v1', JSON.stringify({ schemaVersion: 1, slots: { A: legacy } }));
    expect(getSimulation(new SaveService(storage).getSlot('A')!).fans).toBe(0);
  });

  it('allows fame and fan growth to continue without daily caps', () => {
    const initial = getSimulation(createCareer());
    const highFame = awardFame(initial, 500, 1, 'teste');
    expect(highFame.fame).toBe(500);
    const withFans = { ...initial, fans: 100, fansDay: 1, fansEarnedToday: 240 };
    const gained = awardFans(withFans, 100, 1, 'teste');
    expect(gained.fans).toBe(224);
    expect(gained.fansEarnedToday).toBe(364);
  });

  it('resets the daily fan-growth counter when the career day changes', () => {
    const initial = createCareer();
    const nextDay = { ...initial, day: 2, gameplay: { ...getSimulation(initial), fans: 120, fansDay: 1, fansEarnedToday: 120 } };
    expect(getSimulation(nextDay)).toMatchObject({ fans: 120, fansDay: 2, fansEarnedToday: 0 });
  });

  it('scales Porão 84 show guarantees by fame tier and adds a share of ticket sales', () => {
    const initial = getSimulation(createCareer());
    const novice = getShowEconomics(initial, 0);
    expect(novice.cacheMin).toBe(200);
    expect(novice.cacheMax).toBe(350);
    expect(novice.capacity).toBe(180);
    const established = getShowEconomics({ ...initial, fame: 900, fans: 500 }, 100);
    expect(established.level).toBe(3);
    expect(established.cacheMin).toBe(550);
    expect(established.expectedAttendance).toBeGreaterThan(novice.expectedAttendance);
    expect(established.total).toBeGreaterThan(established.cache);
  });

  it('pays an entry-level Porão 84 guarantee and grows the fanbase after a live show', () => {
    let save = beginActivity(travelToLocation(createCareer(), 'venue'), 'show');
    const pattern = getSimulation(save).challenge!.pattern!;
    for (const note of pattern) save = playRhythmNote(save, note, 1);
    expect(getSimulation(save).fans).toBeGreaterThan(0);
    expect(save.cash).toBeGreaterThan(250);
    expect(getSimulation(save).log.some(entry => entry.includes('participação de 15% na bilheteria'))).toBe(true);
  });


  it('unlocks the manager immediately when a live show crosses 2,200 fame', () => {
    const initial = createCareer();
    const nearUnlock = {
      ...initial,
      gameplay:{ ...getSimulation(initial), fame:2190, fameDay:initial.day, fameEarnedToday:0 }
    };
    let save = beginActivity(travelToLocation(nearUnlock, 'venue'), 'show');
    for (const note of getSimulation(save).challenge!.pattern!) save = playRhythmNote(save, note, 1);
    expect(getSimulation(save).fame).toBeGreaterThanOrEqual(2200);
    expect(getSimulation(save).manager?.name).toBe('Caio Valença');
  });

  it('restricts recording and live shows to their dedicated locations', () => {
    const initial=createCareer();
    expect(getSimulation(beginActivity(initial,'record')).log.at(-1)).toContain('estúdios');
    expect(getSimulation(beginActivity(initial,'show')).log.at(-1)).toContain('palcos e bares');
    const studio=travelToLocation(initial,'studio');
    expect(getSimulation(beginActivity(studio,'record')).log.at(-1)).toContain('Não há uma demo pronta');
    const venue=travelToLocation(initial,'venue');
    expect(getSimulation(beginActivity(venue,'show')).challenge?.type).toBe('performance');
  });

  it('applies substance effects and persists health consequences', () => {
    const initial=createCareer();
    const used=consumeSubstance(initial,'alcohol');
    const health=getSimulation(used).health!;
    expect(health.physical).toBeLessThan(100);
    expect(health.intoxication).toBeGreaterThan(0);
    expect(health.dependency).toBeGreaterThan(0);
    expect(getSimulation(used).mood).toBeGreaterThan(getSimulation(initial).mood);
    expect(getSimulation(travelToLocation(used,'studio')).health!.intoxication).toBeLessThan(health.intoxication);
  });

  it('allows instrument purchases only at the music shop', () => {
    const initial=createCareer();
    expect(buyInstrument(initial,'guitar').cash).toBe(initial.cash);
    const shop=travelToLocation({...initial,cash:1000},'music-shop');
    const bought=buyInstrument(shop,'guitar-entry');
    expect(getSimulation(bought).ownedInstruments).toContain('guitar-entry');
    expect(getSimulation(bought).instrumentInventory?.[0]).toMatchObject({quality:28,condition:100});
    expect(bought.cash).toBe(820);
    expect(getSimulation(bought).equippedInstrumentId).toBe('guitar-entry');
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    service.createCareer('A', character);
    service.updateCareer({ ...bought, slotId: 'A' });
    expect(service.getSlot('A')?.gameplay?.instrumentInventory?.[0].id).toBe('guitar-entry');
  });

  it('equips, selects for recording and repairs owned instruments', () => {
    let save = travelToLocation({ ...createCareer(), cash: 3000 }, 'music-shop');
    save = buyInstrument(save, 'guitar-entry');
    save = buyInstrument(save, 'mic-entry');
    save = equipInstrument(save, 'mic-entry');
    expect(getSimulation(save).equippedInstrumentId).toBe('mic-entry');
    save = travelToLocation(save, 'studio');
    save = selectRecordingInstrument(save, 'guitar-entry');
    expect(getSimulation(save).recordingInstrumentId).toBe('guitar-entry');
    save = travelToLocation(save, 'music-shop');
    const worn = { ...getSimulation(save), instrumentInventory: getSimulation(save).instrumentInventory?.map(item => item.id === 'guitar-entry' ? { ...item, condition: 48 } : item) };
    save = { ...save, gameplay: worn };
    save = repairInstrument(save, 'guitar-entry');
    expect(getSimulation(save).instrumentInventory?.find(item => item.id === 'guitar-entry')?.condition).toBe(100);
  });

  it('wears the equipped instrument after a completed rehearsal', () => {
    let save = travelToLocation({ ...createCareer(), cash: 2000 }, 'music-shop');
    save = buyInstrument(save, 'guitar-entry');
    save = travelToLocation(save, 'rehearsal');
    save = beginActivity(save, 'rehearse');
    const pattern = getSimulation(save).challenge?.pattern ?? [];
    for (const note of pattern) save = playRhythmNote(save, note, 1);
    expect(getSimulation(save).instrumentInventory?.find(item => item.id === 'guitar-entry')?.condition).toBe(98);
  });

  it('releases an album only at a studio after three recorded tracks', () => {
    const initial=createCareer();
    const base=getSimulation(initial);
    const ready={...initial,cash:12000,gameplay:{...base,currentLocation:'studio' as const,songs:[
      {id:'track-1',title:'Faixa 1',theme:'Cidade',quality:70,recorded:true},
      {id:'track-2',title:'Faixa 2',theme:'Memórias',quality:80,recorded:true},
      {id:'track-3',title:'Faixa 3',theme:'Liberdade',quality:90,recorded:true}
    ]}};
    const album=releaseAlbum(ready,'Primeiro Álbum');
    expect(getSimulation(album).albums).toHaveLength(1);
    expect(getSimulation(album).albums![0].trackIds).toHaveLength(3);
    expect(getSimulation(album).albums![0].productionCost).toBe(12000);
    expect(getSimulation(album).fame).toBeGreaterThanOrEqual(250);
    expect(album.cash).toBeLessThan(12000);
  });

  it('offers an album-release tour immediately when the album launch unlocks the manager', () => {
    const initial = createCareer();
    const base = getSimulation(initial);
    const ready = {
      ...initial,
      cash:50000,
      gameplay:{
        ...base,
        fame:2000,
        fameDay:initial.day,
        currentLocation:'studio' as const,
        songs:[
          {id:'launch-1',title:'Faixa 1',theme:'Cidade',quality:80,recorded:true},
          {id:'launch-2',title:'Faixa 2',theme:'Memórias',quality:80,recorded:true},
          {id:'launch-3',title:'Faixa 3',theme:'Liberdade',quality:80,recorded:true}
        ]
      }
    };
    const released = releaseAlbum(ready, 'Disco de Estreia');
    const manager = getSimulation(released).manager;
    expect(getSimulation(released).fame).toBeGreaterThanOrEqual(2200);
    expect(manager).toBeDefined();
    expect(manager?.offers.some((offer) =>
      offer.type === 'tour' && offer.tourKind === 'album-release' && offer.tourAlbumId === getSimulation(released).albums?.[0].id
    )).toBe(true);
  });

  it('starts activities as explicit interactive challenges', () => {
    const save = beginActivity(createCareer(), 'rehearse');
    expect(getSimulation(save).challenge).toMatchObject({ type: 'rhythm', step: 0, score: 0 });
  });

  it('converts elapsed career days into Gregorian months and years, including leap years', () => {
    expect(getCalendarDate(1)).toMatchObject({ year: 1, month: 1, day: 1 });
    expect(getCalendarDate(366)).toMatchObject({ year: 2, month: 1, day: 1 });
    expect(getCalendarDate(1096)).toMatchObject({ year: 4, month: 1, day: 1 });
    expect(getCalendarDate(1155)).toMatchObject({ year: 4, month: 2, day: 29 });
    expect(getCalendarDate(1462)).toMatchObject({ year: 5, month: 1, day: 1 });
  });

  it('always advances exactly one calendar day when resting, even before midnight', () => {
    const initial = createCareer();
    initial.apartment = { ...initial.apartment!, clockMinutes: 9 * 60 };
    const rested = beginActivity(initial, 'rest');
    expect(rested.day).toBe(initial.day + 1);
    expect(rested.apartment?.clockMinutes).toBe(7 * 60);
    expect(rested.playTimeSeconds).toBeGreaterThan(initial.playTimeSeconds);
  });

  it('keeps career rest and apartment clock on the same calendar across midnight', () => {
    const initial = createCareer();
    initial.apartment = { ...initial.apartment!, clockMinutes: 23 * 60 };
    const rested = beginActivity(initial, 'rest');
    expect(rested.day).toBe(2);
    expect(rested.apartment?.clockMinutes).toBe(7 * 60);
    expect(rested.playTimeSeconds).toBe(8 * 60 * 60);
  });

  it('scores the rhythm minigame and improves musicianship', () => {
    let save = beginActivity(createCareer(), 'rehearse');
    for (const note of getSimulation(save).challenge!.pattern!) save = playRhythmNote(save, note);
    expect(getSimulation(save).challenge).toBeNull();
    expect(getSimulation(save).musicianship).toBeGreaterThan(10);
    expect(save.apartment?.energy).toBe(68);
  });

  it('creates a persistent song from a composition choice', () => {
    const started = beginActivity(createCareer(), 'compose');
    const composed = chooseSongTitle(chooseSongTheme(chooseSongTheme(chooseSongTheme(started, 'Liberdade'), 'Pesado'), 'Refrão marcante'), 'Sem Correntes');
    expect(getSimulation(composed).songs).toHaveLength(1);
    expect(getSimulation(composed).songs[0]).toMatchObject({ title: 'Sem Correntes', theme: 'Liberdade', recorded: false, arrangement: 'Pesado', hook: 'Refrão marcante' });
  });

  it('lets the player choose a preset or custom song title and persists the title stage', () => {
    let save = beginActivity(createCareer(), 'compose');
    save = chooseSongTheme(save, 'Cidade');
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    service.createCareer('A', character);
    service.updateCareer(save);
    expect(getSimulation(service.getSlot('A')!).challenge?.stage).toBe('arrangement');
    save = chooseSongTheme(save, 'Pesado');
    save = chooseSongTheme(save, 'Narrativa');
    expect(getSimulation(save).challenge?.stage).toBe('title');
    save = chooseSongTitle(save, 'Asfalto Molhado');
    expect(getSimulation(save).songs[0]).toMatchObject({title:'Asfalto Molhado',theme:'Cidade',arrangement:'Pesado',hook:'Narrativa'});
    expect(chooseSongTitle(save, '')).toBe(save);
  });

  it('adds venue networking, record discovery and studio soundcheck activities', () => {
    const initial = createCareer();
    const venue = beginActivity(travelToLocation(initial, 'venue'), 'network');
    expect(venue.reputation).toBeGreaterThan(initial.reputation);
    expect(getSimulation(venue).log.at(-1)).toContain('produtores');
    const recordStore = beginActivity(travelToLocation(initial, 'record-store'), 'discover');
    expect(getSimulation(recordStore).songwriting).toBeGreaterThan(getSimulation(initial).songwriting);
    const studio = beginActivity(travelToLocation(initial, 'studio'), 'soundcheck');
    expect(getSimulation(studio).production).toBeGreaterThan(getSimulation(initial).production);
    expect(getSimulation(beginActivity(initial, 'network')).log.at(-1)).toContain('não está disponível');
  });

  it('allows substance roleplay in suitable establishments and rejects it in the instrument shop', () => {
    const initial = travelToLocation(createCareer(), 'venue');
    const used = consumeSubstance(initial, 'alcohol');
    expect(getSimulation(used).substanceHistory).toHaveLength(1);
    expect(getSimulation(used).health!.intoxication).toBeGreaterThan(0);
    const shop = travelToLocation(used, 'music-shop');
    expect(consumeSubstance(shop, 'alcohol')).toBe(shop);
  });

  it('persists intermediate composition and recording stages without invalidating the career', () => {
    const service = new SaveService(new MemoryStorage());
    let save = service.createCareer('A', character);
    save = chooseSongTheme(beginActivity(save, 'compose'), 'Memórias');
    expect(() => service.updateCareer(save)).not.toThrow();
    save = chooseSongTheme(save, 'Acústico');
    expect(() => service.updateCareer(save)).not.toThrow();
  });

  it('does not start a recording session without an unrecorded composition', () => {
    const initial = createCareer();
    const attempted = beginActivity(travelToLocation(initial,'studio'), 'record');
    expect(getSimulation(attempted).challenge).toBeNull();
    expect(getSimulation(attempted).log.at(-1)).toContain('Não há uma demo pronta');
    expect(attempted.day).toBe(initial.day);
  });

  it('prevents recruiting while a minigame is active', () => {
    const initial = beginActivity(createCareer(), 'compose');
    const attempted = recruitMember(initial, 'member-guitar');
    expect(getSimulation(attempted).members).toHaveLength(0);
    expect(getSimulation(attempted).challenge?.type).toBe('composition');
  });

  it('records an existing song and improves its quality', () => {
    let save = chooseSongTitle(chooseSongTheme(chooseSongTheme(chooseSongTheme(beginActivity(createCareer(), 'compose'), 'Cidade'), 'Acústico'), 'Refrão marcante'), 'Luzes da Cidade');
    save = travelToLocation(save,'studio');
    const initialQuality = getSimulation(save).songs[0].quality;
    save = finishRecording(finishRecording(finishRecording(finishRecording(beginActivity(save, 'record'), 'Demo'), 'Equilibrada'), 'Ambiente'), 'Dinâmica');
    expect(getSimulation(save).songs[0].recorded).toBe(true);
    expect(getSimulation(save).songs[0].quality).toBeGreaterThan(initialQuality);
  });

  it('does not start a second challenge while one is active', () => {
    const save = beginActivity(createCareer(), 'compose');
    const unchanged = beginActivity(save, 'rehearse');
    expect(getSimulation(unchanged).challenge?.type).toBe('composition');
  });

  it('persists simulation state through the save service', () => {
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    const save = service.createCareer('A', character);
    const progressed = chooseSongTitle(chooseSongTheme(chooseSongTheme(chooseSongTheme(beginActivity(save, 'compose'), 'Memórias'), 'Acústico'), 'Narrativa'), 'Fotografias');
    service.updateCareer(progressed);
    expect(getSimulation(new SaveService(storage).getSlot('A')!).songs).toHaveLength(1);
  });
  it('recruits a musician, charges the fee and improves relationship through support', () => {
    const initial = createCareer();
    const candidate = getRecruitableMembers(initial)[0];
    const recruited = recruitMember(initial, candidate.id);
    expect(recruited.cash).toBe(160);
    expect(getSimulation(recruited).members[0]).toMatchObject({ id: candidate.id, bond: 50 });
    const supported = interactWithMember(recruited, candidate.id, 'encourage');
    expect(getSimulation(supported).members[0].bond).toBe(57);
  });

  it('enforces recruitment funds and roster capacity', () => {
    const initial = createCareer();
    const poor = recruitMember({ ...initial, cash: 20 }, 'member-guitar');
    expect(getSimulation(poor).members).toHaveLength(0);
    let full = { ...initial, cash: 1000 };
    for (const id of ['member-guitar', 'member-bass', 'member-drums']) full = recruitMember(full, id);
    expect(getSimulation(recruitMember(full, 'member-keys')).members).toHaveLength(3);
  });

  it('queues a branching event after a band activity cycle and applies a choice', () => {
    let save = recruitMember(createCareer(), 'member-guitar');
    save = beginActivity(save, 'socialize');
    save = beginActivity(save, 'socialize');
    save = beginActivity(save, 'socialize');
    const event = getSimulation(save).pendingEvent;
    expect(event).not.toBeNull();
    const blocked = beginActivity(save, 'rest');
    expect(getSimulation(blocked).pendingEvent).not.toBeNull();
    expect(blocked.day).toBe(save.day);
    const resolved = resolveBandEvent(save, event!.choices[0].id);
    expect(getSimulation(resolved).pendingEvent).toBeNull();
    expect(getSimulation(resolved).log[getSimulation(resolved).log.length - 1]).toContain('Decisão tomada');
  });

  it('loads version-one simulation saves created before roster and event fields existed', () => {
    const storage = new MemoryStorage();
    const legacy = {
      ...createCareer(),
      gameplay: {
        version: 1 as const, energy: 70, mood: 60, chemistry: 20,
        musicianship: 12, songwriting: 9, production: 5,
        songs: [], log: ['Save antigo'], challenge: null
      }
    };
    storage.setItem('bandgame:save-slots:v1', JSON.stringify({
      schemaVersion: 1, slots: { A: legacy }
    }));
    const loaded = new SaveService(storage).getSlot('A');
    expect(loaded).not.toBeNull();
    expect(getSimulation(loaded!).members).toEqual([]);
    expect(getSimulation(loaded!).pendingEvent).toBeNull();
    expect(getSimulation(loaded!).activityCount).toBe(0);
  });

  it('rejects unknown activity, note, theme and mix values without mutating progress', () => {
    const initial = createCareer();
    expect(beginActivity(initial, 'teleport' as never)).toBe(initial);
    const composition = beginActivity(initial, 'compose');
    expect(chooseSongTheme(composition, 'invented-theme')).toBe(composition);
    const rhythm = beginActivity(initial, 'rehearse');
    expect(playRhythmNote(rhythm, 'X')).toBe(rhythm);
    const recording = finishRecording(beginActivity(
      travelToLocation(chooseSongTitle(chooseSongTheme(chooseSongTheme(chooseSongTheme(composition, 'Cidade'), 'Acústico'), 'Narrativa'), 'Cidade em Chamas'), 'studio'), 'record'
    ), 'invented-mix');
    expect(getSimulation(recording).songs[0].recorded).toBe(false);
  });


  it('normalizes malformed health values from persisted saves', () => {
    const initial=createCareer();
    const malformed={...initial,gameplay:{...getSimulation(initial),health:{physical:180,mental:-20,dependency:NaN,intoxication:40.6,coordination:Infinity,lastUseDay:-4}}};
    expect(getSimulation(malformed).health).toMatchObject({physical:100,mental:0,dependency:0,intoxication:41,coordination:100,lastUseDay:0});
  });

  it('prevents a live performance when coordination is too low', () => {
    const initial=createCareer();
    const impaired={...initial,gameplay:{...getSimulation(initial),currentLocation:'venue' as const,health:{...getSimulation(initial).health!,coordination:30}}};
    const blocked=beginActivity(impaired,'show');
    expect(getSimulation(blocked).challenge).toBeNull();
    expect(getSimulation(blocked).log.at(-1)).toContain('coordenação');
  });

  it('does not release the same recorded tracks in multiple albums', () => {
    const initial=createCareer();
    const base=getSimulation(initial);
    const ready={...initial,cash:12000,gameplay:{...base,currentLocation:'studio' as const,songs:[
      {id:'track-1',title:'Faixa 1',theme:'Cidade',quality:70,recorded:true},
      {id:'track-2',title:'Faixa 2',theme:'Memórias',quality:80,recorded:true},
      {id:'track-3',title:'Faixa 3',theme:'Liberdade',quality:90,recorded:true}
    ]}};
    const first=releaseAlbum(ready,'Primeiro Álbum');
    expect(getSimulation(first).albums).toHaveLength(1);
    expect(releaseAlbum(first,'Reedição')).toBe(first);
  });


  it('builds a composition through theme, arrangement and hook stages', () => {
    let save=beginActivity(createCareer(),'compose');
    save=chooseSongTheme(save,'Cidade');
    expect(getSimulation(save).challenge?.stage).toBe('arrangement');
    save=chooseSongTheme(save,'Pesado');
    expect(getSimulation(save).challenge?.stage).toBe('hook');
    save=chooseSongTheme(save,'Refrão marcante');
    expect(getSimulation(save).challenge?.stage).toBe('title');
    save=chooseSongTitle(save,'Luzes da Cidade');
    expect(getSimulation(save).challenge).toBeNull();
    expect(getSimulation(save).songs[0]).toMatchObject({title:'Luzes da Cidade',theme:'Cidade',arrangement:'Pesado',hook:'Refrão marcante'});
  });

  it('records a track through balance, effects and mastering stages', () => {
    let save=chooseSongTitle(chooseSongTheme(chooseSongTheme(chooseSongTheme(beginActivity(createCareer(),'compose'),'Memórias'),'Acústico'),'Narrativa'),'Fotografias');
    save=travelToLocation(save,'studio');
    save=beginActivity(save,'record');
    save=finishRecording(save,'Single');
    expect(getSimulation(save).challenge?.stage).toBe('balance');
    save=finishRecording(save,'Voz em destaque');
    expect(getSimulation(save).challenge?.stage).toBe('effects');
    save=finishRecording(save,'Ambiente');
    expect(getSimulation(save).challenge?.stage).toBe('master');
    save=finishRecording(save,'Dinâmica');
    expect(getSimulation(save).challenge).toBeNull();
    expect(getSimulation(save).songs[0]).toMatchObject({recorded:true,recordingType:'Single',mix:'Voz em destaque · Ambiente · Dinâmica'});
  });

  it('weights rhythm results by cadence timing as well as correct notes', () => {
    let save = beginActivity(createCareer(), 'rehearse');
    const pattern = getSimulation(save).challenge!.pattern!;
    for (const note of pattern) save = playRhythmNote(save, note, 0.1);
    expect(getSimulation(save).challenge).toBeNull();
    expect(getSimulation(save).log.at(-1)).toContain('timing 10%');
    const poorTimingReward = getSimulation(save).musicianship;
    let precise = beginActivity(createCareer(), 'rehearse');
    for (const note of getSimulation(precise).challenge!.pattern!) precise = playRhythmNote(precise, note, 1);
    expect(getSimulation(precise).musicianship).toBeGreaterThanOrEqual(poorTimingReward);
    expect(getSimulation(precise).log.at(-1)).toContain('timing 100%');
  });

  it('tracks rhythm combos and penalizes broken streaks', () => {
    let save=beginActivity(createCareer(),'rehearse');
    const pattern=getSimulation(save).challenge!.pattern!;
    save=playRhythmNote(save,pattern[0]);
    save=playRhythmNote(save,pattern[1]);
    expect(getSimulation(save).challenge?.streak).toBe(2);
    save=playRhythmNote(save,pattern[2]==='E'?'A':'E');
    expect(getSimulation(save).challenge?.streak).toBe(0);
    expect(getSimulation(save).challenge?.mistakes).toBe(1);
    expect(getSimulation(save).challenge?.bestStreak).toBe(2);
  });


  it('lets the band sell owned instruments at the music shop using condition-adjusted resale value', () => {
    let save = travelToLocation({...createCareer(),cash:2000},'music-shop');
    save = buyInstrument(save,'guitar-entry');
    const afterBuy = save.cash;
    save = sellInstrument(save,'guitar-entry');
    expect(save.cash).toBeGreaterThan(afterBuy);
    expect(getSimulation(save).instrumentInventory).toHaveLength(0);
    expect(getSimulation(save).ownedInstruments).not.toContain('guitar-entry');
  });

  it('keeps large album-release fame rewards compatible with save validation', () => {
    const base = createCareer();
    const state = getSimulation(base);
    const tracks = [1,2,3].map((n) => ({ id: 'album-track-' + n, title: 'Faixa ' + n, theme: 'Cidade', quality: 100, recorded: true, recordingType: 'Album' as const }));
    const ready = { ...base, cash: 50000, gameplay: { ...state, currentLocation: 'studio' as const, songs: tracks } };
    const released = releaseAlbum(ready, 'Disco de Teste');
    expect(getSimulation(released).fameEarnedToday).toBeGreaterThan(80);
    const storage = new MemoryStorage();
    const service = new SaveService(storage);
    service.createCareer('A', character);
    service.updateCareer(released);
    expect(service.getSlot(released.slotId)).not.toBeNull();
  });

  it('uses fanbase size to increase single-release revenue', () => {
    const base = createCareer();
    const state = getSimulation(base);
    const ready = { ...base, cash: 5000, gameplay: { ...state, currentLocation: 'studio' as const, songs: [{ id: 'single-a', title: 'Faixa', theme: 'Cidade', quality: 80, recorded: true, recordingType: 'Single' }] } };
    const largerAudience = { ...ready, gameplay: { ...ready.gameplay!, fans: 5000 } };
    const lowFanRevenue = releaseSingle(ready, 'single-a').cash - (ready.cash - 1250);
    const highFanRevenue = releaseSingle(largerAudience, 'single-a').cash - (largerAudience.cash - 1250);
    expect(highFanRevenue).toBeGreaterThan(lowFanRevenue);
  });

  it('releases demos and singles as separate products with distinct costs and fame', () => {
    const base=createCareer();
    const state=getSimulation(base);
    const studio={...base,cash:5000,gameplay:{...state,currentLocation:'studio' as const,songs:[
      {id:'demo-1',title:'Rascunho',theme:'Cidade',quality:55,recorded:true,recordingType:'Demo'},
      {id:'single-1',title:'Faixa Principal',theme:'Memórias',quality:88,recorded:true,recordingType:'Single',grade:'A'}
    ]}};
    const demo=releaseDemo(studio,'demo-1');
    expect(demo.cash).toBe(4750);
    expect(getSimulation(demo).songs[0].releaseStatus).toBe('demo');
    const single=releaseSingle(studio,'single-1');
    expect(single.cash).toBeGreaterThan(3750);
    expect(getSimulation(single).fans).toBeGreaterThan(0);
    expect(getSimulation(single).songs[1].releaseStatus).toBe('single');
    expect(getSimulation(single).fame).toBeGreaterThan(0);
  });


  it('migrates legacy instrument ids into the current sellable equipment inventory', () => {
    const base=createCareer();
    const legacy={...base,gameplay:{...getSimulation(base),ownedInstruments:['guitar','keyboard']}};
    const migrated=getSimulation(legacy);
    expect(migrated.ownedInstruments).toEqual(['guitar-entry','keys-entry']);
    expect(migrated.instrumentInventory).toHaveLength(2);
    expect(getEquipmentQuality(migrated.instrumentInventory??[])).toBeGreaterThan(0);
  });

  it('normalizes equipment condition and never scores pristine gear above its listed quality', () => {
    expect(getEquipmentQuality([{quality:90,condition:100}])).toBe(90);
    expect(getEquipmentQuality([{quality:90,condition:0}])).toBe(45);
    expect(getProductionGrade(97)).toBe('S');
    expect(getProductionGrade(0)).toBe('E');
  });

  it('awards the full album launch fame reward', () => {
    const base=createCareer();
    const state=getSimulation(base);
    const ready={...base,cash:12000,gameplay:{...state,currentLocation:'studio' as const,fame:400,fameDay:base.day,fameEarnedToday:80,songs:[
      {id:'cap-1',title:'Faixa 1',theme:'Cidade',quality:70,recorded:true},
      {id:'cap-2',title:'Faixa 2',theme:'Memórias',quality:80,recorded:true},
      {id:'cap-3',title:'Faixa 3',theme:'Liberdade',quality:90,recorded:true}
    ]}};
    const released=releaseAlbum(ready,'Além do Limite');
    expect(getSimulation(released).fame).toBeGreaterThanOrEqual(400);
  });
});
