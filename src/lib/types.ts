// Tipos del dominio tal como los entrega la API /api/v1 (fechas en ISO). Los enums viajan en mayúsculas.

export type Role = 'USUARIO' | 'MIEMBRO' | 'LIDER' | 'PASTORAL' | 'EDITOR' | 'ADMIN';

export const ROLE_LABELS: Record<Role, string> = {
  USUARIO: 'Usuario',
  MIEMBRO: 'Miembro',
  LIDER: 'Líder',
  PASTORAL: 'Pastoral',
  EDITOR: 'Editor',
  ADMIN: 'Administrador',
};

export type SessionUser = { id: string; name: string; email: string; roles: Role[] };

export type EventKind = 'REUNION' | 'EVENTO' | 'CONFERENCIA';

export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  REUNION: 'Reunión',
  EVENTO: 'Evento',
  CONFERENCIA: 'Conferencia',
};

export type PrayerStatus = 'RECIBIDA' | 'ASIGNADA' | 'EN_SEGUIMIENTO' | 'CERRADA';

export const PRAYER_STATUS_LABELS: Record<PrayerStatus, string> = {
  RECIBIDA: 'Recibida',
  ASIGNADA: 'Asignada a un responsable',
  EN_SEGUIMIENTO: 'En seguimiento',
  CERRADA: 'Cerrada',
};

export type NotificationPrefs = { events: boolean; sermons: boolean; news: boolean; prayer: boolean };

export type EventItem = {
  id: string;
  title: string;
  kind: EventKind;
  date: string | Date;
  time: string;
  place: string;
  description: string;
  capacity: number;
  organizerId: string | null;
  registeredCount: number;
  remaining: number;
};

export type Attendee = { userId: string; name: string; email: string; phone: string | null; registeredAt: string };

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  roles: Role[];
};

export type NotificationEntry = {
  id: string;
  topic: string;
  title: string;
  body: string;
  recipients: number;
  delivered: number;
  createdAt: string;
};
