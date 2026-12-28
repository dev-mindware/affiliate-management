/**
 * O servidor corre em UTC, mas os períodos são escolhidos e lidos em Angola.
 * Angola usa UTC+1 todo o ano, sem hora de verão, por isso basta um desvio fixo.
 */
const LUANDA_OFFSET_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface CalendarDate {
  year: number;
  /** 0 a 11, como em Date. */
  month: number;
  day: number;
}

/** Dia do calendário em Luanda para um dado instante. */
export function luandaDate(instant: Date): CalendarDate {
  const shifted = new Date(instant.getTime() + LUANDA_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}

/** Instante em que começa um dia em Luanda. Dias e meses fora do intervalo são normalizados. */
export function luandaDayStart(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day) - LUANDA_OFFSET_MS);
}

/** Último milissegundo do dia em Luanda que contém o instante. */
export function luandaDayEnd(instant: Date): Date {
  const { year, month, day } = luandaDate(instant);
  return new Date(luandaDayStart(year, month, day + 1).getTime() - 1);
}

/** Lê YYYY-MM-DD como o início desse dia em Luanda. */
export function parseLuandaDay(value?: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  return luandaDayStart(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function luandaMonthKey(instant: Date): string {
  const { year, month } = luandaDate(instant);
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

export function luandaDayKey(instant: Date): string {
  return `${luandaMonthKey(instant)}-${String(luandaDate(instant).day).padStart(2, "0")}`;
}
