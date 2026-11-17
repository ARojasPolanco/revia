import { sendNotification, setVapidDetails } from 'web-push';
import { envs } from './envs.js';
import { logger } from './logger.js';

const publicKey = envs.VAPID_PUBLIC_KEY?.trim() ?? '';
const privateKey = envs.VAPID_PRIVATE_KEY?.trim() ?? '';
let configured = false;

if (publicKey && privateKey) {
  try {
    setVapidDetails(envs.VAPID_SUBJECT, publicKey, privateKey);
    configured = true;
  } catch (error) {
    logger.error('Configuración VAPID inválida', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export function isPushConfigured(): boolean {
  return configured;
}

export function getVapidPublicKey(): string | null {
  return configured ? publicKey : null;
}

export { sendNotification };
