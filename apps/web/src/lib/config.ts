import { calculateTasaArs } from '@revia/shared';
import { apiFetch } from './api';

export interface PublicConfig {
  tasaPercent: number;
  tasaFixedArs: number;
  midpointFeeArs: number;
  offerMaxDiscountPercent: number;
  offerTtlHours: number;
  offerPaymentTtlHours: number;
  offerMaxAttemptsPerSession: number;
  offerNegotiationCooldownHours: number;
  minPhotos: number;
  maxPhotos: number;
  maxPhotoMb: number;
  claimWindowHours: number;
  couponExpiryDays: number;
}

export interface PriceWithTasa {
  tasaAmountArs: number;
  totalAmountArs: number;
}

let cachedConfig: PublicConfig | null = null;
let pendingConfig: Promise<PublicConfig> | null = null;

export function getCachedPublicConfig(): PublicConfig | null {
  return cachedConfig;
}

export function getPublicConfig(): Promise<PublicConfig> {
  if (cachedConfig) {
    return Promise.resolve(cachedConfig);
  }

  if (!pendingConfig) {
    pendingConfig = apiFetch<{ config: PublicConfig }>('/config/public')
      .then((data) => {
        cachedConfig = data.config;
        return cachedConfig;
      })
      .catch((error: unknown) => {
        pendingConfig = null;
        throw error;
      });
  }

  return pendingConfig;
}

export function priceWithTasa(priceArs: number, config: PublicConfig | null): PriceWithTasa | null {
  if (!config) {
    return null;
  }

  const tasaAmountArs = calculateTasaArs(priceArs, config.tasaPercent, config.tasaFixedArs);

  return {
    tasaAmountArs,
    totalAmountArs: priceArs + tasaAmountArs,
  };
}
