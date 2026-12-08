// Utilidades de calendario sobre fechas AAAA-MM-DD (sin zona horaria: siempre se calcula en UTC).
// La semana empieza el lunes, como en Argentina.

export type View = 'mes' | 'semana' | 'lista';

export const WEEKDAYS_SHORT = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
export const WEEKDAYS_MINI = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function isValidDay(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime()) && toDay(toDate(value)) === value;
}

// "Hoy" en Córdoba (UTC-3), para que el resaltado no cambie de día según el servidor.
export function todayCordoba(now = new Date()): string {
  return toDay(new Date(now.getTime() - 3 * 60 * 60 * 1000));
}

export function addDays(day: string, amount: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDay(date);
}

export function addMonths(day: string, amount: number): string {
  const date = toDate(day);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return toDay(target);
}

export function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function startOfWeek(day: string): string {
  const weekday = (toDate(day).getUTCDay() + 6) % 7; // lunes = 0
  return addDays(day, -weekday);
}

export function sameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

export function dayNumber(day: string): number {
  return Number(day.slice(8, 10));
}

// Grilla de un mes: semanas completas de lunes a domingo (5 o 6 filas).
export function monthGrid(day: string): string[][] {
  const first = startOfMonth(day);
  const start = startOfWeek(first);
  const nextMonth = startOfMonth(addMonths(first, 1));
  const weeks: string[][] = [];
  let cursor = start;
  while (cursor < nextMonth || weeks.length === 0) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

export function weekDays(day: string): string[] {
  const start = startOfWeek(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function monthTitle(day: string): string {
  const date = toDate(day);
  return `${MONTHS[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

export function weekTitle(day: string): string {
  const [first, last] = [startOfWeek(day), addDays(startOfWeek(day), 6)];
  const a = toDate(first);
  const b = toDate(last);
  if (a.getUTCMonth() === b.getUTCMonth()) return monthTitle(first);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  return `${MONTHS_SHORT[a.getUTCMonth()]}${sameYear ? '' : ` ${a.getUTCFullYear()}`} – ${MONTHS_SHORT[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}

export function longDayTitle(day: string): string {
  const date = toDate(day);
  return `${WEEKDAYS_LONG[date.getUTCDay()]} ${date.getUTCDate()} de ${MONTHS[date.getUTCMonth()]}`;
}

export function weekdayShort(day: string): string {
  return WEEKDAYS_SHORT[(toDate(day).getUTCDay() + 6) % 7];
}

export function monthShort(day: string): string {
  return MONTHS_SHORT[toDate(day).getUTCMonth()];
}

// Rango de fechas que hay que consultar para cada vista ([from, to) con `to` exclusivo).
export function rangeFor(view: View, day: string): { from: string; to: string } {
  if (view === 'semana') {
    const from = startOfWeek(day);
    return { from, to: addDays(from, 7) };
  }
  if (view === 'lista') {
    const from = startOfMonth(day);
    return { from, to: startOfMonth(addMonths(from, 1)) };
  }
  const weeks = monthGrid(day);
  return { from: weeks[0][0], to: addDays(weeks[weeks.length - 1][6], 1) };
}

// Fecha a la que llevan las flechas anterior / siguiente.
export function shift(view: View, day: string, direction: 1 | -1): string {
  return view === 'semana' ? addDays(day, 7 * direction) : addMonths(day, direction);
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
