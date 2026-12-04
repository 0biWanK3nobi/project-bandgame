import type { ApartmentState, CareerSave } from '../data/types';

export interface ApartmentTimeAdvance {
  save: CareerSave;
  apartment: ApartmentState;
}

/** Advances the apartment clock and the career calendar together. */
export function advanceApartmentTime(
  save: CareerSave,
  apartment: ApartmentState,
  minutes: number
): ApartmentTimeAdvance {
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new RangeError('O avanço de tempo deve ser um número inteiro não negativo.');
  }

  const totalMinutes = apartment.clockMinutes + minutes;
  const elapsedDays = Math.floor(totalMinutes / 1440);
  const nextApartment = { ...apartment, clockMinutes: totalMinutes % 1440 };

  return {
    save: {
      ...save,
      day: save.day + elapsedDays,
      playTimeSeconds: save.playTimeSeconds + minutes * 60
    },
    apartment: nextApartment
  };
}
