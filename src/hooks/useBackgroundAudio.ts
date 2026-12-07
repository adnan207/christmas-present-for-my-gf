import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const TARGET_VOLUME = 0.45;
const FADE_MS = 700;

export function useBackgroundAudio(src?: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number>(0);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const rampVolume = useCallback((audio: HTMLAudioElement, from: number, to: number, onDone?: () => void) => {
    cancelAnimationFrame(fadeRafRef.current);
    const start = performance.now();
    audio.volume = from;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / FADE_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
      if (progress < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        onDone?.();
      }
    };

    fadeRafRef.current = requestAnimationFrame(step);
  }, []);

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !src || userPausedRef.current) return false;
    try {
      audio.volume = 0;
      await audio.play();
      setIsPlaying(true);
      setHasError(false);
      rampVolume(audio, 0, TARGET_VOLUME);
      return true;
    } catch {
      return false;
    }
  }, [src, rampVolume]);

  useEffect(() => {
    if (!src) return;
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audioRef.current = audio;

    const onError = () => {
      setHasError(true);
      setIsPlaying(false);
    };
    const onEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    // Attempt gentle autoplay; if blocked by browser policy, unlock on first user interaction
    let unlocked = false;
    const unlockOnGesture = (e: Event) => {
      if (unlocked || userPausedRef.current) return;
      if ((e.target as HTMLElement | null)?.closest('[data-audio-toggle]')) return;
      startPlayback().then((ok) => {
        if (ok) {
          unlocked = true;
          window.removeEventListener('pointerdown', unlockOnGesture);
          window.removeEventListener('keydown', unlockOnGesture);
        }
      });
    };

    startPlayback().then((ok) => {
      if (ok) {
        unlocked = true;
      } else {
        window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
        window.addEventListener('keydown', unlockOnGesture, { passive: true });
      }
    });

    return () => {
      cancelAnimationFrame(fadeRafRef.current);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      audioRef.current = null;
    };
  }, [src, startPlayback]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !src) return;

    if (isPlaying) {
      userPausedRef.current = true;
      const currentVol = audio.volume;
      setIsPlaying(false);
      rampVolume(audio, currentVol, 0, () => {
        audio.pause();
      });
      return;
    }

    userPausedRef.current = false;
    try {
      audio.volume = 0;
      await audio.play();
      setIsPlaying(true);
      setHasError(false);
      rampVolume(audio, 0, TARGET_VOLUME);
    } catch {
      setHasError(true);
      toast.error('Gagal memutar musik latar di browser ini');
    }
  }, [isPlaying, src, rampVolume]);

  const ensurePlaying = useCallback(() => {
    if (!isPlaying && !userPausedRef.current) {
      void startPlayback();
    }
  }, [isPlaying, startPlayback]);

  return { isPlaying, hasError, togglePlay, ensurePlaying };
}
