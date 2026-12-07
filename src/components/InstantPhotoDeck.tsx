import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import clsx from 'clsx';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';
import { triggerSubtleHaptic } from '../lib/date-countdown';
import type { PhotoMemory } from '../types/christmas';
import { Button } from './ui/button';

interface InstantPhotoDeckProps {
  photos: PhotoMemory[];
}

const LIKES_STORAGE_KEY = 'christmas_instant_likes_v1';

function loadLikedIds(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

const STACK_LAYERS = [
  { scale: 1, y: 0, rotate: 0, opacity: 1 },
  { scale: 0.96, y: 8, rotate: -2.4, opacity: 0.96 },
  { scale: 0.92, y: 16, rotate: 2.8, opacity: 0.88 },
] as const;

const cardVariants = {
  enter: (dir: number) =>
    dir < 0
      ? { x: -160, y: 10, rotate: -8, scale: 0.96, opacity: 0 }
      : { x: 0, y: 20, rotate: 2.8, scale: 0.9, opacity: 0 },
  exit: (dir: number) => ({
    x: dir >= 0 ? -180 : 140,
    y: 12,
    rotate: dir >= 0 ? -9 : 8,
    scale: 0.93,
    opacity: 0,
    transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const },
  }),
};

interface InstantCardItemProps {
  photo: PhotoMemory;
  photoIdx: number;
  count: number;
  offset: number;
  isFront: boolean;
  isLiked: boolean;
  burstHeart: boolean;
  status: 'loading' | 'loaded' | 'error';
  retryTick: number;
  onStep: (delta: number) => void;
  onToggleLike: (id: string) => void;
  onDoubleTapLike: () => void;
  onOpenLightbox: () => void;
  onImageLoad: (id: string) => void;
  onImageError: (id: string) => void;
  onRetry: (id: string) => void;
}

function InstantCardItem({
  photo,
  photoIdx,
  count,
  offset,
  isFront,
  isLiked,
  burstHeart,
  status,
  retryTick,
  onStep,
  onToggleLike,
  onDoubleTapLike,
  onOpenLightbox,
  onImageLoad,
  onImageError,
  onRetry,
}: InstantCardItemProps) {
  // Own isolated MotionValue per card so exiting cards never share dragX with incoming cards
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-8, 0, 8]);
  const [isDragging, setIsDragging] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const directionLockRef = useRef<'none' | 'horizontal' | 'vertical'>('none');
  const lastTapRef = useRef(0);

  const layerSpec = STACK_LAYERS[offset] ?? STACK_LAYERS[2];

  // Always return inner drag layer to center whenever card becomes front or steps back into stack
  useEffect(() => {
    animate(dragX, 0, { duration: 0.24, ease: [0.23, 1, 0.32, 1] });
  }, [isFront, offset, dragX]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFront || count <= 1) return;
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    directionLockRef.current = 'none';
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isFront) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (directionLockRef.current === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        directionLockRef.current = 'horizontal';
        e.currentTarget.setPointerCapture(e.pointerId);
      } else {
        directionLockRef.current = 'vertical';
        setIsDragging(false);
        return;
      }
    }

    if (directionLockRef.current !== 'horizontal') return;

    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    velocityRef.current = ((e.clientX - lastXRef.current) / dt) * 1000;
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;

    dragX.set(dx);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isFront) return;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (directionLockRef.current !== 'horizontal') {
      animate(dragX, 0, { type: 'spring', bounce: 0.1, duration: 0.28 });
      return;
    }

    const current = dragX.get();
    const projected = current + ((velocityRef.current / 1000) * 0.99) / (1 - 0.99);

    if (projected < -70 || current < -70) {
      animate(dragX, 0, { duration: 0.22, ease: [0.23, 1, 0.32, 1] });
      onStep(1);
    } else if (projected > 70 || current > 70) {
      animate(dragX, 0, { duration: 0.22, ease: [0.23, 1, 0.32, 1] });
      onStep(-1);
    } else {
      animate(dragX, 0, {
        type: 'spring',
        bounce: 0.15,
        duration: 0.3,
        velocity: velocityRef.current,
      });
    }
  };

  const handlePhotoTap = () => {
    if (!isFront) return;
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      onDoubleTapLike();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="enter"
      animate={{
        x: 0,
        scale: layerSpec.scale,
        y: layerSpec.y,
        rotate: isFront ? 0 : layerSpec.rotate,
        opacity: layerSpec.opacity,
      }}
      exit="exit"
      transition={{ type: 'spring', bounce: 0.18, duration: 0.38 }}
      style={{
        zIndex: 10 - offset,
        willChange: isFront ? 'transform, opacity' : undefined,
      }}
      className={clsx(
        'absolute inset-0',
        isFront ? 'pointer-events-auto' : 'pointer-events-none',
      )}
    >
      <motion.div
        style={{
          x: dragX,
          rotate: cardRotate,
          touchAction: isFront ? 'pan-y' : 'auto',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={clsx(
          'h-full w-full rounded-2xl border border-[var(--instant-card-border)] bg-[var(--instant-card)] p-3 pb-4 text-[var(--ink)] shadow-[var(--shadow-card)] select-none',
          isFront ? 'cursor-grab active:cursor-grabbing' : '',
        )}
      >
      {/* 4:5 Instant Photo Frame */}
      <div
        onClick={handlePhotoTap}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[var(--surface-muted)]"
      >
        <div className="pointer-events-none absolute top-2.5 right-2.5 z-20 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
          {photoIdx + 1}/{count}
        </div>

        {status === 'loading' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center px-4 text-center text-xs font-medium text-[var(--ink-muted)]">
            Memuat foto...
          </div>
        )}

        {status === 'error' ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-4 text-center">
            <p className="text-xs font-medium text-[var(--ink)]">Foto gagal dimuat.</p>
            <Button variant="outline" size="md" onClick={() => onRetry(photo.id)}>
              Coba Lagi
            </Button>
          </div>
        ) : (
          <img
            key={`${photo.id}-${retryTick}`}
            src={photo.src}
            alt={photo.caption}
            decoding="async"
            draggable={false}
            onLoad={() => onImageLoad(photo.id)}
            onError={() => onImageError(photo.id)}
            className="h-full w-full object-cover"
          />
        )}

        {isFront && (
          <AnimatePresence>
            {burstHeart && (
              <motion.div
                key="heart-burst"
                initial={{ scale: 0.72, opacity: 0 }}
                animate={{ scale: 1.08, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', bounce: 0.3, duration: 0.28 }}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
              >
                <svg width="76" height="76" viewBox="0 0 24 24" fill="var(--accent)" aria-hidden="true">
                  <path d="M12 20.5s-6.5-4.3-8.5-8.2C2 9.4 3.6 6 7 6c2 0 3.5 1.1 5 2.8C13.5 7.1 15 6 17 6c3.4 0 5 3.4 3.5 6.3-2 3.9-8.5 8.2-8.5 8.2Z" />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Polaroid Bottom Margin */}
      <div className="mt-3 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(photo.id)}
              aria-label={isLiked ? 'Batalkan suka foto ini' : 'Sukai foto ini'}
              aria-pressed={isLiked}
              className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill={isLiked ? 'var(--accent)' : 'none'}
                aria-hidden="true"
              >
                <path
                  d="M12 20.5s-6.5-4.3-8.5-8.2C2 9.4 3.6 6 7 6c2 0 3.5 1.1 5 2.8C13.5 7.1 15 6 17 6c3.4 0 5 3.4 3.5 6.3-2 3.9-8.5 8.2-8.5 8.2Z"
                  stroke={isLiked ? 'var(--accent)' : 'currentColor'}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label="Lihat foto ukuran penuh"
              className="pressable inline-flex min-h-11 items-center rounded-xl px-2.5 text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              Perbesar
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label="Foto sebelumnya"
              className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15 6l-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label="Foto berikutnya"
              className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 6l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <p className="font-display mt-2 truncate text-base font-medium text-[var(--ink)] select-text">
          {photo.caption}
        </p>
        <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
          {photo.dateLabel} · {isLiked ? 'Disukai' : 'Ketuk dua kali untuk suka'}
        </p>
      </div>
      </motion.div>
    </motion.div>
  );
}

export function InstantPhotoDeck({ photos }: InstantPhotoDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(loadLikedIds);
  const [burstHeart, setBurstHeart] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [loadedMap, setLoadedMap] = useState<Record<string, 'loading' | 'loaded' | 'error'>>({});
  const [retryTick, setRetryTick] = useState(0);

  const count = photos.length;
  const activePhoto = photos[activeIndex] ?? photos[0];

  const toggleLike = (id: string, forceLike = false) => {
    setLikedIds((prev) => {
      const nextVal = forceLike ? true : !prev[id];
      const next = { ...prev, [id]: nextVal };
      try {
        localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
    triggerSubtleHaptic(14);
  };

  const triggerLikeBurst = () => {
    if (!activePhoto) return;
    toggleLike(activePhoto.id, true);
    setBurstHeart(true);
    window.setTimeout(() => setBurstHeart(false), 620);
  };

  const stepPhoto = (delta: number) => {
    if (count <= 1) return;
    triggerSubtleHaptic(8);
    setDirection(delta >= 0 ? 1 : -1);
    setActiveIndex((prev) => (prev + delta + count) % count);
  };

  const jumpToPhoto = (targetIdx: number) => {
    if (targetIdx === activeIndex || count <= 1) return;
    triggerSubtleHaptic(6);
    setDirection(targetIdx > activeIndex ? 1 : -1);
    setActiveIndex(targetIdx);
  };

  if (!activePhoto) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-6 text-center text-sm text-[var(--ink-muted)]">
        Belum ada foto kenangan untuk ditampilkan.
      </div>
    );
  }

  // Visible 3-card stack ordered back-to-front (2, 1, 0)
  const visibleLayers = Array.from({ length: Math.min(3, count) }, (_, idx) => {
    const offset = Math.min(3, count) - 1 - idx;
    const photoIdx = (activeIndex + offset) % count;
    return {
      offset,
      photoIdx,
      photo: photos[photoIdx],
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
          Memory of the Years
        </h3>
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Geser atau double-tap foto
        </span>
      </div>

      {/* Physical Stacked Instant Cards */}
      <div className="pt-2 pb-6">
        <div
          data-snow-surface="instant-card"
          className="relative mx-auto max-w-[340px] rounded-2xl sm:max-w-[356px]"
        >
          {/* Invisible layout sizer keeping exact Polaroid height */}
          <div
            aria-hidden="true"
            className="pointer-events-none invisible rounded-2xl border p-3 pb-4"
          >
            <div className="aspect-[4/5] w-full" />
            <div className="mt-3 space-y-2">
              <div className="h-11" />
              <div className="h-6" />
              <div className="h-4" />
            </div>
          </div>

          <AnimatePresence initial={false} custom={direction}>
            {visibleLayers.map(({ offset, photoIdx, photo }) => (
              <InstantCardItem
                key={photo.id}
                photo={photo}
                photoIdx={photoIdx}
                count={count}
                offset={offset}
                isFront={offset === 0}
                isLiked={Boolean(likedIds[photo.id])}
                burstHeart={burstHeart && offset === 0}
                status={loadedMap[photo.id] ?? 'loading'}
                retryTick={retryTick}
                onStep={stepPhoto}
                onToggleLike={(id) => toggleLike(id)}
                onDoubleTapLike={triggerLikeBurst}
                onOpenLightbox={() => setLightboxOpen(true)}
                onImageLoad={(id) =>
                  setLoadedMap((m) => (m[id] === 'loaded' ? m : { ...m, [id]: 'loaded' }))
                }
                onImageError={(id) => setLoadedMap((m) => ({ ...m, [id]: 'error' }))}
                onRetry={(id) => {
                  setLoadedMap((m) => ({ ...m, [id]: 'loading' }));
                  setRetryTick((t) => t + 1);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Thumbnail quick-jump strip */}
      <div className="flex items-center justify-center gap-2">
        {photos.map((photo, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => jumpToPhoto(idx)}
              aria-label={`Pilih foto ${idx + 1}`}
              aria-current={active ? 'true' : undefined}
              className={clsx(
                'pressable relative h-11 w-11 overflow-hidden rounded-xl border transition-transform cursor-pointer',
                active
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)] scale-105'
                  : 'border-[var(--border)] opacity-75',
              )}
            >
              <img
                src={photo.src}
                alt={`Miniatur ${idx + 1}`}
                decoding="async"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          );
        })}
      </div>

      {/* Accessible Fullscreen Lightbox */}
      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
          <Dialog.Popup className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-lg -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-3 pb-3">
              <Dialog.Title className="font-display text-base font-semibold text-[var(--ink)]">
                {activePhoto.dateLabel}
              </Dialog.Title>
              <Dialog.Close className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium text-[var(--ink)] cursor-pointer">
                Tutup
              </Dialog.Close>
            </div>
            <img
              src={activePhoto.src}
              alt={activePhoto.caption}
              decoding="async"
              className="max-h-[65dvh] w-full rounded-2xl bg-[var(--surface-muted)] object-contain"
            />
            <p className="mt-3 text-sm text-[var(--ink)]">{activePhoto.caption}</p>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
