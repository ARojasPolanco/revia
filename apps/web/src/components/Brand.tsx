import Link from 'next/link';

export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="512" height="512" rx="128" fill="#26332D" />
      <path
        d="M116 214C116 134 178 82 256 82C334 82 396 136 396 216C396 270 366 308 320 324L292 278C322 268 342 246 342 216C342 168 304 134 256 134C208 134 170 168 170 214Z"
        fill="#FCFEFA"
      />
      <path
        d="M96 414C96 336 148 282 216 282C254 282 286 300 310 328L382 402L334 422L272 358C254 340 236 330 216 330C178 330 148 362 148 414Z"
        fill="#C9933B"
      />
    </svg>
  );
}

export function BrandLogo({
  className = '',
  markClassName = 'h-9 w-9',
  wordmarkClassName = 'text-xl',
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}) {
  return (
    <Link
      aria-label="REVIA - Inicio"
      className={`flex shrink-0 items-center gap-2.5 ${className}`}
      href="/"
    >
      <BrandMark className={markClassName} />
      <span
        className={`font-extrabold leading-none tracking-tight text-neutral-900 ${wordmarkClassName}`}
      >
        REVIA
      </span>
    </Link>
  );
}
