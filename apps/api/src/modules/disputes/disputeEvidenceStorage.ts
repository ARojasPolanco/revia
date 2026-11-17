import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { envs } from '../../config/envs.js';
import { isR2Enabled, uploadObject } from '../../config/r2.js';
import { ensureDisputeDir } from '../../config/uploads.js';
import { AppError } from '../../errors/appError.js';

export async function saveDisputeEvidenceImage(
  disputeId: string,
  file: Express.Multer.File
): Promise<string> {
  const filename = `${randomUUID()}.webp`;

  let processed: Buffer;

  try {
    processed = await sharp(file.buffer)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError('No pudimos procesar la imagen. Probá con otro archivo.', 422);
  }

  try {
    if (isR2Enabled) {
      return await uploadObject(`disputes/${disputeId}/${filename}`, processed, 'image/webp');
    }

    const directory = ensureDisputeDir(disputeId);
    await fs.writeFile(path.join(directory, filename), processed);
    return `${envs.API_URL}/uploads/disputes/${disputeId}/${filename}`;
  } catch {
    throw new AppError('No pudimos procesar la imagen. Probá con otro archivo.', 422);
  }
}
