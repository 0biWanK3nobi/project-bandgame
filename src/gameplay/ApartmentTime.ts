import type { ApartmentState, CareerSave } from '../data/types';

export interface CalendarDate { year: number; month: number; day: number; monthName: string; formatted: string; }

const MONTH_NAMES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const isLeapYear = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

/** Converts career day 1 to 1 January, year 1, using the Gregorian calendar. */
export function getCalendarDate(dayNumber: number): CalendarDate {
  let remaining = Math.max(1, Math.floor(Number.isFinite(dayNumber) ? dayNumber : 1)) - 1;
  let year = 1;
  while (remaining >= (isLeapYear(year) ? 366 : 365)) { remaining -= isLeapYear(year) ? 366 : 365; year += 1; }
  const monthLengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let month = 0;
  while (remaining >= monthLengths[month]) { remaining -= monthLengths[month]; month += 1; }
  const day = remaining + 1;
  const monthName = MONTH_NAMES[month];
  return { year, month: month + 1, day, monthName, formatted: `${day} de ${monthName} do ano ${year}` };
}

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


/** Returns the career day reached after advancing an exact number of calendar months. */
export function getDayNumberAfterMonths(dayNumber: number, months: number): number {
  if (!Number.isInteger(months) || months < 0) {
    throw new RangeError('O avanço de meses deve ser um número inteiro não negativo.');
  }
  const current = getCalendarDate(dayNumber);
  const absoluteMonth = (current.year - 1) * 12 + (current.month - 1) + months;
  const targetYear = Math.floor(absoluteMonth / 12) + 1;
  const targetMonth = absoluteMonth % 12;
  const leap = isLeapYear(targetYear);
  const monthLengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const targetDay = Math.min(current.day, monthLengths[targetMonth]);
  let daysBeforeYear = 0;
  for (let year = 1; year < targetYear; year += 1) daysBeforeYear += isLeapYear(year) ? 366 : 365;
  let daysBeforeMonth = 0;
  for (let month = 0; month < targetMonth; month += 1) daysBeforeMonth += monthLengths[month];
  return daysBeforeYear + daysBeforeMonth + targetDay;
}

/** Advances the in-game calendar without counting travel time as active player playtime. */
export function advanceCareerMonths(save: CareerSave, months: number): CareerSave {
  return {
    ...save,
    day: getDayNumberAfterMonths(save.day, months),
    updatedAt: new Date().toISOString()
  };
}
