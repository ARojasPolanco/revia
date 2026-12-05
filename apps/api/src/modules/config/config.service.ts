import { CONFIG_KEYS, DEFAULT_CONFIG, type ConfigKey } from '@revia/shared';

export type ConfigValues = Record<ConfigKey, number>;

export interface ConfigRowView {
  key: ConfigKey;
  value: number;
  updatedAt: Date | null;
}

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

export async function getConfigValues(): Promise<ConfigValues> {
  return { ...DEFAULT_CONFIG };
}

export async function getConfigRows(): Promise<ConfigRowView[]> {
  return CONFIG_KEYS.map((key) => ({
    key,
    value: DEFAULT_CONFIG[key],
    updatedAt: null,
  }));
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const values = await getConfigValues();

  return {
    tasaPercent: values.tasa_percent,
    tasaFixedArs: values.tasa_fixed_ars,
    midpointFeeArs: values.midpoint_fee_ars,
    offerMaxDiscountPercent: values.offer_max_discount_percent,
    offerTtlHours: values.offer_ttl_hours,
    offerPaymentTtlHours: values.offer_payment_ttl_hours,
    offerMaxAttemptsPerSession: values.offer_max_attempts_per_session,
    offerNegotiationCooldownHours: values.offer_negotiation_cooldown_hours,
    minPhotos: values.min_photos,
    maxPhotos: values.max_photos,
    maxPhotoMb: values.max_photo_mb,
    claimWindowHours: values.claim_window_hours,
    couponExpiryDays: values.coupon_expiry_days,
  };
}
