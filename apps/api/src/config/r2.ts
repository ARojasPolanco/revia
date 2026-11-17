import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { envs, isProduction, isTest } from './envs.js';
import { logger } from './logger.js';

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

function loadR2Config(): R2Config | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = envs;

  if (
    !R2_ACCOUNT_ID ||
    !R2_ACCESS_KEY_ID ||
    !R2_SECRET_ACCESS_KEY ||
    !R2_BUCKET ||
    !R2_PUBLIC_URL
  ) {
    return null;
  }

  return {
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    bucket: R2_BUCKET,
    publicUrl: R2_PUBLIC_URL.replace(/\/+$/, ''),
  };
}

const r2Config = loadR2Config();

export const isR2Enabled = r2Config !== null && !isTest;

const client = r2Config
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${r2Config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: r2Config.accessKeyId,
        secretAccessKey: r2Config.secretAccessKey,
      },
    })
  : null;

if (isProduction && !r2Config) {
  logger.warn('R2 no está configurado: las imágenes se guardarán en disco efímero.');
}

function requireClient(): { client: S3Client; config: R2Config } {
  if (!client || !r2Config || !isR2Enabled) {
    throw new Error('R2 no está habilitado en este entorno.');
  }

  return { client, config: r2Config };
}

export function buildPublicUrl(key: string): string {
  const { config } = requireClient();
  return `${config.publicUrl}/${key.replace(/^\/+/, '')}`;
}

export async function uploadObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const { client: s3, config } = requireClient();

  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );

  return buildPublicUrl(key);
}

export async function deleteObject(key: string): Promise<void> {
  const { client: s3, config } = requireClient();

  await s3.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    })
  );
}
