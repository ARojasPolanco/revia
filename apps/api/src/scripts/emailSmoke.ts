import { envs } from '../config/envs.js';
import { logger } from '../config/logger.js';
import {
  mailService,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from '../modules/notifications/email.service.js';

function getRecipient(): string | null {
  const argument = process.argv.find((value) => value.startsWith('--to='));
  const recipient = argument?.slice('--to='.length).trim() || process.env.TEST_EMAIL?.trim();

  return recipient || null;
}

async function run(): Promise<void> {
  const to = getRecipient();

  if (!to) {
    logger.error('Falta el destinatario. Usá npm run email:test -- --to=tu@email.com');
    process.exitCode = 1;
    return;
  }

  if (!envs.RESEND_API_KEY) {
    logger.error('Falta RESEND_API_KEY en apps/api/.env');
    process.exitCode = 1;
    return;
  }

  logger.info('Enviando emails de prueba', {
    to,
    from: envs.EMAIL_FROM,
  });

  const verification = await sendVerificationEmail({
    to,
    name: 'Prueba REVIA',
    token: 'token-de-prueba',
  });

  if (!verification) {
    logger.error('Resend no confirmó el email de verificación');
    process.exitCode = 1;
  }

  const reset = await sendPasswordResetEmail({
    to,
    name: 'Prueba REVIA',
    token: 'token-de-prueba',
  });

  if (!reset) {
    logger.error('Resend no confirmó el email de recuperación');
    process.exitCode = 1;
  }

  const dispute = await mailService.sendDisputeResolvedEmail({
    to,
    name: 'Prueba REVIA',
    title: 'Disputa resuelta',
    body: 'El comprador recibió el reembolso total. El caso quedó cerrado.',
    orderTitle: 'Campera negra',
    disputeId: '00000000-0000-0000-0000-000000000000',
  });

  if (!dispute) {
    logger.error('Resend no confirmó el email de disputa');
    process.exitCode = 1;
  }

  if (verification && reset && dispute) {
    logger.info('Emails de prueba aceptados por Resend', { to });
  }
}

void run();
