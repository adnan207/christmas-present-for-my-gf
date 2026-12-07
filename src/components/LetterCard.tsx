import { AnimatePresence, motion } from 'motion/react';
import type { ChristmasTemplateConfig } from '../types/christmas';
import { InstantPhotoDeck } from './InstantPhotoDeck';
import { Button } from './ui/button';

interface LetterCardProps {
  config: ChristmasTemplateConfig;
  isOpened: boolean;
  onOpenEnvelope: () => void;
}

export function LetterCard({ config, isOpened, onOpenEnvelope }: LetterCardProps) {
  return (
    <section
      id="letter"
      aria-labelledby="letter-heading"
      className="mx-auto max-w-5xl scroll-mt-20 px-4 py-12 sm:px-8 sm:py-16"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Letter column */}
        <AnimatePresence mode="wait">
          {!isOpened ? (
            <motion.div
              key="sealed-note"
              data-snow-surface="letter-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
              className="letter-paper rounded-3xl p-6 text-center sm:p-10"
            >
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Amplop masih tersegel
              </p>
              <h2
                id="letter-heading"
                className="font-display display-section mt-2 font-semibold text-[var(--ink)]"
              >
                Surat untuk {config.recipientName}
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-muted)]">
                Ketuk tombol di bawah untuk membuka kartu surat Natal.
              </p>
              <Button variant="primary" size="lg" onClick={onOpenEnvelope} className="mt-5">
                Buka Segel Surat
              </Button>
            </motion.div>
          ) : (
            <motion.article
              key="open-letter"
              data-snow-surface="letter-card"
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              className="letter-paper relative overflow-hidden rounded-3xl p-6 sm:p-10"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div>
                  <p className="text-sm font-medium text-[var(--brass)]">
                    {config.occasionLabel}
                  </p>
                  <h2
                    id="letter-heading"
                    className="font-display display-section mt-1.5 font-semibold text-[var(--ink)]"
                  >
                    {config.letterHeading}
                  </h2>
                </div>
                <div
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 20.5s-6.5-4.3-8.5-8.2C2 9.4 3.6 6 7 6c2 0 3.5 1.1 5 2.8C13.5 7.1 15 6 17 6c3.4 0 5 3.4 3.5 6.3-2 3.9-8.5 8.2-8.5 8.2Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--ink)] select-text">
                {config.letterParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-8 border-t border-[var(--border)] pt-5">
                <p className="text-sm text-[var(--ink-muted)]">{config.closingLine}</p>
                <p className="font-display mt-1 text-xl font-semibold text-[var(--ink)]">
                  {config.senderName}
                </p>
              </div>
            </motion.article>
          )}
        </AnimatePresence>

        {/* Instagram Instant Photo Deck */}
        <InstantPhotoDeck photos={config.photos} />
      </div>
    </section>
  );
}
