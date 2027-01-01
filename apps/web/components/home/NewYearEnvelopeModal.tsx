'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Bodoni_Moda, Courier_Prime } from 'next/font/google';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { useAuth } from '@/lib/contexts/auth-context';

const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

const courierPrime = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
});

const STORAGE_PREFIX = 'verndly_new_year_card_seen_v1';

/**
 * Computes the celebration year: late December celebrates the upcoming year,
 * and Jan+ celebrates the current year.
 */
function getCelebrationYear(now: Date = new Date()): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

function getFirstName(fullName?: string | null): string | null {
  if (!fullName) return null;
  const cleaned = fullName.trim().split(/\s+/)[0];
  if (!cleaned) return null;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  height: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'ribbon' | 'circle' | 'star' | 'slash';
  opacity: number;
  decay: number;
  wobble: number;
  wobbleSpeed: number;
}

const CONFETTI_COLORS = [
  '#B81D18', // vintage crimson
  '#D93829', // festive red
  '#E6B655', // champagne gold
  '#F5D78E', // warm gold
  '#FAF6EE', // cream stationery
  '#C97A40', // bronze copper
  '#8C1812', // deep oxblood
];

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export default function NewYearEnvelopeModal() {
  const { user, isLoading: authLoading } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [shouldRender, setShouldRender] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  const [burstTick, setBurstTick] = useState(0);

  const celebrationYear = getCelebrationYear();
  const firstName = getFirstName(user?.full_name);
  const isSeller = user?.role === 'SELLER' || Boolean(user?.seller_profile);
  const userScope = user?.id ? `user_${user.id}` : 'guest';
  const storageKey = `${STORAGE_PREFIX}_${celebrationYear}_${userScope}`;

  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      // ignore storage errors in private browsing
    }
  }, [storageKey]);

  // Decide once per user whether to show the New Year envelope popup
  useEffect(() => {
    if (authLoading || typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const forcePreview = params.get('preview_new_year') === '1';

    if (!forcePreview) {
      try {
        if (localStorage.getItem(storageKey) === '1') {
          return;
        }
      } catch {
        // ignore storage errors
      }
    }

    const timer = window.setTimeout(() => {
      setShouldRender(true);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [authLoading, storageKey]);

  // Open the native <dialog> via showModal() once mounted
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!shouldRender || !dialog) return;

    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        // ignore if already open
      }
    }

    const handleClose = () => {
      dialog.returnValue = '';
      markSeen();
      setShouldRender(false);
    };

    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native `closedby="any"` (e.g., Safari)
    let cleanupOutsideClick: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close('backdrop');
        }
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupOutsideClick = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupOutsideClick?.();
    };
  }, [shouldRender, markSeen]);

  // Celebration pop splash confetti & celebratory ribbons on open
  useEffect(() => {
    if (!isOpened || burstTick === 0 || prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = width / 2;
    const originY = height * 0.48;

    const pieces: ConfettiPiece[] = [];
    const shapes: ConfettiPiece['shape'][] = ['ribbon', 'ribbon', 'slash', 'star', 'circle'];

    // Primary fountain pop burst from envelope center
    for (let i = 0; i < 110; i++) {
      const spreadAngle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
      const speed = 5.5 + Math.random() * 12.5;
      const shape = shapes[i % shapes.length];
      pieces.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - Math.random() * 3.5,
        size: shape === 'star' ? 6 + Math.random() * 5 : 5 + Math.random() * 6,
        height: shape === 'slash' ? 14 + Math.random() * 12 : 4 + Math.random() * 5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        shape,
        opacity: 1,
        decay: 0.0065 + Math.random() * 0.0055,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.08 + Math.random() * 0.08,
      });
    }

    // Secondary delayed side pop splashes
    const secondaryTimer = window.setTimeout(() => {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 28; i++) {
          const angle = -Math.PI / 2 + side * (0.25 + Math.random() * 0.65);
          const speed = 5 + Math.random() * 9;
          pieces.push({
            x: originX + side * Math.min(180, width * 0.22),
            y: originY + 30,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2.5,
            size: 5 + Math.random() * 5,
            height: 10 + Math.random() * 9,
            color: CONFETTI_COLORS[(i + 2) % CONFETTI_COLORS.length],
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.22,
            shape: i % 3 === 0 ? 'star' : i % 2 === 0 ? 'slash' : 'ribbon',
            opacity: 1,
            decay: 0.008 + Math.random() * 0.006,
            wobble: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.09 + Math.random() * 0.07,
          });
        }
      }
    }, 190);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = 0;

      for (const p of pieces) {
        if (p.opacity <= 0.01) continue;
        alive++;
        p.vy += 0.22; // gentle gravity
        p.vx *= 0.985; // air drag
        p.vy *= 0.992;
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 0.7;
        p.y += p.vy;
        p.rotation += p.vRot;
        if (p.vy > 0.5) {
          p.opacity -= p.decay;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'star') {
          drawStar(ctx, 0, 0, p.size, p.size * 0.42);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'slash') {
          // Festive celebratory streamer / slash confetti
          ctx.beginPath();
          ctx.roundRect(-p.size * 0.24, -p.height / 2, p.size * 0.48, p.height, 3);
          ctx.fill();
        } else {
          const flutter = Math.cos(p.wobble);
          ctx.fillRect(-p.size / 2, (-p.height * flutter) / 2, p.size, p.height * flutter);
        }
        ctx.restore();
      }

      if (alive > 0) {
        rafRef.current = window.requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafRef.current = window.requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(secondaryTimer);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isOpened, burstTick, prefersReducedMotion]);

  const handleOpenEnvelope = () => {
    if (isOpened) return;
    markSeen();
    setIsOpened(true);
    setBurstTick((t) => t + 1);
  };

  const handleClose = () => {
    markSeen();
    if (dialogRef.current?.open) {
      dialogRef.current.close('dismiss');
    } else {
      setShouldRender(false);
    }
  };

  if (!shouldRender) return null;

  const greetingLine = firstName ? `Dear ${firstName},` : 'Dear Friend,';
  const wishBody = isSeller
    ? `Happy New Year! Wishing you a joyful, thriving ${celebrationYear} filled with fresh starts, record sales, and endless blessings. Thank you for growing with Verndly!`
    : `Happy New Year! Wishing you all the happiness, great finds, and bright moments in ${celebrationYear} — and hoping we stay in great touch!`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="new-year-dialog m-auto max-h-[96dvh] w-full max-w-[496px] overflow-y-auto overflow-x-hidden bg-transparent p-5 focus:outline-none sm:p-8"
    >
      {/* Full-viewport celebration pop splash canvas inside the top layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-dvh w-screen"
      />

      <div className="relative mx-auto flex w-full flex-col items-center">
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close New Year greeting card"
          className="absolute -top-2 right-0 z-40 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6EE]/95 text-[#8E1913] shadow-md transition hover:scale-105 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EE] sm:-right-2"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Celebration radial pop burst rings on open */}
        <AnimatePresence>
          {isOpened && !prefersReducedMotion && (
            <motion.div
              key="celebration-ring"
              aria-hidden="true"
              initial={{ scale: 0.45, opacity: 0.9 }}
              animate={{ scale: 1.55, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute left-1/2 top-[44%] z-30 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F5D78E]/90 shadow-[0_0_50px_rgba(245,215,142,0.55)]"
            />
          )}
        </AnimatePresence>

        {/* Envelope Stage */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[420px] pt-4 sm:pt-6"
        >
          {/* Visually-hidden or visible accessible heading */}
          {!isOpened && (
            <h1 id={headingId} className="sr-only">
              Happy New Year {celebrationYear} card from Verndly
            </h1>
          )}

          {!isOpened ? (
            /* ────────────── STATE 1: SEALED CRIMSON ENVELOPE ────────────── */
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={handleOpenEnvelope}
                autoFocus
                aria-label={`Open your Happy New Year ${celebrationYear} card from Verndly`}
                className="group relative w-full cursor-pointer rounded-2xl text-left transition-transform duration-200 hover:-translate-y-1 hover:scale-[1.015] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FAF6EE] active:scale-[0.985] motion-reduce:transform-none"
              >
                {/* Warm parchment halo behind the sealed envelope */}
                <div
                  className="relative mx-auto aspect-[4/3] w-full overflow-visible rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                  style={{
                    background: 'linear-gradient(160deg, #9F1F18 0%, #861610 100%)',
                  }}
                >
                  {/* Subtle linen texture overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl opacity-20 mix-blend-overlay"
                    style={{
                      backgroundImage:
                        'radial-gradient(rgba(255,255,255,0.28) 0.6px, transparent 0.6px)',
                      backgroundSize: '8px 8px',
                    }}
                  />

                  {/* Diagonal lower envelope fold seams */}
                  <svg
                    viewBox="0 0 420 315"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full rounded-2xl"
                    preserveAspectRatio="none"
                  >
                    {/* Left & right side fold shading */}
                    <polygon points="0,0 210,165 0,315" fill="#921913" />
                    <polygon points="420,0 210,165 420,315" fill="#8B1711" />
                    {/* Bottom curved envelope fold */}
                    <path
                      d="M 0 315 L 148 168 Q 210 118 272 168 L 420 315 Z"
                      fill="#9E1E17"
                      stroke="#78130E"
                      strokeWidth="1.2"
                    />
                    {/* Folded-down top arch flap */}
                    <path
                      d="M 0 12 Q 0 0 12 0 L 408 0 Q 420 0 420 12 L 266 154 Q 210 202 154 154 Z"
                      fill="#A82119"
                      stroke="#7B140F"
                      strokeWidth="1.5"
                    />
                  </svg>

                  {/* Top-right tilted torn paper note: From: Verndly */}
                  <div
                    aria-hidden="true"
                    className={`${courierPrime.className} pointer-events-none absolute -right-2 -top-3 z-20 -rotate-[14deg] bg-[#F7F4EC] px-3.5 py-2 text-[11px] font-normal tracking-wide text-[#A51D17] shadow-[0_6px_16px_rgba(0,0,0,0.22)] sm:px-4 sm:text-xs`}
                    style={{
                      clipPath:
                        'polygon(0% 10%, 6% 0%, 13% 10%, 20% 0%, 27% 10%, 34% 0%, 41% 10%, 48% 0%, 55% 10%, 62% 0%, 69% 10%, 76% 0%, 83% 10%, 90% 0%, 96% 10%, 100% 6%, 100% 100%, 0% 100%)',
                    }}
                  >
                    <PaperclipIcon className="absolute -top-2 left-1/2 h-5 w-5 -translate-x-1/2 text-[#9B9388]" />
                    <span className="mt-1 block whitespace-nowrap">From: Verndly</span>
                  </div>

                  {/* Center perforated postage stamp seal on the flap */}
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { scale: [1, 1.045, 1], rotate: [-8, -6, -8] }
                    }
                    transition={{
                      repeat: Infinity,
                      duration: 2.8,
                      ease: 'easeInOut',
                    }}
                    className="absolute left-1/2 top-[53%] z-20 -translate-x-1/2 -translate-y-1/2"
                  >
                    <PostageStampBadge year={celebrationYear} />
                  </motion.div>

                  {/* Recipient line at bottom-left of envelope */}
                  <div
                    className={`${courierPrime.className} absolute bottom-4 left-5 z-20 text-xs text-[#FAF6EE]/90 sm:text-[13px]`}
                  >
                    For: {firstName || 'You'}
                  </div>
                </div>

                {/* Tactile open prompt pill */}
                <div className="mt-5 flex flex-col items-center gap-1.5 text-center">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FAF6EE] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#8E1913] shadow-lg transition group-hover:bg-white sm:text-sm">
                    <Sparkles className="h-3.5 w-3.5 text-[#C97A40]" />
                    <span>Tap envelope to open your {celebrationYear} wish</span>
                  </span>
                </div>
              </button>
            </div>
          ) : (
            /* ────────────── STATE 2: OPENED ENVELOPE + RISING CARD ────────────── */
            <div className="relative mx-auto w-full">
              {/* Outer vintage stationery frame matching the reference layout */}
              <div className="relative mx-auto w-full overflow-visible pt-[28px] sm:pt-[34px]">
                {/* Back Rounded Arch Flap (exact silhouette behind top of the card) */}
                <motion.div
                  aria-hidden="true"
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { scaleY: 0.25, opacity: 0.4, y: 40 }
                  }
                  animate={{ scaleY: 1, opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'bottom center' }}
                  className="pointer-events-none absolute inset-x-0 top-0 z-0 mx-auto h-36 w-[96%]"
                >
                  <svg
                    viewBox="0 0 420 150"
                    className="h-full w-full drop-shadow-[0_12px_30px_rgba(0,0,0,0.28)]"
                    preserveAspectRatio="none"
                  >
                    {/* Smooth arched open crimson envelope top flap */}
                    <path d="M 8 150 L 146 26 Q 210 -22 274 26 L 412 150 Z" fill="#8E1913" />
                  </svg>
                </motion.div>

                {/* Envelope dark inner cavity behind the rising letter */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 top-[44%] z-0 rounded-b-2xl bg-[#6F110C] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
                />

                {/* THE RISING CREAM WISH CARD */}
                <motion.article
                  initial={
                    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 92, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.58,
                    delay: 0.08,
                    type: 'spring',
                    stiffness: 170,
                    damping: 20,
                  }}
                  className="relative z-10 mx-auto w-[89%] rounded-[3px] px-5 pb-24 pt-7 shadow-[0_12px_32px_rgba(40,8,5,0.28)] sm:px-8 sm:pb-28 sm:pt-9"
                  style={{
                    backgroundColor: '#F5F2EB',
                    backgroundImage:
                      'radial-gradient(rgba(140,24,18,0.045) 0.7px, transparent 0.7px), linear-gradient(180deg, #F8F6F0 0%, #EFECE3 100%)',
                    backgroundSize: '9px 9px, 100% 100%',
                  }}
                >
                  {/* Top-left scalloped oval gift medallion (from reference image) */}
                  <div aria-hidden="true" className="absolute left-3.5 top-3.5 sm:left-5 sm:top-5">
                    <ScallopedGiftMedallion />
                  </div>

                  {/* Top-right tilted torn-edge spiral note slip with paperclip */}
                  <div
                    className={`${courierPrime.className} absolute -right-2.5 top-3 z-20 -rotate-[21deg] bg-[#FAF8F2] px-3 py-1.5 text-[10px] tracking-wide text-[#A51D17] shadow-[0_5px_14px_rgba(0,0,0,0.14)] sm:-right-3.5 sm:top-4 sm:px-4 sm:py-2 sm:text-xs`}
                    style={{
                      clipPath:
                        'polygon(0% 14%, 7% 2%, 14% 14%, 21% 2%, 28% 14%, 35% 2%, 42% 14%, 49% 2%, 56% 14%, 63% 2%, 70% 14%, 77% 2%, 84% 14%, 91% 2%, 97% 14%, 100% 8%, 100% 100%, 0% 100%)',
                    }}
                  >
                    <PaperclipIcon className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 text-[#9B9388]" />
                    <span className="mt-0.5 block whitespace-nowrap">From: Verndly</span>
                  </div>

                  {/* Letter text block */}
                  <div className="relative z-10 flex flex-col items-center pt-3 text-center sm:pt-2">
                    <p
                      className={`${courierPrime.className} text-xs tracking-[0.04em] text-[#A81E1A] sm:text-sm`}
                    >
                      {greetingLine}
                    </p>

                    <h1
                      id={headingId}
                      className={`${bodoniModa.className} mt-4 origin-center scale-y-[1.16] text-[2.35rem] font-normal uppercase leading-none tracking-[-0.02em] text-[#B81D18] sm:mt-5 sm:text-[3.05rem]`}
                    >
                      HELLO, {celebrationYear}!
                    </h1>

                    <p
                      className={`${courierPrime.className} mt-6 max-w-[295px] text-[12.5px] leading-[1.68] text-[#A51D17] sm:mt-7 sm:max-w-[310px] sm:text-[13.5px]`}
                    >
                      {wishBody}
                    </p>
                  </div>
                </motion.article>

                {/* FRONT CRIMSON ENVELOPE POCKET (overlaps bottom of card cleanly) */}
                <div className="pointer-events-none relative z-20 -mt-[106px] w-full sm:-mt-[118px]">
                  <svg
                    viewBox="0 0 420 185"
                    aria-hidden="true"
                    className="block h-[150px] w-full rounded-b-2xl drop-shadow-[0_-4px_14px_rgba(40,6,4,0.16)] sm:h-[172px]"
                    preserveAspectRatio="none"
                  >
                    {/* Left curved side wing */}
                    <path d="M 0 12 Q 0 0 14 10 L 182 134 L 0 185 Z" fill="#931912" />
                    {/* Right curved side wing */}
                    <path d="M 420 12 Q 420 0 406 10 L 238 134 L 420 185 Z" fill="#8D1711" />
                    {/* Bottom smooth arched front pocket */}
                    <path
                      d="M 0 185 L 146 84 Q 210 42 274 84 L 420 185 Z"
                      fill="#9F1F18"
                      stroke="#7D140E"
                      strokeWidth="1.2"
                    />
                    {/* Subtle lower diagonal fold highlight */}
                    <line
                      x1="0"
                      y1="176"
                      x2="146"
                      y2="84"
                      stroke="#7A130E"
                      strokeWidth="1"
                      opacity="0.6"
                    />
                    <line
                      x1="420"
                      y1="176"
                      x2="274"
                      y2="84"
                      stroke="#7A130E"
                      strokeWidth="1"
                      opacity="0.6"
                    />
                  </svg>

                  {/* Tilted scalloped postage stamp clipped right on the bottom pocket crest */}
                  <motion.div
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.72, rotate: -22 }
                    }
                    animate={{ opacity: 1, scale: 1, rotate: -13 }}
                    transition={{
                      delay: 0.22,
                      type: 'spring',
                      stiffness: 240,
                      damping: 18,
                    }}
                    className="absolute bottom-[18px] left-1/2 z-30 -translate-x-1/2 sm:bottom-[22px]"
                  >
                    <PostageStampBadge year={celebrationYear} withClip />
                  </motion.div>
                </div>
              </div>

              {/* Action row below opened envelope */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.34, duration: 0.32 }}
                className="mt-5 flex items-center justify-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={handleClose}
                  autoFocus
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FAF6EE] px-6 py-2.5 text-xs font-semibold text-[#8E1913] shadow-lg transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EE] sm:text-sm"
                >
                  <span>Start Exploring Verndly</span>
                </button>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </dialog>
  );
}

function PaperclipIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 36" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8.5 11V24.5C8.5 27.54 10.96 30 14 30C17.04 30 19.5 27.54 19.5 24.5V9.5C19.5 5.63 16.37 2.5 12.5 2.5C8.63 2.5 5.5 5.63 5.5 9.5V22"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ScallopedGiftMedallion() {
  return (
    <svg
      viewBox="0 0 66 78"
      aria-hidden="true"
      className="h-14 w-12 text-[#B2221C] sm:h-16 sm:w-14"
    >
      {/* Delicate scalloped outer oval ring */}
      <ellipse
        cx="33"
        cy="39"
        rx="29"
        ry="35"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="3.2 2.4"
        strokeLinecap="round"
      />
      {/* Crisp inner oval frame */}
      <ellipse
        cx="33"
        cy="39"
        rx="24.5"
        ry="30.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.85"
      />
      {/* Stacked festive gift boxes in crimson (matching reference stamp motif) */}
      <g fill="currentColor">
        {/* Bottom gift box */}
        <rect x="19" y="42" width="28" height="15" rx="1.5" />
        {/* White ribbon stripes on bottom box */}
        <rect x="31" y="42" width="4" height="15" fill="#F5F2EB" />
        {/* Top smaller gift box */}
        <rect
          x="24"
          y="31"
          width="18"
          height="10"
          rx="1.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <line x1="33" y1="31" x2="33" y2="41" stroke="currentColor" strokeWidth="1.4" />
        {/* Gift bow */}
        <path
          d="M33 30 C29 24, 24 26, 28 30 M33 30 C37 24, 42 26, 38 30"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Tiny celebration sparkles */}
        <circle cx="21" cy="25" r="1.2" />
        <circle cx="45" cy="27" r="1.1" />
        <circle cx="47" cy="36" r="0.9" />
      </g>
    </svg>
  );
}

function PostageStampBadge({ year, withClip = false }: { year: number; withClip?: boolean }) {
  return (
    <div className="relative">
      {withClip && (
        <PaperclipIcon className="absolute -top-2.5 left-5 z-20 h-5 w-5 -rotate-12 text-[#A79E92]" />
      )}
      <div
        className="relative bg-[#FAF7F0] p-[6px] shadow-[0_8px_22px_rgba(32,5,3,0.34)] sm:p-[7px]"
        style={{
          // Perforated postage stamp edge via radial mask fallback-safe border
          borderRadius: '3px',
          backgroundImage:
            'radial-gradient(circle at 0 4px, transparent 2.6px, #FAF7F0 2.7px), radial-gradient(circle at 100% 4px, transparent 2.6px, #FAF7F0 2.7px)',
          backgroundSize: '100% 8px',
          outline: '2px dotted #FAF7F0',
          outlineOffset: '1px',
        }}
      >
        {/* Inner festive miniature illustration */}
        <div
          className="relative flex h-[64px] w-[86px] flex-col items-center justify-center overflow-hidden rounded-[2px] sm:h-[74px] sm:w-[98px]"
          style={{
            background: 'radial-gradient(circle at 50% 34%, #B52A1F 0%, #5E120D 68%, #340A07 100%)',
          }}
        >
          {/* Golden firework starburst lines */}
          <svg viewBox="0 0 100 76" aria-hidden="true" className="absolute inset-0 h-full w-full">
            <g stroke="#F5D78E" strokeLinecap="round" opacity="0.82">
              {/* Left miniature firework */}
              <line x1="22" y1="22" x2="22" y2="12" strokeWidth="1.2" />
              <line x1="22" y1="22" x2="30" y2="16" strokeWidth="1.1" />
              <line x1="22" y1="22" x2="14" y2="16" strokeWidth="1.1" />
              <line x1="22" y1="22" x2="29" y2="28" strokeWidth="1" />
              <line x1="22" y1="22" x2="15" y2="28" strokeWidth="1" />
              {/* Right miniature firework */}
              <line x1="78" y1="20" x2="78" y2="11" strokeWidth="1.2" />
              <line x1="78" y1="20" x2="86" y2="15" strokeWidth="1.1" />
              <line x1="78" y1="20" x2="70" y2="15" strokeWidth="1.1" />
              <line x1="78" y1="20" x2="85" y2="26" strokeWidth="1" />
              <line x1="78" y1="20" x2="71" y2="26" strokeWidth="1" />
            </g>
            {/* Floating warm bokeh sparkles */}
            <circle cx="50" cy="14" r="2.2" fill="#FBE5A6" />
            <circle cx="38" cy="19" r="1.2" fill="#F5D78E" opacity="0.85" />
            <circle cx="63" cy="18" r="1.3" fill="#F5D78E" opacity="0.85" />
            <circle cx="16" cy="54" r="1.5" fill="#F5D78E" opacity="0.6" />
            <circle cx="84" cy="52" r="1.5" fill="#F5D78E" opacity="0.6" />
          </svg>

          <span
            className={`${bodoniModa.className} relative z-10 mt-1 text-xl font-semibold tracking-wider text-[#FBE5A6] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] sm:text-2xl`}
          >
            {year}
          </span>
          <span
            className={`${courierPrime.className} relative z-10 text-[8px] font-bold uppercase tracking-[0.2em] text-[#FAF6EE]/90`}
          >
            VERNDLY
          </span>
        </div>
      </div>
    </div>
  );
}
