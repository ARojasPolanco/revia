import { beforeEach, describe, expect, it, vi } from 'vitest';

const resendMock = vi.hoisted(() => ({
  send: vi.fn(),
}));

vi.mock('../config/resend.js', () => ({
  resend: {
    emails: {
      send: resendMock.send,
    },
  },
}));

import { mailService } from '../modules/notifications/email.service.js';

beforeEach(() => {
  resendMock.send.mockReset();
  resendMock.send.mockResolvedValue({ data: { id: 'email-test' }, error: null });
});

describe('emails transaccionales', () => {
  it('genera el email de verificación con identidad y link', async () => {
    await mailService.sendVerificationEmail({
      to: 'persona@revia.test',
      name: 'Ana',
      token: 'token-verificacion',
    });

    expect(resendMock.send).toHaveBeenCalledTimes(1);

    const payload = resendMock.send.mock.calls[0]?.[0] as {
      subject: string;
      html: string;
      text: string;
    };

    expect(payload.subject).toContain('Verific');
    expect(payload.html).toContain('/icons/icon-192.png');
    expect(payload.html).toContain('/verificar-email?token=token-verificacion');
    expect(payload.text).toContain('/verificar-email?token=token-verificacion');
  });

  it('conserva el destino de compra en el link de verificación', async () => {
    await mailService.sendVerificationEmail({
      to: 'persona@revia.test',
      name: 'Ana',
      token: 'token-verificacion',
      next: '/publicaciones/listing-1?buy=1',
    });

    const payload = resendMock.send.mock.calls[0]?.[0] as {
      html: string;
      text: string;
    };

    expect(payload.html).toContain(
      '/verificar-email?token=token-verificacion&amp;next=%2Fpublicaciones%2Flisting-1%3Fbuy%3D1'
    );
    expect(payload.text).toContain(
      '/verificar-email?token=token-verificacion&next=%2Fpublicaciones%2Flisting-1%3Fbuy%3D1'
    );
  });

  it('genera el email de recuperación con vencimiento de una hora', async () => {
    await mailService.sendPasswordResetEmail({
      to: 'persona@revia.test',
      name: 'Ana',
      token: 'token-reset',
    });

    const payload = resendMock.send.mock.calls[0]?.[0] as {
      html: string;
      text: string;
    };

    expect(payload.html).toContain('/recuperar?token=token-reset');
    expect(payload.text).toContain('1 hora');
  });
  it('genera el email de resolución de disputa', async () => {
    await mailService.sendDisputeResolvedEmail({
      to: 'persona@revia.test',
      name: 'Ana',
      title: 'Disputa resuelta',
      body: 'Se aprobó el reembolso total.',
      orderTitle: 'Campera puffer gris',
      disputeId: 'dispute-test',
    });

    const payload = resendMock.send.mock.calls[0]?.[0] as {
      subject: string;
      html: string;
      text: string;
    };

    expect(payload.subject).toContain('Disputa resuelta');
    expect(payload.html).toContain('/disputas/dispute-test');
    expect(payload.html).toContain('Campera puffer gris');
    expect(payload.text).toContain('Se aprobó el reembolso total.');
  });
});
