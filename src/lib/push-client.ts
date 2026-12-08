'use client';

import { api } from './api-client';

// Suscripción Web Push del navegador (opt-in: sólo se pide permiso cuando el usuario activa un aviso).
const ENDPOINT_KEY = 'ttl.push.endpoint';

export type PushOutcome = 'subscribed' | 'unsupported' | 'denied' | 'not-configured';

function base64UrlToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export async function ensurePushSubscription(): Promise<PushOutcome> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'unsupported';
  }
  const publicKey =
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    (await api<{ publicKey: string | null }>('/notifications/vapid-public-key').catch(() => ({ publicKey: null }))).publicKey;
  if (!publicKey) return 'not-configured';

  const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') return 'denied';

  const registration = (await navigator.serviceWorker.getRegistration('/')) ?? (await navigator.serviceWorker.register('/sw.js', { scope: '/' }));
  await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(publicKey) }));

  const json = subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await api('/notifications/devices', {
    method: 'POST',
    body: { platform: 'WEB', subscription: { endpoint: json.endpoint, keys: json.keys } },
  });
  try {
    localStorage.setItem(ENDPOINT_KEY, json.endpoint);
  } catch {
    // Almacenamiento no disponible: no es crítico.
  }
  return 'subscribed';
}

// Al cerrar sesión, el dispositivo deja de recibir avisos de esta cuenta.
export async function removePushSubscription(): Promise<void> {
  let endpoint: string | null = null;
  try {
    endpoint = localStorage.getItem(ENDPOINT_KEY);
    localStorage.removeItem(ENDPOINT_KEY);
  } catch {
    return;
  }
  if (!endpoint) return;
  await api('/notifications/devices', { method: 'DELETE', body: { token: endpoint } }).catch(() => undefined);
  const registration = await navigator.serviceWorker?.getRegistration('/');
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe().catch(() => undefined);
}

export function pushOutcomeMessage(outcome: PushOutcome): string | null {
  if (outcome === 'unsupported') return 'Guardamos tu preferencia. Este navegador no admite notificaciones; instalá la app desde el navegador del teléfono para recibirlas.';
  if (outcome === 'denied') return 'Guardamos tu preferencia, pero el navegador bloqueó las notificaciones. Podés habilitarlas en la configuración del sitio.';
  if (outcome === 'not-configured') return 'Guardamos tu preferencia. Las notificaciones push todavía no están configuradas en el servidor.';
  return null;
}
