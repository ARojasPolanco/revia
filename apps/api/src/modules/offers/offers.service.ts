import { Op, type Includeable, type Transaction } from 'sequelize';
import { TIMEZONE } from '@revia/shared';
import { sequelize } from '../../config/database.js';
import { AppError } from '../../errors/appError.js';
import { toPublicUser, type PublicUser } from '../auth/auth.service.js';
import { getConfigValues, type ConfigValues } from '../config/config.service.js';
import { createNotification } from '../notifications/notifications.service.js';
import { Listing } from '../listings/listing.model.js';
import { User } from '../users/user.model.js';
import { Offer } from './offer.model.js';
import { OfferNegotiation } from './offerNegotiation.model.js';

export interface OfferNegotiationView {
  status: string;
  attemptsUsed: number;
  attemptsLimit: number;
  lockedUntil: Date | null;
}

export interface OfferView {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPriceArs: number;
  buyer: PublicUser | null;
  seller: PublicUser | null;
  amountArs: number;
  status: string;
  direction: string;
  expiresAt: Date;
  paymentExpiresAt: Date | null;
  acceptedAt: Date | null;
  isFinalOffer: boolean;
  finalOfferAt: Date | null;
  negotiation: OfferNegotiationView | null;
  createdAt: Date;
}

type OfferWithRelations = Offer & {
  listing?: Listing | null;
  buyer?: User | null;
  seller?: User | null;
};

const userAttributes = [
  'id',
  'fullName',
  'bio',
  'location',
  'avatarUrl',
  'sellerVerifiedAt',
  'createdAt',
];

const offerIncludes: Includeable[] = [
  {
    model: Listing,
    as: 'listing',
    attributes: ['id', 'title', 'priceArs', 'status', 'sellerId', 'allowOffers'],
  },
  { model: User, as: 'buyer', attributes: userAttributes },
  { model: User, as: 'seller', attributes: userAttributes },
];

function formatArs(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateTime(value: Date): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: TIMEZONE,
  }).format(value);
}

function toNegotiationView(
  negotiation: OfferNegotiation | null | undefined,
  config: ConfigValues
): OfferNegotiationView | null {
  if (!negotiation) {
    return null;
  }

  return {
    status: negotiation.status,
    attemptsUsed: negotiation.attemptCount,
    attemptsLimit: config.offer_max_attempts_per_session,
    lockedUntil: negotiation.lockedUntil,
  };
}

function toOfferView(
  offer: Offer,
  negotiation?: OfferNegotiation | null,
  config?: ConfigValues
): OfferView {
  const related = offer as OfferWithRelations;

  return {
    id: offer.id,
    listingId: offer.listingId,
    listingTitle: related.listing?.title ?? 'Publicación',
    listingPriceArs: related.listing?.priceArs ?? 0,
    buyer: related.buyer ? toPublicUser(related.buyer) : null,
    seller: related.seller ? toPublicUser(related.seller) : null,
    amountArs: offer.amountArs,
    status: offer.status,
    direction: offer.direction,
    expiresAt: offer.expiresAt,
    paymentExpiresAt: offer.paymentExpiresAt,
    acceptedAt: offer.acceptedAt,
    isFinalOffer: offer.isFinalOffer,
    finalOfferAt: offer.finalOfferAt,
    negotiation: config ? toNegotiationView(negotiation, config) : null,
    createdAt: offer.createdAt,
  };
}

function isCooldownActive(negotiation: OfferNegotiation | null, now = new Date()): boolean {
  return Boolean(
    negotiation &&
    negotiation.status === 'locked' &&
    negotiation.lockedUntil &&
    negotiation.lockedUntil.getTime() > now.getTime()
  );
}

function lockedMessage(lockedUntil: Date, config: ConfigValues): string {
  return `La negociación quedó en pausa por alcanzar los ${config.offer_max_attempts_per_session} intentos. Podrán volver a negociar después del ${formatDateTime(
    lockedUntil
  )}. Mientras tanto, el comprador puede pagar el precio publicado o una última oferta fijada por el vendedor.`;
}

async function findNegotiation(
  listingId: string,
  buyerId: string
): Promise<OfferNegotiation | null> {
  return OfferNegotiation.findOne({ where: { listingId, buyerId } });
}

async function lockNegotiationRow(
  listing: Listing,
  buyerId: string,
  transaction: Transaction
): Promise<OfferNegotiation> {
  const [negotiation] = await OfferNegotiation.findOrCreate({
    where: { listingId: listing.id, buyerId },
    defaults: {
      listingId: listing.id,
      buyerId,
      sellerId: listing.sellerId,
      status: 'active',
      attemptCount: 0,
      sessionStartedAt: new Date(),
    },
    transaction,
  });
  const locked = await OfferNegotiation.findByPk(negotiation.id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!locked) {
    throw new AppError('No pudimos iniciar la negociación.', 500);
  }

  return locked;
}

async function lockForCooldown(
  negotiation: OfferNegotiation,
  config: ConfigValues,
  transaction: Transaction,
  lastOffer?: Offer
): Promise<Date> {
  const lockedUntil = new Date(
    Date.now() + config.offer_negotiation_cooldown_hours * 60 * 60 * 1000
  );

  await negotiation.update({ status: 'locked', lockedUntil }, { transaction });

  // La última contraoferta del vendedor queda disponible hasta el final de la pausa
  // para que pueda decidir si la fija como última oferta.
  if (lastOffer && lastOffer.direction === 'seller_to_buyer' && lastOffer.status === 'pending') {
    await lastOffer.update({ expiresAt: lockedUntil }, { transaction });
  }

  return lockedUntil;
}

async function beginAttempt(
  listing: Listing,
  buyerId: string,
  config: ConfigValues,
  transaction: Transaction
): Promise<OfferNegotiation> {
  const negotiation = await lockNegotiationRow(listing, buyerId, transaction);
  const now = new Date();

  if (negotiation.status === 'locked' && !isCooldownActive(negotiation, now)) {
    await Offer.update(
      { status: 'expired' },
      {
        where: { listingId: listing.id, buyerId, status: 'pending' },
        transaction,
      }
    );
    await negotiation.update(
      {
        status: 'active',
        attemptCount: 0,
        sessionStartedAt: now,
        lockedUntil: null,
      },
      { transaction }
    );
  }

  if (isCooldownActive(negotiation, now) && negotiation.lockedUntil) {
    throw new AppError(lockedMessage(negotiation.lockedUntil, config), 409);
  }

  if (negotiation.attemptCount >= config.offer_max_attempts_per_session) {
    const lockedUntil = await lockForCooldown(negotiation, config, transaction);
    throw new AppError(lockedMessage(lockedUntil, config), 409);
  }

  return negotiation;
}

async function notifyNegotiationLocked(
  negotiation: OfferNegotiation,
  lockedUntil: Date,
  config: ConfigValues
): Promise<void> {
  const body = `Alcanzaron los ${config.offer_max_attempts_per_session} intentos de negociación. Podrán volver a ofertar después del ${formatDateTime(
    lockedUntil
  )}. Mientras tanto, el comprador puede pagar el precio publicado o la última contraoferta que el vendedor decida fijar.`;

  await Promise.all([
    createNotification({
      userId: negotiation.buyerId,
      type: 'offer_negotiation_locked',
      title: 'Negociación en pausa',
      body,
      data: { listingId: negotiation.listingId, lockedUntil: lockedUntil.toISOString() },
    }),
    createNotification({
      userId: negotiation.sellerId,
      type: 'offer_negotiation_locked',
      title: 'Negociación en pausa',
      body,
      data: { listingId: negotiation.listingId, lockedUntil: lockedUntil.toISOString() },
    }),
  ]);
}

async function findOfferWithRelations(offerId: string): Promise<Offer | null> {
  return Offer.findByPk(offerId, { include: offerIncludes });
}

async function getListingForOffer(listingId: string): Promise<Listing> {
  const listing = await Listing.findByPk(listingId);

  if (!listing || listing.isDeleted) {
    throw new AppError('No encontramos lo que buscabas.', 404);
  }

  return listing;
}

function assertOfferAmount(listing: Listing, amountArs: number, maxDiscountPercent: number): void {
  if (amountArs > listing.priceArs) {
    throw new AppError('La oferta no puede superar el precio publicado.', 422);
  }

  const minimum = Math.ceil((listing.priceArs * (100 - maxDiscountPercent)) / 100);

  if (amountArs < minimum) {
    throw new AppError(
      `La oferta mínima permitida es ${formatArs(minimum)} (${maxDiscountPercent}% menos).`,
      422
    );
  }
}

async function getActionableOffer(userId: string, offerId: string): Promise<OfferWithRelations> {
  const offer = (await findOfferWithRelations(offerId)) as OfferWithRelations | null;

  if (!offer) {
    throw new AppError('No encontramos esa oferta.', 404);
  }

  const recipientId = offer.direction === 'buyer_to_seller' ? offer.sellerId : offer.buyerId;

  if (recipientId !== userId) {
    throw new AppError('No podés responder esta oferta.', 403);
  }

  if (offer.status !== 'pending') {
    throw new AppError('Esta oferta ya fue respondida o venció.', 409);
  }

  if (offer.expiresAt.getTime() < Date.now()) {
    await offer.update({ status: 'expired' });
    throw new AppError('La oferta venció.', 409);
  }

  return offer;
}

export async function createOffer(
  userId: string,
  listingId: string,
  amountArs: number
): Promise<OfferView> {
  const [listing, config] = await Promise.all([getListingForOffer(listingId), getConfigValues()]);

  if (listing.status !== 'active') {
    throw new AppError('Esta publicación no está disponible para ofertas.', 409);
  }

  if (listing.sellerId === userId) {
    throw new AppError('No podés ofertar en tu propia publicación.', 400);
  }

  if (!listing.allowOffers) {
    throw new AppError('Esta publicación no acepta ofertas.', 422);
  }

  assertOfferAmount(listing, amountArs, config.offer_max_discount_percent);

  const dailyCount = await Offer.count({
    where: {
      buyerId: userId,
      direction: 'buyer_to_seller',
      createdAt: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });

  if (dailyCount >= config.offers_per_buyer_per_day) {
    throw new AppError('Alcanzaste el límite de ofertas por hoy.', 429);
  }

  const result = await sequelize.transaction(async (transaction) => {
    const negotiation = await beginAttempt(listing, userId, config, transaction);

    const existing = await Offer.findOne({
      where: { listingId, buyerId: userId, status: 'pending' },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (existing) {
      throw new AppError('Ya tenés una oferta pendiente para esta publicación.', 409);
    }

    const offer = await Offer.create(
      {
        listingId,
        buyerId: userId,
        sellerId: listing.sellerId,
        direction: 'buyer_to_seller',
        amountArs,
        status: 'pending',
        expiresAt: new Date(Date.now() + config.offer_ttl_hours * 60 * 60 * 1000),
      },
      { transaction }
    );

    const attemptCount = negotiation.attemptCount + 1;
    await negotiation.update({ attemptCount }, { transaction });

    let lockedUntil: Date | null = null;

    if (attemptCount >= config.offer_max_attempts_per_session) {
      lockedUntil = await lockForCooldown(negotiation, config, transaction, offer);
    }

    return { offer, negotiation, lockedUntil };
  });

  const buyer = await User.findByPk(userId);

  await createNotification({
    userId: listing.sellerId,
    type: 'offer_received',
    title: 'Nueva oferta',
    body: `${buyer?.fullName ?? 'Un comprador'} ofreció ${formatArs(amountArs)} por "${listing.title}".`,
    data: { offerId: result.offer.id, listingId: listing.id },
  });

  if (result.lockedUntil) {
    await notifyNegotiationLocked(result.negotiation, result.lockedUntil, config);
  }

  const withRelations = await findOfferWithRelations(result.offer.id);

  return toOfferView((withRelations ?? result.offer) as Offer, result.negotiation, config);
}

export async function acceptOffer(userId: string, offerId: string): Promise<OfferView> {
  const [offer, config] = await Promise.all([
    getActionableOffer(userId, offerId),
    getConfigValues(),
  ]);
  const negotiation = await findNegotiation(offer.listingId, offer.buyerId);
  const now = new Date();
  const lockedCooldown = isCooldownActive(negotiation, now);

  if (lockedCooldown && offer.direction === 'seller_to_buyer' && !offer.isFinalOffer) {
    throw new AppError(
      'La negociación está en pausa. El vendedor debe fijar esta contraoferta como última oferta para que puedas aceptarla.',
      409
    );
  }

  const defaultPaymentDeadline = new Date(
    now.getTime() + config.offer_payment_ttl_hours * 60 * 60 * 1000
  );
  const paymentExpiresAt =
    lockedCooldown && offer.isFinalOffer && negotiation?.lockedUntil
      ? negotiation.lockedUntil
      : defaultPaymentDeadline;

  await offer.update({
    status: 'accepted',
    acceptedAt: now,
    paymentExpiresAt,
  });

  const creatorId = offer.direction === 'buyer_to_seller' ? offer.buyerId : offer.sellerId;

  await createNotification({
    userId: creatorId,
    type: 'offer_accepted',
    title: 'Oferta aceptada',
    body: `Aceptaron tu oferta de ${formatArs(offer.amountArs)} por "${offer.listing?.title ?? 'la publicación'}".`,
    data: { offerId: offer.id, listingId: offer.listingId },
  });

  return toOfferView(offer, negotiation, config);
}

export async function rejectOffer(userId: string, offerId: string): Promise<OfferView> {
  const [offer, config] = await Promise.all([
    getActionableOffer(userId, offerId),
    getConfigValues(),
  ]);
  const negotiation = await findNegotiation(offer.listingId, offer.buyerId);

  await offer.update({
    status: 'rejected',
    rejectedAt: new Date(),
  });

  const creatorId = offer.direction === 'buyer_to_seller' ? offer.buyerId : offer.sellerId;

  await createNotification({
    userId: creatorId,
    type: 'offer_rejected',
    title: 'Oferta rechazada',
    body: `Rechazaron tu oferta por "${offer.listing?.title ?? 'la publicación'}".`,
    data: { offerId: offer.id, listingId: offer.listingId },
  });

  return toOfferView(offer, negotiation, config);
}

export async function counterOffer(
  userId: string,
  offerId: string,
  amountArs: number
): Promise<OfferView> {
  const [preview, config] = await Promise.all([
    getActionableOffer(userId, offerId),
    getConfigValues(),
  ]);
  const listing = preview.listing;

  if (!listing) {
    throw new AppError('No encontramos la publicación.', 404);
  }

  assertOfferAmount(listing, amountArs, config.offer_max_discount_percent);

  const result = await sequelize.transaction(async (transaction) => {
    const offer = await Offer.findByPk(offerId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!offer) {
      throw new AppError('No encontramos esa oferta.', 404);
    }

    const recipientId = offer.direction === 'buyer_to_seller' ? offer.sellerId : offer.buyerId;

    if (recipientId !== userId) {
      throw new AppError('No podés responder esta oferta.', 403);
    }

    if (offer.status !== 'pending') {
      throw new AppError('Esta oferta ya fue respondida o venció.', 409);
    }

    if (offer.expiresAt.getTime() < Date.now()) {
      await offer.update({ status: 'expired' }, { transaction });
      throw new AppError('La oferta venció.', 409);
    }

    const negotiation = await beginAttempt(listing, offer.buyerId, config, transaction);

    await offer.update({ status: 'countered' }, { transaction });

    const direction = offer.direction === 'buyer_to_seller' ? 'seller_to_buyer' : 'buyer_to_seller';

    const counter = await Offer.create(
      {
        listingId: offer.listingId,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
        parentOfferId: offer.id,
        direction,
        amountArs,
        status: 'pending',
        expiresAt: new Date(Date.now() + config.offer_ttl_hours * 60 * 60 * 1000),
      },
      { transaction }
    );

    const attemptCount = negotiation.attemptCount + 1;
    await negotiation.update({ attemptCount }, { transaction });

    let lockedUntil: Date | null = null;

    if (attemptCount >= config.offer_max_attempts_per_session) {
      lockedUntil = await lockForCooldown(negotiation, config, transaction, counter);
    }

    return { counter, negotiation, lockedUntil };
  });

  const creatorId = preview.direction === 'buyer_to_seller' ? preview.buyerId : preview.sellerId;

  await createNotification({
    userId: creatorId,
    type: 'offer_countered',
    title: 'Contraoferta',
    body: `Recibiste una contraoferta de ${formatArs(amountArs)} por "${listing.title}".`,
    data: { offerId: result.counter.id, listingId: listing.id },
  });

  if (result.lockedUntil) {
    await notifyNegotiationLocked(result.negotiation, result.lockedUntil, config);
  }

  const withRelations = await findOfferWithRelations(result.counter.id);

  return toOfferView((withRelations ?? result.counter) as Offer, result.negotiation, config);
}

export async function pinFinalOffer(userId: string, offerId: string): Promise<OfferView> {
  const [offer, config] = await Promise.all([findOfferWithRelations(offerId), getConfigValues()]);

  if (!offer) {
    throw new AppError('No encontramos esa oferta.', 404);
  }

  if (offer.sellerId !== userId) {
    throw new AppError('Solo el vendedor puede fijar la última oferta.', 403);
  }

  if (offer.direction !== 'seller_to_buyer') {
    throw new AppError('Solo una contraoferta del vendedor puede quedar como última oferta.', 422);
  }

  if (offer.status !== 'pending') {
    throw new AppError('Esta contraoferta ya no está disponible.', 409);
  }

  const negotiation = await findNegotiation(offer.listingId, offer.buyerId);

  if (!isCooldownActive(negotiation) || !negotiation?.lockedUntil) {
    throw new AppError(
      'Solo podés fijar una última oferta durante la pausa de la negociación.',
      409
    );
  }

  if (offer.isFinalOffer) {
    return toOfferView(offer, negotiation, config);
  }

  const newerOffer = await Offer.findOne({
    where: {
      listingId: offer.listingId,
      buyerId: offer.buyerId,
      createdAt: { [Op.gt]: offer.createdAt },
    },
  });

  if (newerOffer) {
    throw new AppError('Solo podés fijar la contraoferta más reciente de la negociación.', 409);
  }

  await offer.update({
    isFinalOffer: true,
    finalOfferAt: new Date(),
    expiresAt: negotiation.lockedUntil,
  });

  await createNotification({
    userId: offer.buyerId,
    type: 'offer_final',
    title: 'Última oferta fijada',
    body: `El vendedor dejó fijada su contraoferta de ${formatArs(
      offer.amountArs
    )} por "${(offer as OfferWithRelations).listing?.title ?? 'la publicación'}". Podés aceptarla y pagar antes del ${formatDateTime(
      negotiation.lockedUntil
    )}.`,
    data: { offerId: offer.id, listingId: offer.listingId },
  });

  return toOfferView(offer, negotiation, config);
}

export async function cancelOffer(userId: string, offerId: string): Promise<void> {
  const offer = await Offer.findByPk(offerId);

  if (!offer) {
    throw new AppError('No encontramos esa oferta.', 404);
  }

  const creatorId = offer.direction === 'buyer_to_seller' ? offer.buyerId : offer.sellerId;

  if (creatorId !== userId) {
    throw new AppError('No podés cancelar esta oferta.', 403);
  }

  if (offer.status !== 'pending') {
    throw new AppError('Esta oferta ya no se puede cancelar.', 409);
  }

  await offer.update({ status: 'cancelled' });
}

export async function getMyOffers(userId: string): Promise<{
  sent: OfferView[];
  received: OfferView[];
}> {
  const [sent, received, negotiations, config] = await Promise.all([
    Offer.findAll({
      where: { buyerId: userId },
      include: offerIncludes,
      order: [['createdAt', 'DESC']],
    }),
    Offer.findAll({
      where: { sellerId: userId },
      include: offerIncludes,
      order: [['createdAt', 'DESC']],
    }),
    OfferNegotiation.findAll({
      where: { [Op.or]: [{ buyerId: userId }, { sellerId: userId }] },
    }),
    getConfigValues(),
  ]);

  const negotiationMap = new Map(
    negotiations.map((negotiation) => [
      `${negotiation.listingId}:${negotiation.buyerId}`,
      negotiation,
    ])
  );

  function withNegotiation(offer: Offer): OfferView {
    return toOfferView(
      offer,
      negotiationMap.get(`${offer.listingId}:${offer.buyerId}`) ?? null,
      config
    );
  }

  return {
    sent: sent.map(withNegotiation),
    received: received.map(withNegotiation),
  };
}

export async function expireOffers(): Promise<void> {
  await Offer.update(
    { status: 'expired' },
    {
      where: {
        status: 'pending',
        expiresAt: { [Op.lt]: new Date() },
      },
    }
  );

  const now = new Date();
  const expiredCooldowns = await OfferNegotiation.findAll({
    where: {
      status: 'locked',
      lockedUntil: { [Op.lt]: now },
    },
  });

  for (const negotiation of expiredCooldowns) {
    await Offer.update(
      { status: 'expired' },
      {
        where: {
          listingId: negotiation.listingId,
          buyerId: negotiation.buyerId,
          status: 'pending',
        },
      }
    );
    await negotiation.update({
      status: 'active',
      attemptCount: 0,
      sessionStartedAt: now,
      lockedUntil: null,
    });
  }
}
