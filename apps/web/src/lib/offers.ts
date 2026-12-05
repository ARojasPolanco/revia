import type { PublicSeller } from './listings';

export interface OfferNegotiation {
  status: string;
  attemptsUsed: number;
  attemptsLimit: number;
  lockedUntil: string | null;
}

export interface Offer {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPriceArs: number;
  buyer: PublicSeller | null;
  seller: PublicSeller | null;
  amountArs: number;
  status: string;
  direction: string;
  expiresAt: string;
  paymentExpiresAt: string | null;
  acceptedAt: string | null;
  isFinalOffer: boolean;
  finalOfferAt: string | null;
  negotiation: OfferNegotiation | null;
  createdAt: string;
}

export const OFFER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  countered: 'Contraofertada',
  expired: 'Vencida',
  cancelled: 'Cancelada',
};

export interface OffersResponse {
  sent: Offer[];
  received: Offer[];
}

export function isNegotiationLocked(offer: Offer): boolean {
  const negotiation = offer.negotiation;

  if (!negotiation || negotiation.status !== 'locked' || !negotiation.lockedUntil) {
    return false;
  }

  return new Date(negotiation.lockedUntil).getTime() > Date.now();
}
