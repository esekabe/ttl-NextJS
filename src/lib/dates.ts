// Formato de fechas en español. Las fechas de calendario (eventos, prédicas) se guardan a medianoche UTC:
// se leen siempre como AAAA-MM-DD para que no se corran de día por la zona horaria del navegador.

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function isoDay(value: string | Date): string {
  return (typeof value === 'string' ? value : value.toISOString()).slice(0, 10);
}

function parts(value: string | Date): { year: number; month: number; day: number } {
  const [year, month, day] = isoDay(value).split('-').map(Number);
  return { year, month, day };
}

export function formatDate(value: string | Date): string {
  const { year, month, day } = parts(value);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday} ${day} ${MONTHS[month - 1]}`;
}

export function formatLongDate(value: string | Date): string {
  const { day, month, year } = parts(value);
  return `${day} de ${MONTHS[month - 1]} de ${year}`;
}

// Fecha y hora de un instante (auditoría, inscripciones), en hora de Córdoba.
export function formatDateTime(value: string | Date): string {
  return new Date(value).toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Cordoba',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
