import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Toaster, toast } from 'sonner';
import { EnvelopeHero } from './components/EnvelopeHero';
import { FloatingBar } from './components/FloatingBar';
import { LetterCard } from './components/LetterCard';
import { SnowOverlay } from './components/SnowOverlay';
import { TreeStudio } from './components/tree/TreeStudio';
import { christmasConfig } from './config/christmas.config';
import { useBackgroundAudio } from './hooks/useBackgroundAudio';
import { useTheme } from './hooks/useTheme';
import { loadInitialState, saveTreeLocally } from './lib/template-codec';
import type { TreeState } from './types/christmas';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [initial] = useState(() => loadInitialState());
  const config = initial.config;
  const [tree, setTree] = useState<TreeState>(initial.tree);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const { isPlaying: musicPlaying, togglePlay: toggleMusic, ensurePlaying } = useBackgroundAudio(
    config.musicSrc,
  );

  useEffect(() => {
    document.title = `Merry Christmas, ${config.recipientName}`;
  }, [config.recipientName]);

  const handleOpenEnvelope = () => {
    setEnvelopeOpened(true);
    ensurePlaying();
  };

  const handleChangeTree = (nextTree: TreeState) => {
    setTree(nextTree);
    saveTreeLocally(nextTree);
  };

  const handleSaveTree = () => {
    saveTreeLocally(tree);
    toast.success('Dekorasi pohon tersimpan di perangkat ini');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">
        <SnowOverlay enabled={snowEnabled} theme={theme} />

        <FloatingBar
          theme={theme}
          snowEnabled={snowEnabled}
          musicPlaying={musicPlaying}
          onToggleTheme={toggleTheme}
          onToggleSnow={() => setSnowEnabled((prev) => !prev)}
          onToggleMusic={toggleMusic}
          onJumpToLetter={handleOpenEnvelope}
        />

        <main id="top">
          <EnvelopeHero
            recipientName={config.recipientName}
            senderName={config.senderName}
            occasionLabel={config.occasionLabel}
            isOpened={envelopeOpened}
            onOpenEnvelope={handleOpenEnvelope}
            onFoldEnvelope={() => setEnvelopeOpened(false)}
          />

          <LetterCard
            config={config}
            isOpened={envelopeOpened}
            onOpenEnvelope={handleOpenEnvelope}
          />

          <TreeStudio
            tree={tree}
            defaultTree={christmasConfig.defaultTree}
            appTheme={theme}
            onChangeTree={handleChangeTree}
            onSaveTree={handleSaveTree}
          />
        </main>

        <footer className="mx-auto max-w-5xl border-t border-[var(--border)] px-4 pt-8 pb-14 pb-safe sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-display text-base font-medium text-[var(--ink)]">
              Untuk {config.recipientName} · Dari {config.senderName}
            </p>
            <a
              href="#top"
              className="pressable inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Ke atas
            </a>
          </div>
        </footer>

        <Toaster theme={theme} position="top-center" />
      </div>
    </MotionConfig>
  );
}

export default App;
