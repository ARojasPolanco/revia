import bcrypt from 'bcryptjs';
import { envs } from '../config/envs.js';
import { logger } from '../config/logger.js';
import { sequelize } from '../config/database.js';
import { User } from '../modules/users/user.model.js';

const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 128;

async function seedAdmin(): Promise<void> {
  const email = envs.ADMIN_EMAIL?.trim().toLowerCase();
  const password = envs.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Configurá ADMIN_EMAIL y ADMIN_PASSWORD en apps/api/.env antes de ejecutar seed:admin.'
    );
  }

  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ where: { email } });
  const now = new Date();

  if (existing) {
    await existing.update({
      passwordHash,
      role: 'admin',
      emailVerified: true,
      emailVerifiedAt: existing.emailVerifiedAt ?? now,
      isSuspended: false,
      isDeleted: false,
      onboardingCompleted: true,
      acceptedTermsAt: existing.acceptedTermsAt ?? now,
      passwordChangedAt: now,
    });

    logger.info('Admin actualizado', { email, userId: existing.id });
    return;
  }

  const created = await User.create({
    email,
    passwordHash,
    fullName: 'Administrador de REBIA',
    birthDate: null,
    role: 'admin',
    emailVerified: true,
    emailVerifiedAt: now,
    isSuspended: false,
    acceptedTermsAt: now,
    onboardingCompleted: true,
    kycStatus: 'not_started',
    isDeleted: false,
    passwordChangedAt: now,
  });

  logger.info('Admin creado', { email, userId: created.id });
}

async function run(): Promise<void> {
  try {
    await sequelize.authenticate();
    await seedAdmin();
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    logger.error('Falló el seed de admin', {
      error: error instanceof Error ? error.message : String(error),
    });
    await sequelize.close().catch(() => undefined);
    process.exit(1);
  }
}

void run();
