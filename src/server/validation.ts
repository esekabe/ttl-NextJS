import { z } from 'zod';

import { BadRequest } from './errors';
import {
  ContentStatus,
  DataRequestKind,
  DataRequestStatus,
  EventKind,
  NotificationTopic,
  PrayerStatus,
  PushPlatform,
  RoleName,
} from './enums';

// Reemplaza a class-validator + ValidationPipe({ whitelist, forbidNonWhitelisted, transform }).
// Los objetos son estrictos: una propiedad desconocida es un error, igual que en la API NestJS.
z.config(z.locales.es());

const values = <T extends Record<string, string>>(e: T) => Object.values(e) as [T[keyof T], ...T[keyof T][]];

const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, message);
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/, 'La fecha debe tener formato AAAA-MM-DD.')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'La fecha no es válida.');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener formato HH:mm.');
const httpsUrl = (message: string) => z.url({ protocol: /^https$/, error: message });
const uuid = (message: string) => z.uuid(message);

// ---- Comunes ----

export const pagination = {
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
};
export const PaginationQuery = z.strictObject(pagination);
export type PaginationQuery = z.infer<typeof PaginationQuery>;

export function pageOf(query: PaginationQuery): { take: number; skip: number } {
  return { take: query.limit ?? 20, skip: query.offset ?? 0 };
}

// ---- Auth ----

const email = z
  .string('Ingresá un email válido.')
  .trim()
  .toLowerCase()
  .max(254, 'Ingresá un email válido.')
  .pipe(z.email({ pattern: z.regexes.unicodeEmail, error: 'Ingresá un email válido.' }));
const newPassword = z
  .string('Ingresá una contraseña.')
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(128, 'La contraseña no puede superar los 128 caracteres.');

export const RegisterInput = z.strictObject({
  name: text(2, 120, 'El nombre debe tener entre 2 y 120 caracteres.'),
  email,
  password: newPassword,
});
export const LoginInput = z.strictObject({
  email,
  password: z.string('Ingresá tu contraseña.').min(1, 'Ingresá tu contraseña.').max(128, 'Ingresá tu contraseña.'),
});
export const ForgotPasswordInput = z.strictObject({ email });
export const ResetPasswordInput = z.strictObject({
  token: z.string().min(20, 'El enlace no es válido.').max(200, 'El enlace no es válido.'),
  password: newPassword,
});

// ---- Usuarios ----

export const UpdateProfileInput = z.strictObject({
  name: text(2, 120, 'El nombre debe tener entre 2 y 120 caracteres.').optional(),
  phone: z
    .union([z.string().trim().regex(/^(\+?[0-9 ()-]{6,20})?$/, 'El teléfono no tiene un formato válido.'), z.null()])
    .optional(),
});
export const UpdatePreferencesInput = z.strictObject({
  events: z.boolean('El valor de "events" debe ser verdadero o falso.').optional(),
  sermons: z.boolean('El valor de "sermons" debe ser verdadero o falso.').optional(),
  news: z.boolean('El valor de "news" debe ser verdadero o falso.').optional(),
  prayer: z.boolean('El valor de "prayer" debe ser verdadero o falso.').optional(),
});
export const DataRequestInput = z.strictObject({
  kind: z.enum(values(DataRequestKind), 'El tipo de solicitud debe ser EXPORT o DELETE.'),
  reason: z.string().max(300, 'El motivo no puede superar los 300 caracteres.').optional(),
});

// ---- Agenda ----

const eventFields = {
  title: text(3, 120, 'El título debe tener entre 3 y 120 caracteres.'),
  kind: z.enum(values(EventKind), 'El tipo debe ser REUNION, EVENTO o CONFERENCIA.'),
  date: isoDate,
  time: hhmm,
  place: text(3, 160, 'El lugar debe tener entre 3 y 160 caracteres.'),
  description: z.string().trim().max(2000, 'La descripción no puede superar los 2000 caracteres.'),
  capacity: z.coerce
    .number('El cupo debe ser un número.')
    .int('El cupo debe ser un número entero.')
    .min(1, 'El cupo debe estar entre 1 y 10000.')
    .max(10000, 'El cupo debe estar entre 1 y 10000.'),
  // Líder responsable de la actividad. Debe tener el rol LIDER.
  organizerId: uuid('El responsable indicado no es válido.').optional(),
};
export const ListEventsQuery = z.strictObject({
  ...pagination,
  kind: z.enum(values(EventKind), 'El tipo debe ser REUNION, EVENTO o CONFERENCIA.').optional(),
  from: isoDate.optional(),
});
export const CreateEventInput = z.strictObject(eventFields);
export const UpdateEventInput = z.strictObject(eventFields).partial();
export type CreateEventInput = z.infer<typeof CreateEventInput>;
export type UpdateEventInput = z.infer<typeof UpdateEventInput>;

// ---- Contenido ----

const tags = z
  .array(z.string().trim().min(1, 'Cada etiqueta debe tener entre 1 y 40 caracteres.').max(40, 'Cada etiqueta debe tener entre 1 y 40 caracteres.'))
  .max(10, 'Como máximo 10 etiquetas.');
const sermonFields = {
  title: text(3, 160, 'El título debe tener entre 3 y 160 caracteres.'),
  series: text(2, 120, 'La serie debe tener entre 2 y 120 caracteres.'),
  speaker: text(2, 120, 'El predicador debe tener entre 2 y 120 caracteres.'),
  date: isoDate,
  summary: z.string().trim().max(1000, 'El resumen no puede superar los 1000 caracteres.'),
  tags: tags.optional(),
  // Enlace a la plataforma oficial (YouTube u otra).
  videoUrl: httpsUrl('El enlace del video debe ser una URL https válida.'),
  thumbnailUrl: httpsUrl('La miniatura debe ser una URL https válida.').optional(),
};
export const ListSermonsQuery = z.strictObject({
  ...pagination,
  q: z.string().trim().max(100).optional(),
  tag: z.string().trim().max(60).optional(),
  series: z.string().trim().max(120).optional(),
  speaker: z.string().trim().max(120).optional(),
  // Sólo editores y administradores pueden pedir DRAFT.
  status: z.enum(values(ContentStatus), 'El estado debe ser DRAFT o PUBLISHED.').optional(),
});
export const CreateSermonInput = z.strictObject(sermonFields);
export const UpdateSermonInput = z.strictObject(sermonFields).partial();
export type ListSermonsQuery = z.infer<typeof ListSermonsQuery>;
export type CreateSermonInput = z.infer<typeof CreateSermonInput>;
export type UpdateSermonInput = z.infer<typeof UpdateSermonInput>;

const newsFields = {
  title: text(3, 160, 'El título debe tener entre 3 y 160 caracteres.'),
  body: text(3, 5000, 'El texto debe tener entre 3 y 5000 caracteres.'),
};
export const CreateNewsInput = z.strictObject(newsFields);
export const UpdateNewsInput = z.strictObject(newsFields).partial();

export const PublishInput = z.strictObject({
  // Si es true, se envía una notificación push a quienes aceptaron ese tipo de aviso.
  notify: z.boolean('El valor de "notify" debe ser verdadero o falso.').optional(),
});

export const SetLiveInput = z.strictObject({
  isLive: z.boolean('Indicá si la transmisión está activa.'),
  title: z.string().trim().max(120, 'El título no puede superar los 120 caracteres.').optional(),
  url: httpsUrl('El enlace de la transmisión debe ser una URL https válida.').optional(),
});

// ---- Oración ----

export const CreatePrayerRequestInput = z.strictObject({
  text: text(10, 1000, 'La petición debe tener entre 10 y 1000 caracteres.'),
  contactRequested: z.boolean().optional(),
  // Compartir con la comunidad sólo con consentimiento explícito (por defecto, no).
  shareWithCommunity: z.boolean().optional(),
});
export const UpdateConsentInput = z.strictObject({
  shareWithCommunity: z.boolean('Indicá si querés compartir la petición.'),
});
export const UpdatePrayerStatusInput = z.strictObject({
  status: z.enum(values(PrayerStatus), 'El estado no es válido.'),
  note: z.string().trim().max(500, 'La nota no puede superar los 500 caracteres.').optional(),
});
export const AssignPrayerInput = z.strictObject({
  pastoralUserId: uuid('El responsable indicado no es válido.'),
});
export const CreatePrayerSlotInput = z.strictObject({
  day: text(3, 60, 'El día debe tener entre 3 y 60 caracteres.'),
  time: hhmm,
  title: text(3, 120, 'El título debe tener entre 3 y 120 caracteres.'),
  place: text(3, 160, 'El lugar debe tener entre 3 y 160 caracteres.'),
});

// ---- Notificaciones ----

// Token de Expo Push (app nativa): ExponentPushToken[xxxxx] o ExpoPushToken[xxxxx]
const EXPO_TOKEN = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/;

export const RegisterDeviceInput = z.union([
  // App nativa (Expo): igual que en la API original.
  z.strictObject({
    token: z.string().max(255).regex(EXPO_TOKEN, 'El token push no tiene un formato válido de Expo.'),
    platform: z.enum([PushPlatform.IOS, PushPlatform.ANDROID, PushPlatform.WEB]),
  }),
  // Navegador (Web Push): la suscripción que devuelve PushManager.subscribe().
  z.strictObject({
    platform: z.literal(PushPlatform.WEB),
    subscription: z.object({
      endpoint: httpsUrl('La suscripción push no es válida.').max(1000),
      keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
    }),
  }),
], { error: 'El dispositivo push no tiene un formato válido.' });
export type RegisterDeviceInput = z.infer<typeof RegisterDeviceInput>;

export const BroadcastInput = z.strictObject({
  topic: z.enum(values(NotificationTopic), 'El tipo de aviso no es válido.'),
  title: z.string().min(3, 'El título debe tener entre 3 y 80 caracteres.').max(80, 'El título debe tener entre 3 y 80 caracteres.'),
  body: z.string().min(3, 'El mensaje debe tener entre 3 y 240 caracteres.').max(240, 'El mensaje debe tener entre 3 y 240 caracteres.'),
});
export type BroadcastInput = z.infer<typeof BroadcastInput>;

// ---- Administración ----

export const ListUsersQuery = z.strictObject({
  ...pagination,
  q: z.string().trim().max(120).optional(),
  role: z.enum(values(RoleName), 'El rol no es válido.').optional(),
});
export const SetRolesInput = z.strictObject({
  roles: z
    .array(z.enum(values(RoleName), 'El rol no es válido.'))
    .min(1, 'Cada persona necesita al menos un rol.')
    .max(6, 'Hay roles repetidos.'),
});
export const SetUserStatusInput = z.strictObject({
  isActive: z.boolean('Indicá si la cuenta está activa.'),
});
export const ListPrayerAdminQuery = z.strictObject({
  ...pagination,
  status: z.enum(values(PrayerStatus), 'El estado no es válido.').optional(),
});
export const ListDataRequestsQuery = z.strictObject({
  ...pagination,
  status: z.enum(values(DataRequestStatus), 'El estado no es válido.').optional(),
});
export const ProcessDataRequestInput = z.strictObject({
  status: z.literal('PROCESADA', 'El estado debe ser PROCESADA.'),
  note: z.string().trim().max(300, 'La nota no puede superar los 300 caracteres.').optional(),
});
export const AuditQuery = z.strictObject({
  ...pagination,
  action: z.string().trim().max(60).optional(),
});

// ---- Ayudantes ----

// Valida y devuelve los datos limpios, o lanza un 400 con la lista de mensajes (como NestJS).
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  throw BadRequest(
    result.error.issues.map((issue) => {
      if (issue.code === 'unrecognized_keys') return `No se permite la propiedad ${issue.keys.join(', ')}.`;
      // Los mensajes propios son oraciones completas; los de zod se acompañan del campo.
      if (issue.message.endsWith('.') || issue.path.length === 0) return issue.message;
      return `${issue.path.join('.')}: ${issue.message}`;
    }),
  );
}

export function parseUuid(value: string): string {
  if (!z.uuid().safeParse(value).success) throw BadRequest('Validation failed (uuid is expected)');
  return value;
}

export function queryObject(url: URL): Record<string, string> {
  return Object.fromEntries(url.searchParams.entries());
}
