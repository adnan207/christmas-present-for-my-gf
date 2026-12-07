import { useEffect, useId, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { triggerSubtleHaptic } from '../lib/date-countdown';
import { Button } from './ui/button';

interface EnvelopeHeroProps {
  recipientName: string;
  senderName: string;
  occasionLabel: string;
  isOpened: boolean;
  onOpenEnvelope: () => void;
  onFoldEnvelope: () => void;
}

export function EnvelopeHero({
  recipientName,
  senderName,
  occasionLabel,
  isOpened,
  onOpenEnvelope,
  onFoldEnvelope,
}: EnvelopeHeroProps) {
  const pocketClipId = useId();
  const dragY = useMotionValue(0);
  const flapScaleY = useTransform(dragY, [-120, 0], [-0.85, 1]);
  const flapZIndex = useTransform(flapScaleY, (v) => (v <= 0 ? 5 : 25));
  const cardPeekY = useTransform(dragY, [-120, 0], [-82, 34]);
  const cardOpacity = useTransform(dragY, [-120, -25, 0], [1, 0.92, 0]);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);

  useEffect(() => {
    const initialVelocity = velocityRef.current;
    velocityRef.current = 0;
    animate(dragY, isOpened ? -120 : 0, {
      type: 'spring',
      bounce: isOpened ? 0.14 : 0,
      duration: 0.42,
      velocity: initialVelocity,
    });
  }, [isOpened, dragY]);

  const commitOpen = () => {
    triggerSubtleHaptic(14);
    onOpenEnvelope();
  };

  const handleToggle = () => {
    velocityRef.current = 0;
    if (isOpened) {
      triggerSubtleHaptic(8);
      onFoldEnvelope();
    } else {
      commitOpen();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isOpened) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    startYRef.current = e.clientY - dragY.get();
    lastYRef.current = e.clientY;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || isOpened) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    velocityRef.current = ((e.clientY - lastYRef.current) / dt) * 1000;
    lastYRef.current = e.clientY;
    lastTimeRef.current = now;

    const raw = e.clientY - startYRef.current;
    if (raw > 0) {
      dragY.set((raw * 32) / (32 + raw));
    } else if (raw < -120) {
      const over = -120 - raw;
      dragY.set(-120 - (over * 24) / (24 + over));
    } else {
      dragY.set(raw);
    }
  };

  const handlePointerUp = () => {
    if (!isDragging || isOpened) return;
    setIsDragging(false);

    const current = dragY.get();
    const projected = current + ((velocityRef.current / 1000) * 0.99) / (1 - 0.99);

    if (projected < -55 || current < -60) {
      commitOpen();
    } else {
      animate(dragY, 0, {
        type: 'spring',
        bounce: 0.1,
        duration: 0.35,
        velocity: velocityRef.current,
      });
    }
  };

  return (
    <section
      aria-label="Pembuka kartu Natal"
      className="mx-auto grid min-h-[calc(100svh-64px)] max-w-5xl grid-cols-1 items-center gap-10 px-4 pt-8 pb-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16"
    >
      {/* Left column: greeting & primary actions */}
      <div className="space-y-5">
        <p className="text-sm font-medium text-[var(--brass)]">
          {occasionLabel} · Untuk {recipientName}
        </p>
        <h1 className="font-display display-hero font-semibold text-[var(--ink)]">
          A little Christmas keepsake, made for you.
        </h1>
        <p className="max-w-md text-base leading-relaxed text-[var(--ink-muted)]">
          Buka amplopnya untuk baca surat kecil dariku, lalu susun dan hias pohon Natal kita di bawah.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            data-snow-surface="hero-cta"
            variant="primary"
            size="lg"
            onClick={() => {
              velocityRef.current = 0;
              if (!isOpened) commitOpen();
              document.getElementById('letter')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto"
          >
            {isOpened ? 'Baca Surat untuk Nurani' : 'Buka Kartu Surat'}
          </Button>
          <a
            data-snow-surface="hero-tree-link"
            href="#tree"
            className="pressable inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-base font-medium text-[var(--ink)] sm:w-auto"
          >
            Hias Pohon Natal
          </a>
        </div>
      </div>

      {/* Right column: folded paper envelope with flush rounded corners */}
      <div className="flex flex-col items-center">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full max-w-[360px] select-none pt-24"
          style={{ touchAction: isOpened ? 'auto' : 'none' }}
        >
          {/* Back wall of envelope */}
          <div
            className="relative z-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-muted)] shadow-[var(--shadow-card)]"
            data-snow-surface={isOpened ? undefined : 'envelope-pocket'}
          >
            <div className="h-[220px] w-full" aria-hidden="true" />
          </div>

          {/* Triangular top flap with rounded upper corners matching rx=16 */}
          <motion.svg
            viewBox="0 0 360 132"
            style={{
              scaleY: flapScaleY,
              zIndex: flapZIndex,
              transformOrigin: 'top center',
            }}
            className="pointer-events-none absolute inset-x-0 top-24 block h-auto w-full"
            aria-hidden="true"
          >
            <path
              d="M1.5 16 A14.5 14.5 0 0 1 16 1.5 H344 A14.5 14.5 0 0 1 358.5 16 L200 116 C188 124 172 124 160 116 L1.5 16 Z"
              fill="var(--surface)"
              stroke="var(--border-strong)"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </motion.svg>

          {/* Inner letter card tucked inside pocket */}
          <motion.div
            style={{ y: cardPeekY, opacity: cardOpacity }}
            data-snow-surface={isOpened ? 'envelope-card' : undefined}
            className="pointer-events-none absolute inset-x-[6%] top-24 z-10 rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-5 pb-16 shadow-sm"
          >
            <p className="font-display text-lg font-semibold text-[var(--ink)]">
              Dear {recipientName},
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
              From {senderName}
            </p>
          </motion.div>

          {/* Front envelope pocket clipped cleanly to rounded-2xl */}
          <div className="pointer-events-none absolute inset-x-0 top-24 z-20 overflow-hidden rounded-2xl">
            <svg viewBox="0 0 360 220" className="block h-auto w-full" aria-hidden="true">
              <defs>
                <clipPath id={pocketClipId}>
                  <rect x="0" y="0" width="360" height="220" rx="16" />
                </clipPath>
              </defs>
              <g clipPath={`url(#${pocketClipId})`}>
                <path d="M0 10L180 120L0 220Z" fill="var(--surface)" fillOpacity="0.9" />
                <path d="M360 10L180 120L360 220Z" fill="var(--surface)" fillOpacity="0.9" />
                <path
                  d="M0 220L156 106C170 96 190 96 204 106L360 220Z"
                  fill="var(--surface)"
                  stroke="var(--border)"
                  strokeWidth="1.5"
                />
              </g>
            </svg>
          </div>

          {/* Physical wax seal button */}
          <div className="absolute inset-x-0 top-[calc(6rem+92px)] z-30 flex flex-col items-center">
            <button
              type="button"
              onClick={handleToggle}
              aria-expanded={isOpened}
              aria-controls="letter"
              className="pressable inline-flex h-15 w-15 items-center justify-center rounded-full border-2 border-white/25 bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg cursor-pointer"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 3l2.2 5.4 5.8.5-4.4 3.8 1.3 5.7-4.9-3-4.9 3 1.3-5.7L4 8.9l5.8-.5L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="sr-only">
                {isOpened ? 'Lipat kembali amplop surat' : 'Buka segel lilin amplop surat'}
              </span>
            </button>
          </div>

          <p className="mt-4 text-center text-xs font-medium text-[var(--ink-muted)]">
            {isOpened
              ? 'Surat sudah terbuka di bawah. Ketuk segel lagi untuk menutup.'
              : 'Ketuk segel atau geser ke atas untuk membuka amplop'}
          </p>
        </div>
      </div>
    </section>
  );
}
