import * as webpush from 'web-push';

import { PushPlatform } from './enums';

// Dos canales de envío:
// - Web Push (estándar W3C con claves VAPID) para la PWA en el navegador.
// - Expo Push Service para la app nativa ttl-comunidad, si se sigue usando.

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const CHUNK_SIZE = 100;

export interface PushTarget {
  token: string; // endpoint Web Push o token de Expo
  platform: string;
  p256dh: string | null;
  auth: string | null;
}

export interface PushMessage {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface PushResult {
  delivered: number;
  invalidTokens: string[];
}

function isWebPush(target: PushTarget): boolean {
  return target.platform === PushPlatform.WEB && !!target.p256dh && !!target.auth;
}

function pushDisabled(): boolean {
  return process.env.NODE_ENV === 'test';
}

export async function sendPush(targets: PushTarget[], message: PushMessage): Promise<PushResult> {
  const result: PushResult = { delivered: 0, invalidTokens: [] };
  if (targets.length === 0) return result;
  if (pushDisabled()) return result;

  const web = targets.filter(isWebPush);
  const expo = targets.filter((target) => !isWebPush(target));
  await Promise.all([sendWeb(web, message, result), sendExpo(expo, message, result)]);
  return result;
}

let vapidConfigured = false;

function configureVapid(): boolean {
  if (vapidConfigured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:contacto@tomatulugar.com', publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

async function sendWeb(targets: PushTarget[], message: PushMessage, result: PushResult): Promise<void> {
  if (targets.length === 0) return;
  if (!configureVapid()) {
    console.warn(`Web Push sin configurar (faltan claves VAPID): ${targets.length} mensajes no enviados.`);
    return;
  }
  const payload = JSON.stringify({ title: message.title, body: message.body, data: message.data ?? {} });
  await Promise.all(
    targets.map(async (target) => {
      try {
        await webpush.sendNotification(
          { endpoint: target.token, keys: { p256dh: target.p256dh!, auth: target.auth! } },
          payload,
          { TTL: 60 * 60 * 24 },
        );
        result.delivered += 1;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // 404/410: la suscripción ya no existe en el navegador.
        if (status === 404 || status === 410) result.invalidTokens.push(target.token);
        else console.error(`Error al enviar Web Push: ${status ?? (error as Error).name}`);
      }
    }),
  );
}

interface ExpoTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

async function sendExpo(targets: PushTarget[], message: PushMessage, result: PushResult): Promise<void> {
  if (targets.length === 0) return;
  if (process.env.EXPO_PUSH_ENABLED === 'false') {
    console.warn(`Expo Push deshabilitado: ${targets.length} mensajes no enviados.`);
    return;
  }
  const accessToken = process.env.EXPO_ACCESS_TOKEN;
  for (let i = 0; i < targets.length; i += CHUNK_SIZE) {
    const chunk = targets.slice(i, i + CHUNK_SIZE);
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(
          chunk.map((target) => ({
            to: target.token,
            title: message.title,
            body: message.body,
            data: message.data,
            sound: 'default',
          })),
        ),
      });
      if (!response.ok) {
        console.error(`Expo Push respondió ${response.status}.`);
        continue;
      }
      const payload = (await response.json()) as { data?: ExpoTicket[] };
      (payload.data ?? []).forEach((ticket, index) => {
        if (ticket.status === 'ok') result.delivered += 1;
        else if (ticket.details?.error === 'DeviceNotRegistered') result.invalidTokens.push(chunk[index].token);
      });
    } catch (error) {
      console.error(`Error al enviar Expo Push: ${(error as Error).name}`);
    }
  }
}
