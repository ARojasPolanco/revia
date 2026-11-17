import { apiFetch } from './api';

export type PushState = 'unsupported' | 'unavailable' | 'denied' | 'subscribed' | 'available';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getPushState(): Promise<PushState> {
  if (!isPushSupported()) {
    return 'unsupported';
  }

  const config = await apiFetch<{ enabled: boolean; publicKey: string | null }>('/push/public-key');

  if (!config.enabled) {
    return 'unavailable';
  }

  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = registration ? await registration.pushManager.getSubscription() : null;

  if (subscription && config.publicKey && subscriptionMatchesKey(subscription, config.publicKey)) {
    return 'subscribed';
  }

  if (Notification.permission === 'denied') {
    return 'denied';
  }

  return 'available';
}

export async function enablePush(): Promise<void> {
  if (!isPushSupported()) {
    throw new Error('Este navegador no soporta notificaciones push.');
  }

  const permission = await Notification.requestPermission();

  if (permission !== 'granted') {
    throw new Error('No diste permiso para mostrar notificaciones.');
  }

  const config = await apiFetch<{ enabled: boolean; publicKey: string | null }>('/push/public-key');

  if (!config.enabled || !config.publicKey) {
    throw new Error('Las notificaciones push no están configuradas en este entorno.');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  let existing = await registration.pushManager.getSubscription();

  if (existing && !subscriptionMatchesKey(existing, config.publicKey)) {
    await existing.unsubscribe();
    existing = null;
  }

  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.publicKey),
    }));
  const payload = subscription.toJSON();

  if (!payload.endpoint || !payload.keys?.p256dh || !payload.keys.auth) {
    await subscription.unsubscribe();
    throw new Error('No se pudo preparar la suscripción push.');
  }

  await apiFetch('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: payload.endpoint,
      keys: {
        p256dh: payload.keys.p256dh,
        auth: payload.keys.auth,
      },
    }),
  });
}

export async function syncPushSubscription(): Promise<boolean> {
  if (!isPushSupported()) {
    return false;
  }

  const config = await apiFetch<{ enabled: boolean; publicKey: string | null }>('/push/public-key');

  if (!config.enabled || !config.publicKey) {
    return false;
  }

  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = registration ? await registration.pushManager.getSubscription() : null;

  if (!subscription || !subscriptionMatchesKey(subscription, config.publicKey)) {
    return false;
  }

  const payload = subscription.toJSON();

  if (!payload.endpoint || !payload.keys?.p256dh || !payload.keys.auth) {
    return false;
  }

  await apiFetch('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: payload.endpoint,
      keys: {
        p256dh: payload.keys.p256dh,
        auth: payload.keys.auth,
      },
    }),
  });

  return true;
}

export async function disablePush(): Promise<void> {
  if (!isPushSupported()) {
    return;
  }

  const registration = await navigator.serviceWorker.getRegistration('/');
  const subscription = registration ? await registration.pushManager.getSubscription() : null;

  if (!subscription) {
    return;
  }

  const endpoint = subscription.endpoint;

  try {
    await apiFetch('/push/subscribe', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint }),
    });
  } finally {
    await subscription.unsubscribe();
  }
}

function subscriptionMatchesKey(subscription: PushSubscription, publicKey: string): boolean {
  const current = subscription.options.applicationServerKey;

  if (!current) {
    return false;
  }

  const actual = new Uint8Array(current);
  const expected = new Uint8Array(urlBase64ToUint8Array(publicKey));

  if (actual.length !== expected.length) {
    return false;
  }

  return actual.every((value, index) => value === expected[index]);
}

function urlBase64ToUint8Array(value: string): ArrayBuffer {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);

  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }

  return buffer;
}
export async function sendTestPush(): Promise<{
  sent: number;
  failed: number;
  pruned: number;
}> {
  return apiFetch('/push/test', { method: 'POST' });
}
