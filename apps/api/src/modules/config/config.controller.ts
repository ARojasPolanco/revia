import type { Request, Response } from 'express';
import { catchAsync } from '../../errors/catchAsync.js';
import * as configService from './config.service.js';

export const getPublic = catchAsync(async (_req: Request, res: Response) => {
  const config = await configService.getPublicConfig();

  res.status(200).json({
    status: 'success',
    config,
  });
});

export const getAdmin = catchAsync(async (_req: Request, res: Response) => {
  const [values, rows] = await Promise.all([
    configService.getConfigValues(),
    configService.getConfigRows(),
  ]);

  res.status(200).json({
    status: 'success',
    readOnly: true,
    values,
    rows,
    message: 'La configuración se define en código y requiere deploy.',
  });
});
