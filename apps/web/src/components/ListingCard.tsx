'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { usePublicConfig } from '@/components/PublicConfigProvider';
import { ZoomableImage } from '@/components/ZoomableImage';
import { priceWithTasa } from '@/lib/config';
import { CONDITION_LABELS, formatArs, listingCover, type Listing } from '@/lib/listings';

export function ListingCard({ listing }: { listing: Listing }) {
  const cover = listingCover(listing);
  const reduceMotion = useReducedMotion();
  const config = usePublicConfig();
  const tasado = priceWithTasa(listing.priceArs, config);

  return (
    <motion.article
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm"
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
    >
      {cover ? (
        <ZoomableImage
          src={cover}
          alt={listing.title}
          wrapperClassName="flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-neutral-50 p-3"
          className="max-h-full max-w-full object-contain transition group-hover:opacity-95"
        />
      ) : (
        <div className="flex aspect-[4/3] w-full items-center justify-center bg-neutral-100 text-sm text-neutral-400">
          Sin foto
        </div>
      )}

      <Link className="flex flex-col gap-1 p-4" href={`/publicaciones/${listing.id}`}>
        <p className="text-lg font-bold text-neutral-900">{formatArs(listing.priceArs)}</p>
        <p className="min-h-[14px] text-[11px] font-semibold leading-[14px] text-neutral-500">
          {tasado ? (
            <>
              Con Tasa REBIA{' '}
              <span className="font-bold text-neutral-800">{formatArs(tasado.totalAmountArs)}</span>
            </>
          ) : null}
        </p>
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
          <ShieldCheck aria-hidden="true" size={12} />
          Compra protegida
        </p>
        <h2 className="line-clamp-2 text-sm font-semibold text-neutral-800">{listing.title}</h2>
        <p className="text-xs text-neutral-500">
          {CONDITION_LABELS[listing.condition] ?? listing.condition} · {listing.location}
        </p>
        {listing.seller ? (
          <p className="mt-1 text-xs text-neutral-500">
            {listing.seller.fullName}
            {listing.seller.sellerVerified ? ' · Perfil verificado' : ''}
          </p>
        ) : null}
      </Link>
    </motion.article>
  );
}
