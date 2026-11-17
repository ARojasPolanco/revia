import 'dotenv/config';
import sharp from 'sharp';
import { deleteObject, isR2Enabled, uploadObject } from '../config/r2.js';

async function main(): Promise<void> {
  if (!isR2Enabled) {
    console.error('R2 no está configurado (revisá las cinco variables R2_*).');
    process.exit(1);
  }

  const key = `_smoke/r2-${Date.now()}.webp`;
  const buffer = await sharp({
    create: { width: 64, height: 64, channels: 3, background: '#0f766e' },
  })
    .webp()
    .toBuffer();

  const url = await uploadObject(key, buffer, 'image/webp');
  const response = await fetch(url);

  if (!response.ok) {
    console.error(`Falló la lectura pública: ${response.status} ${url}`);
    process.exit(1);
  }

  await deleteObject(key);
  console.log(`R2 OK: subida, lectura pública (${response.status}) y borrado correctos.`);
}

main().catch((error: unknown) => {
  console.error('R2 smoke falló:', error instanceof Error ? error.message : error);
  process.exit(1);
});
