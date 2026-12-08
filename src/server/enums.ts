// SQLite no admite enums nativos en Prisma. Estas constantes reemplazan a los enums del esquema:
// los valores son los mismos y se validan en la aplicación (DTOs y servicios).

export const RoleName = {
  USUARIO: 'USUARIO',
  MIEMBRO: 'MIEMBRO',
  LIDER: 'LIDER',
  PASTORAL: 'PASTORAL',
  EDITOR: 'EDITOR',
  ADMIN: 'ADMIN',
} as const;
export type RoleName = (typeof RoleName)[keyof typeof RoleName];

export const EventKind = {
  REUNION: 'REUNION',
  EVENTO: 'EVENTO',
  CONFERENCIA: 'CONFERENCIA',
} as const;
export type EventKind = (typeof EventKind)[keyof typeof EventKind];

export const ContentStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
} as const;
export type ContentStatus = (typeof ContentStatus)[keyof typeof ContentStatus];

export const PrayerStatus = {
  RECIBIDA: 'RECIBIDA',
  ASIGNADA: 'ASIGNADA',
  EN_SEGUIMIENTO: 'EN_SEGUIMIENTO',
  CERRADA: 'CERRADA',
} as const;
export type PrayerStatus = (typeof PrayerStatus)[keyof typeof PrayerStatus];

export const DataRequestKind = {
  EXPORT: 'EXPORT',
  DELETE: 'DELETE',
} as const;
export type DataRequestKind = (typeof DataRequestKind)[keyof typeof DataRequestKind];

export const DataRequestStatus = {
  PENDIENTE: 'PENDIENTE',
  PROCESADA: 'PROCESADA',
} as const;
export type DataRequestStatus = (typeof DataRequestStatus)[keyof typeof DataRequestStatus];

export const NotificationTopic = {
  EVENTS: 'EVENTS',
  SERMONS: 'SERMONS',
  NEWS: 'NEWS',
  PRAYER: 'PRAYER',
} as const;
export type NotificationTopic = (typeof NotificationTopic)[keyof typeof NotificationTopic];

export const PushPlatform = {
  IOS: 'IOS',
  ANDROID: 'ANDROID',
  WEB: 'WEB',
} as const;
export type PushPlatform = (typeof PushPlatform)[keyof typeof PushPlatform];

// Las etiquetas de una prédica se guardan como texto: ",comunidad,identidad,".
export function joinTags(tags: string[] | undefined): string {
  const clean = (tags ?? []).map((t) => t.trim()).filter(Boolean);
  return clean.length ? `,${clean.join(',')},` : '';
}

export function splitTags(stored: string): string[] {
  return stored.split(',').filter(Boolean);
}
