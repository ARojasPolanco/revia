'use client';

import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import gsap from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { BrandMark } from '@/components/Brand';

gsap.registerPlugin(MorphSVGPlugin);

declare global {
  interface Window {
    __rebiaLoader?: gsap.core.Timeline;
  }
}

const INK = '#26332d';
const TEAL_DEEP = '#2f5342';
const TEAL_MID = '#5f8874';
const MINT = '#c8d8ce';
const MUSTARD = '#c9933b';
const SURFACE = '#fcfefa';

const ORB_PATH = 'M 220 178 a 40 40 0 1 0 80 0 a 40 40 0 1 0 -80 0 Z';
const BASKET_PATH = 'M 214 148 L 306 148 L 300 208 Q 298 216 290 216 L 230 216 Q 222 216 220 208 Z';
const HANDLE_PATH = 'M 302 148 L 318 124 Q 322 117 313 114';
const TWINKLE_PATH = 'M 0 -9 L 2.2 -2.2 L 9 0 L 2.2 2.2 L 0 9 L -2.2 2.2 L -9 0 L -2.2 -2.2 Z';

const LINES = [
  'Buscando productos cerca de tu ubicación',
  'Encontrando productos de calidad',
  'Verificando vendedores de Bahía Blanca',
  'Preparando recomendaciones para vos',
];

const SPARK_COUNT = 10;

function Person({
  tone,
  accent,
  accentType,
}: {
  tone: string;
  accent: string;
  accentType: 'bag' | 'beanie';
}) {
  return (
    <g className="js-body">
      <g className="js-leg-b">
        <rect fill={tone} height="38" rx="5" width="10" x="-14" y="-36" />
      </g>
      <g className="js-leg-a">
        <rect fill={tone} height="38" rx="5" width="10" x="4" y="-36" />
      </g>

      <rect fill={tone} height="60" rx="17" width="34" x="-17" y="-94" />

      {accentType === 'bag' ? (
        <>
          <path d="M -9 -90 L 10 -47" stroke={accent} strokeLinecap="round" strokeWidth="4" />
          <rect fill={accent} height="17" rx="4.5" width="15" x="6" y="-52" />
        </>
      ) : null}

      <g className="js-arm-b">
        <rect fill={tone} height="36" rx="4.5" width="9" x="-25" y="-86" />
      </g>
      <g className="js-arm-a">
        <rect fill={tone} height="36" rx="4.5" width="9" x="16" y="-86" />
      </g>

      <circle cx="0" cy="-110" fill={tone} r="16" />

      {accentType === 'beanie' ? (
        <>
          <path d="M -16 -112 A 16 16 0 0 1 16 -112 L 16 -106 L -16 -106 Z" fill={accent} />
          <circle cx="0" cy="-129" fill={accent} r="4" />
        </>
      ) : null}
    </g>
  );
}

export function PersonalizingLoader({
  className = '',
  showCopy = true,
  onCoreEnd,
}: {
  className?: string;
  showCopy?: boolean;
  onCoreEnd?: () => void;
}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const showCopyRef = useRef(showCopy);
  const onCoreEndRef = useRef(onCoreEnd);

  useEffect(() => {
    showCopyRef.current = showCopy;
  }, [showCopy]);

  useEffect(() => {
    onCoreEndRef.current = onCoreEnd;
  }, [onCoreEnd]);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return;
    }

    const q = gsap.utils.selector(root);
    const scene = root.querySelector('.js-scene');
    const title = root.querySelector('.js-title');
    const track = root.querySelector('.js-progress-track');
    const bar = root.querySelector('.js-progress-bar');
    const note = root.querySelector('.js-note');
    const left = root.querySelector('.js-fig-left');
    const right = root.querySelector('.js-fig-right');
    const cart = root.querySelector('.js-cart');
    const orb = root.querySelector('.js-orb');
    const handle = root.querySelector('.js-handle');
    const flash = root.querySelector('.js-flash');
    const wheels = q('.js-wheel');
    const twinkles = q('.js-twinkle');
    const lines = q('.js-line');
    const sparks = q('.js-spark');

    if (!left || !right || !cart || !orb || !handle || !flash || !title || !track || !bar) {
      return;
    }

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.set(q('.js-leg-a, .js-leg-b, .js-arm-a, .js-arm-b'), { transformOrigin: '50% 0%' });
        gsap.set(q('.js-body'), { transformOrigin: '50% 100%' });
        gsap.set([left, right], { transformOrigin: '50% 100%' });
        gsap.set(cart, { svgOrigin: '260 230' });
        gsap.set(q('.js-wheel'), { transformOrigin: '50% 50%', scale: 0, opacity: 0 });
        gsap.set(handle, { strokeDasharray: 80, strokeDashoffset: 80 });

        gsap.set(left, { x: -70, y: 230 });
        gsap.set(right, { x: 590, y: 230 });

        const walkCycle = (figure: Element) => {
          const limbs = figure.querySelectorAll('.js-leg-a, .js-leg-b, .js-arm-a, .js-arm-b');
          const body = figure.querySelector('.js-body');
          const cycle = gsap.timeline({
            repeat: -1,
            defaults: { duration: 0.34, ease: 'sine.inOut' },
          });

          cycle
            .to(figure.querySelectorAll('.js-leg-a'), { rotation: 22 }, 0)
            .to(figure.querySelectorAll('.js-leg-b'), { rotation: -22 }, 0)
            .to(figure.querySelectorAll('.js-arm-a'), { rotation: -14 }, 0)
            .to(figure.querySelectorAll('.js-arm-b'), { rotation: 14 }, 0)
            .to(body, { y: -3 }, 0)
            .to(figure.querySelectorAll('.js-leg-a'), { rotation: -22 }, 0.34)
            .to(figure.querySelectorAll('.js-leg-b'), { rotation: 22 }, 0.34)
            .to(figure.querySelectorAll('.js-arm-a'), { rotation: 14 }, 0.34)
            .to(figure.querySelectorAll('.js-arm-b'), { rotation: -14 }, 0.34)
            .to(body, { y: 0 }, 0.34);

          gsap.set(limbs, { rotation: 0 });

          return cycle;
        };

        const walkLeft = walkCycle(left);
        const walkRight = walkCycle(right);

        gsap.fromTo(
          bar,
          { xPercent: -110 },
          { xPercent: 260, duration: 1.7, repeat: -1, ease: 'sine.inOut' }
        );

        const linesTl = gsap.timeline({
          repeat: -1,
          paused: true,
          defaults: { ease: 'power2.out' },
        });

        lines.forEach((line, index) => {
          linesTl
            .fromTo(
              line,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.28, immediateRender: false },
              index === 0 ? 0 : '+=0.12'
            )
            .to(line, { opacity: 0, y: -8, duration: 0.24 }, '+=1.35');
        });

        let copyRevealed = false;

        const revealCopy = () => {
          if (copyRevealed) {
            return;
          }

          copyRevealed = true;
          gsap.fromTo(
            title,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
          );
          gsap.fromTo(track, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.2 });
          gsap.fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.3 });
          linesTl.play();
        };

        const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });

        tl.to(scene, { opacity: 1, duration: 0.45 }, 0)
          .to(left, { x: 236, duration: 1.45, ease: 'sine.inOut' }, 0.15)
          .to(right, { x: 284, duration: 1.45, ease: 'sine.inOut' }, 0.15);

        tl.call(
          () => {
            walkLeft.pause();
            walkRight.pause();
          },
          undefined,
          1.6
        );

        tl.to(left, { rotation: 9, duration: 0.3, ease: 'power2.in' }, 1.6)
          .to(right, { rotation: -9, duration: 0.3, ease: 'power2.in' }, 1.6)
          .to(
            left.querySelectorAll('.js-leg-a, .js-leg-b, .js-arm-a, .js-arm-b'),
            {
              rotation: 0,
              duration: 0.25,
            },
            1.6
          )
          .to(
            right.querySelectorAll('.js-leg-a, .js-leg-b, .js-arm-a, .js-arm-b'),
            {
              rotation: 0,
              duration: 0.25,
            },
            1.6
          )
          .to([left, right], { scale: 0.94, duration: 0.12, ease: 'power2.in' }, 1.92)
          .to(left, { x: 260, scale: 0.48, opacity: 0, duration: 0.16, ease: 'power2.in' }, 2.04)
          .to(right, { x: 260, scale: 0.48, opacity: 0, duration: 0.16, ease: 'power2.in' }, 2.04);

        tl.to(orb, { opacity: 1, duration: 0.12 }, 2.18)
          .fromTo(orb, { scale: 0.25 }, { scale: 1, duration: 0.5, ease: 'back.out(1.8)' }, 2.18)
          .fromTo(
            flash,
            { opacity: 0.9, scale: 0.5 },
            { opacity: 0, scale: 1.25, duration: 0.38, ease: 'power2.out', immediateRender: false },
            2.16
          )
          .fromTo(
            root.querySelector('.js-ring'),
            { opacity: 0.55, scale: 0.35 },
            { opacity: 0, scale: 1.75, duration: 0.62, ease: 'power2.out', immediateRender: false },
            2.22
          );

        sparks.forEach((spark, index) => {
          const angle = (index / sparks.length) * Math.PI * 2;

          tl.fromTo(
            spark,
            { x: 0, y: 0, opacity: 0.9, scale: 1 },
            {
              x: Math.cos(angle) * 62,
              y: Math.sin(angle) * 62,
              opacity: 0,
              scale: 0.3,
              duration: 0.62,
              ease: 'power2.out',
              immediateRender: false,
            },
            2.24
          );
        });

        tl.to(orb, { scaleX: 1.16, scaleY: 0.9, duration: 0.16, ease: 'power2.in' }, 2.74)
          .to(orb, { morphSVG: { shape: BASKET_PATH }, duration: 0.46, ease: 'power2.inOut' }, 2.8)
          .to(orb, { scaleX: 1, scaleY: 1, duration: 0.16, ease: 'power2.out' }, 3.26);

        tl.set(handle, { opacity: 1 }, 3.06)
          .to(handle, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, 3.07)
          .to(
            wheels,
            { opacity: 1, scale: 1, duration: 0.34, stagger: 0.08, ease: 'back.out(2.2)' },
            3.12
          )
          .to(root.querySelector('.js-cart-shadow'), { opacity: 1, duration: 0.3 }, 3.2);

        tl.to(cart, { rotation: -2.4, duration: 0.12, ease: 'sine.inOut' }, 3.5)
          .to(cart, { rotation: 1.8, duration: 0.12 }, 3.62)
          .to(cart, { rotation: -1.1, duration: 0.1 }, 3.74)
          .to(cart, { rotation: 0.6, duration: 0.1 }, 3.84)
          .to(cart, { rotation: 0, duration: 0.16 }, 3.94)
          .to(cart, { y: -5, duration: 0.1, ease: 'power2.out' }, 3.58)
          .to(cart, { y: 0, duration: 0.26, ease: 'bounce.out' }, 3.68);

        tl.fromTo(
          twinkles,
          { opacity: 0, scale: 0.3 },
          { opacity: 1, scale: 1, duration: 0.32, stagger: 0.1, ease: 'back.out(2)' },
          3.52
        )
          .to(twinkles, { opacity: 0, scale: 0.5, duration: 0.3, stagger: 0.08 }, 4.05)
          .call(
            () => {
              onCoreEndRef.current?.();
            },
            undefined,
            4.1
          )
          .call(
            () => {
              if (showCopyRef.current) {
                revealCopy();
              }
            },
            undefined,
            4.28
          );

        if (process.env.NODE_ENV !== 'production') {
          window.__rebiaLoader = tl;
        }
      }, root);

      return () => {
        ctx.revert();

        if (window.__rebiaLoader) {
          delete window.__rebiaLoader;
        }
      };
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      const ctx = gsap.context(() => {
        orb.setAttribute('d', BASKET_PATH);
        gsap.set(scene, { opacity: 1 });
        gsap.set([left, right], { display: 'none' });
        gsap.set(orb, { opacity: 1, scale: 1 });
        gsap.set(handle, { opacity: 1, strokeDashoffset: 0 });
        gsap.set(wheels, { opacity: 1, scale: 1 });
        gsap.set(root.querySelector('.js-cart-shadow'), { opacity: 1 });
        gsap.set(bar, { xPercent: 40 });

        if (showCopyRef.current) {
          gsap.set(title, { opacity: 1, y: 0 });
          gsap.set(lines[0], { opacity: 1, y: 0 });
          gsap.set(track, { opacity: 1 });
          gsap.set(note, { opacity: 1 });
        }

        onCoreEndRef.current?.();
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      aria-label="Cargando REBIA"
      className={`relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 py-10 ${className}`}
      ref={rootRef}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(60% 55% at 18% 8%, rgba(200,216,206,0.55), transparent 65%), radial-gradient(50% 45% at 85% 88%, rgba(201,147,59,0.14), transparent 70%)',
        }}
      />

      <BrandMark className="js-brand mb-3 h-10 w-10 sm:h-11 sm:w-11 lg:h-12 lg:w-12" />

      <svg
        aria-hidden="true"
        className="js-scene w-full max-w-[560px] lg:max-w-[640px]"
        preserveAspectRatio="xMidYMid meet"
        style={{ opacity: 0 }}
        viewBox="70 84 380 172"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="rebia-loader-fusion" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor={TEAL_MID} />
            <stop offset="55%" stopColor={TEAL_DEEP} />
            <stop offset="100%" stopColor={MUSTARD} />
          </linearGradient>
          <radialGradient id="rebia-loader-flash">
            <stop offset="0%" stopColor={SURFACE} stopOpacity="1" />
            <stop offset="45%" stopColor={SURFACE} stopOpacity="0.8" />
            <stop offset="100%" stopColor={SURFACE} stopOpacity="0" />
          </radialGradient>
        </defs>

        {Array.from({ length: SPARK_COUNT }).map((_, index) => (
          <circle
            className="js-spark"
            cx="260"
            cy="178"
            fill={index % 2 === 0 ? MUSTARD : MINT}
            key={index}
            opacity="0"
            r="2.6"
          />
        ))}

        <circle
          className="js-ring"
          cx="260"
          cy="178"
          fill="none"
          opacity="0"
          r="46"
          stroke={TEAL_MID}
          strokeWidth="2"
        />

        <g className="js-fig-left">
          <Person accent={MUSTARD} accentType="bag" tone={TEAL_DEEP} />
          <ellipse cx="0" cy="2" fill={INK} opacity="0.08" rx="26" ry="4" />
        </g>

        <g className="js-fig-right">
          <Person accent={TEAL_DEEP} accentType="beanie" tone={MUSTARD} />
          <ellipse cx="0" cy="2" fill={INK} opacity="0.08" rx="26" ry="4" />
        </g>

        <circle
          className="js-flash"
          cx="260"
          cy="178"
          fill="url(#rebia-loader-flash)"
          opacity="0"
          r="64"
        />

        <g className="js-cart">
          <ellipse
            className="js-cart-shadow"
            cx="260"
            cy="232"
            fill={INK}
            opacity="0"
            rx="60"
            ry="6"
          />

          <path className="js-orb" d={ORB_PATH} fill="url(#rebia-loader-fusion)" opacity="0" />

          <path
            className="js-handle"
            d={HANDLE_PATH}
            fill="none"
            opacity="0"
            stroke={TEAL_DEEP}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="7"
          />

          <g className="js-wheel">
            <circle cx="230" cy="220" fill={INK} r="10" />
            <circle cx="230" cy="220" fill={SURFACE} r="4" />
          </g>

          <g className="js-wheel">
            <circle cx="290" cy="220" fill={INK} r="10" />
            <circle cx="290" cy="220" fill={SURFACE} r="4" />
          </g>

          <g transform="translate(330 118)">
            <path className="js-twinkle" d={TWINKLE_PATH} fill={MUSTARD} opacity="0" />
          </g>
          <g transform="translate(196 138) scale(0.78)">
            <path className="js-twinkle" d={TWINKLE_PATH} fill={TEAL_MID} opacity="0" />
          </g>
        </g>
      </svg>

      <div className="mt-2 flex w-full max-w-md flex-col items-center gap-3 text-center sm:mt-3 sm:gap-4">
        <h1 className="js-title text-balance text-2xl font-extrabold leading-tight tracking-tight text-neutral-900 opacity-0 sm:text-3xl lg:text-4xl">
          Estamos personalizando tu experiencia
        </h1>

        <div className="relative h-11 w-full">
          {LINES.map((line) => (
            <p
              className="js-line absolute inset-x-0 top-0 flex items-center justify-center gap-2 text-sm font-medium leading-snug text-neutral-500 opacity-0 sm:text-[0.95rem] lg:text-base"
              key={line}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <Check aria-hidden="true" className="h-3 w-3" strokeWidth={2.8} />
              </span>
              {line}
            </p>
          ))}
        </div>

        <div className="js-progress-track h-1.5 w-40 overflow-hidden rounded-full bg-teal-200 opacity-0">
          <div className="js-progress-bar h-full w-2/5 rounded-full bg-linear-to-r from-mustard via-teal-600 to-teal-800" />
        </div>

        <p className="js-note text-xs text-neutral-400 opacity-0">
          La primera carga puede tardar unos segundos.
        </p>
      </div>
    </section>
  );
}
