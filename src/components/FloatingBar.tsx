import NumberFlow from '@number-flow/react';
import { getChristmasCountdown } from '../lib/date-countdown';
import type { ThemeMode } from '../hooks/useTheme';

interface FloatingBarProps {
  theme: ThemeMode;
  snowEnabled: boolean;
  musicPlaying: boolean;
  onToggleTheme: () => void;
  onToggleSnow: () => void;
  onToggleMusic: () => void;
  onJumpToLetter: () => void;
}

export function FloatingBar({
  theme,
  snowEnabled,
  musicPlaying,
  onToggleTheme,
  onToggleSnow,
  onToggleMusic,
  onJumpToLetter,
}: FloatingBarProps) {
  const countdown = getChristmasCountdown();

  return (
    <header className="sticky top-0 z-40 w-full border-b glass-chrome pt-safe">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 pb-2.5 sm:px-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-2.5 py-1.5 text-[var(--ink)] border border-[var(--border)]">
            {countdown.isChristmasDay ? (
              <span>Hari Natal</span>
            ) : (
              <>
                <NumberFlow value={countdown.daysRemaining} className="font-semibold tabular-nums" />
                <span>
                  hari<span className="hidden sm:inline"> menuju Natal</span>
                </span>
              </>
            )}
          </span>
        </div>

        <nav aria-label="Navigasi utama" className="flex items-center gap-1.5">
          <a
            href="#letter"
            onClick={onJumpToLetter}
            className="pressable inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] sm:px-3"
          >
            Surat
          </a>
          <a
            href="#tree"
            className="pressable inline-flex min-h-11 items-center rounded-xl px-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] sm:px-3"
          >
            Pohon
          </a>
          <button
            type="button"
            data-audio-toggle="true"
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
            aria-pressed={musicPlaying}
            title={musicPlaying ? 'Musik aktif (ketuk untuk jeda)' : 'Putar musik Natal'}
            className={`pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border cursor-pointer ${
              musicPlaying
                ? 'border-[var(--primary)] bg-[var(--surface-muted)] text-[var(--ink)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
            }`}
          >
            {musicPlaying ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 18V5l10-2v13"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="6.5" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="16.5" cy="16" r="2.5" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 18V5l10-2v13M3 3l18 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="6.5" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={onToggleSnow}
            aria-label={snowEnabled ? 'Matikan efek salju' : 'Nyalakan efek salju'}
            aria-pressed={snowEnabled}
            title={snowEnabled ? 'Salju aktif (sapu di bagian bawah)' : 'Nyalakan salju'}
            className={`pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border cursor-pointer ${
              snowEnabled
                ? 'border-[var(--primary)] bg-[var(--surface-muted)] text-[var(--ink)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.8L12 7l2.5-2.2M9.5 19.2L12 17l2.5 2.2"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Aktifkan mode malam Natal' : 'Aktifkan mode siang hangat'}
            aria-pressed={theme === 'dark'}
            className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
          >
            {theme === 'light' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
