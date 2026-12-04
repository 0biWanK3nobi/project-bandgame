import { describe, expect, it } from 'vitest';
import { DEFAULT_APARTMENT_STATE, type CareerSave } from '../src/data/types';
import { advanceApartmentTime } from '../src/gameplay/ApartmentTime';

const save = {
  schemaVersion: 1, slotId: 'A', character: {} as CareerSave['character'],
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  day: 1, cash: 250, reputation: 0, careerStage: 'Desconhecido', playTimeSeconds: 0
} satisfies CareerSave;

describe('apartment time progression', () => {
  it('does not advance the day twice when sleeping after midnight', () => {
    const apartment = { ...DEFAULT_APARTMENT_STATE, clockMinutes: 2 * 60 };
    const result = advanceApartmentTime(save, apartment, 6 * 60);
    expect(result.save.day).toBe(1);
    expect(result.apartment.clockMinutes).toBe(8 * 60);
    expect(result.save.playTimeSeconds).toBe(6 * 60 * 60);
  });

  it('advances exactly one day when sleeping from daytime', () => {
    const apartment = { ...DEFAULT_APARTMENT_STATE, clockMinutes: 9 * 60 };
    const minutesUntilNextMorning = 1440 - apartment.clockMinutes + 8 * 60;
    const result = advanceApartmentTime(save, apartment, minutesUntilNextMorning);
    expect(result.save.day).toBe(2);
    expect(result.apartment.clockMinutes).toBe(8 * 60);
  });

  it('handles crossing midnight during a short action', () => {
    const apartment = { ...DEFAULT_APARTMENT_STATE, clockMinutes: 23 * 60 + 50 };
    const result = advanceApartmentTime(save, apartment, 30);
    expect(result.save.day).toBe(2);
    expect(result.apartment.clockMinutes).toBe(20);
  });

  it('rejects invalid time increments', () => {
    expect(() => advanceApartmentTime(save, DEFAULT_APARTMENT_STATE, -1)).toThrow(RangeError);
    expect(() => advanceApartmentTime(save, DEFAULT_APARTMENT_STATE, 1.5)).toThrow(RangeError);
  });
});
