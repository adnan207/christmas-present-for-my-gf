import { useState } from 'react';
import { Switch } from '@base-ui/react/switch';
import { Tabs } from '@base-ui/react/tabs';
import NumberFlow from '@number-flow/react';
import clsx from 'clsx';
import { toast } from 'sonner';
import type { ThemeMode } from '../../hooks/useTheme';
import { triggerSubtleHaptic } from '../../lib/date-countdown';
import type {
  LightColorId,
  LightPatternId,
  OrnamentKind,
  TreeState,
  TreeThemeId,
} from '../../types/christmas';
import { Button } from '../ui/button';
import { TreeCanvas } from './TreeCanvas';
import {
  LIGHT_COLOR_PALETTES,
  ORNAMENT_CATALOG,
  OrnamentGraphic,
  STAND_CATALOG,
  TOPPER_CATALOG,
  TREE_THEMES,
} from './tree-assets';

interface TreeStudioProps {
  tree: TreeState;
  defaultTree: TreeState;
  appTheme: ThemeMode;
  onChangeTree: (next: TreeState) => void;
  onSaveTree: () => void;
}

export function TreeStudio({
  tree,
  defaultTree,
  appTheme,
  onChangeTree,
  onSaveTree,
}: TreeStudioProps) {
  const [armedOrnament, setArmedOrnament] = useState<OrnamentKind | null>('bauble-crimson');
  const [history, setHistory] = useState<TreeState[]>([]);

  const commitTree = (next: TreeState) => {
    setHistory((prev) => [...prev.slice(-14), tree]);
    onChangeTree(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    onChangeTree(previous);
    triggerSubtleHaptic(10);
    toast('Perubahan terakhir dibatalkan');
  };

  const handleReset = () => {
    setHistory((prev) => [...prev.slice(-14), tree]);
    onChangeTree(defaultTree);
    triggerSubtleHaptic(12);
    toast('Pohon dikembalikan ke susunan awal');
  };

  const handleClearOrnaments = () => {
    if (tree.ornaments.length === 0) return;
    commitTree({ ...tree, ornaments: [] });
    toast('Semua hiasan dilepas dari pohon');
  };

  const handlePlaceOrnament = (x: number, y: number) => {
    if (!armedOrnament) return;
    const rotation = Math.round((Math.random() - 0.5) * 18);
    const id = `orn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    commitTree({
      ...tree,
      ornaments: [...tree.ornaments, { id, kind: armedOrnament, x, y, rotation }],
    });
  };

  const handleMoveOrnament = (id: string, x: number, y: number) => {
    commitTree({
      ...tree,
      ornaments: tree.ornaments.map((item) => (item.id === id ? { ...item, x, y } : item)),
    });
  };

  const handleRemoveOrnament = (id: string) => {
    commitTree({
      ...tree,
      ornaments: tree.ornaments.filter((item) => item.id !== id),
    });
  };

  return (
    <section
      id="tree"
      aria-labelledby="tree-studio-heading"
      className="mx-auto max-w-5xl scroll-mt-20 px-4 py-10 sm:px-8 sm:py-16"
    >
      {/* Section Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="tree-studio-heading"
            className="font-display display-section font-semibold text-[var(--ink)]"
          >
            Hias Pohon Natalmu
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Susun tingkat pohon, atur warna daun, nyalakan lampu, dan pasang ornamen sesukamu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-muted)]">
            <NumberFlow value={tree.ornaments.length} className="font-semibold text-[var(--ink)] tabular-nums" />
            <span>hiasan</span>
          </span>
          <Button
            variant="outline"
            size="md"
            onClick={handleUndo}
            disabled={history.length === 0}
          >
            Undo
          </Button>
          <Button variant="spruce" size="md" onClick={onSaveTree}>
            Simpan
          </Button>
        </div>
      </div>

      {/* Responsive split: stacked on mobile, side-by-side on desktop */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_1fr] lg:gap-6">
        <TreeCanvas
          tree={tree}
          appTheme={appTheme}
          armedOrnament={armedOrnament}
          onPlaceOrnament={handlePlaceOrnament}
          onMoveOrnament={handleMoveOrnament}
          onRemoveOrnament={handleRemoveOrnament}
        />

        {/* Ergonomic Control Dock (Glass layer #2 of max 2) */}
        <div
          data-snow-surface="tree-dock"
          className="rounded-3xl border p-4 shadow-[var(--shadow-float)] glass-chrome sm:p-5"
        >
          <Tabs.Root defaultValue="ornaments">
            <Tabs.List
              aria-label="Alat dekorasi pohon Natal"
              className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface-muted)] p-1.5"
            >
              {[
                { value: 'build', label: 'Susun' },
                { value: 'theme', label: 'Warna' },
                { value: 'lights', label: 'Lampu' },
                { value: 'ornaments', label: 'Hiasan' },
              ].map((tab) => (
                <Tabs.Tab
                  key={tab.value}
                  value={tab.value}
                  onClick={() => {
                    if (tab.value !== 'ornaments') {
                      setArmedOrnament(null);
                    } else if (!armedOrnament) {
                      setArmedOrnament('bauble-crimson');
                    }
                  }}
                  className="pressable min-h-11 rounded-xl px-2 text-xs font-semibold text-[var(--ink-muted)] transition-colors cursor-pointer data-[active]:bg-[var(--surface)] data-[active]:text-[var(--ink)] data-[active]:shadow-xs sm:text-sm"
                >
                  {tab.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>

            {/* Tab 1: Susun Pohon */}
            <Tabs.Panel value="build" className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">
                  Tinggi Susunan Pohon
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([3, 4, 5] as const).map((tierCount) => {
                    const active = tree.tiers === tierCount;
                    return (
                      <button
                        key={tierCount}
                        type="button"
                        onClick={() => commitTree({ ...tree, tiers: tierCount })}
                        aria-pressed={active}
                        className={clsx(
                          'pressable min-h-11 rounded-xl border px-3 text-sm font-medium cursor-pointer',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
                        )}
                      >
                        {tierCount} Tingkat
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">Salju di Ujung Daun</p>
                  <p className="text-xs text-[var(--ink-muted)]">Beri aksen salju tipis di tiap tingkat</p>
                </div>
                <Switch.Root
                  checked={tree.snowDusted}
                  onCheckedChange={(checked) => commitTree({ ...tree, snowDusted: checked })}
                  aria-label="Toggle salju pada daun pohon"
                  className="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] p-1 transition-colors data-[checked]:bg-[var(--primary)]"
                >
                  <Switch.Thumb className="block h-6 w-6 rounded-full bg-[var(--surface)] shadow-sm transition-transform data-[checked]:translate-x-6" />
                </Switch.Root>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">
                  Kaki & Pot Pohon
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {STAND_CATALOG.map((item) => {
                    const active = tree.stand === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => commitTree({ ...tree, stand: item.id })}
                        aria-pressed={active}
                        className={clsx(
                          'pressable min-h-11 rounded-xl border px-2 text-xs font-medium cursor-pointer sm:text-sm',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Tabs.Panel>

            {/* Tab 2: Warna & Tema Pohon */}
            <Tabs.Panel value="theme" className="mt-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                Palet Daun & Latar Studio
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(TREE_THEMES) as TreeThemeId[]).map((themeId) => {
                  const spec = TREE_THEMES[themeId];
                  const active = tree.theme === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => commitTree({ ...tree, theme: themeId })}
                      aria-pressed={active}
                      className={clsx(
                        'pressable flex min-h-12 items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left cursor-pointer',
                        active
                          ? 'border-[var(--primary)] bg-[var(--surface)] ring-2 ring-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface)]',
                      )}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: spec.needlesMid }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-[var(--ink)]">{spec.label}</span>
                    </button>
                  );
                })}
              </div>
            </Tabs.Panel>

            {/* Tab 3: Lampu */}
            <Tabs.Panel value="lights" className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">Nyalakan Lampu Pohon</p>
                  <p className="text-xs text-[var(--ink-muted)]">Atur warna dan ritme cahaya</p>
                </div>
                <Switch.Root
                  checked={tree.lightsOn}
                  onCheckedChange={(checked) => commitTree({ ...tree, lightsOn: checked })}
                  aria-label="Nyalakan atau matikan lampu pohon Natal"
                  className="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] p-1 transition-colors data-[checked]:bg-[var(--accent)]"
                >
                  <Switch.Thumb className="block h-6 w-6 rounded-full bg-[var(--surface)] shadow-sm transition-transform data-[checked]:translate-x-6" />
                </Switch.Root>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">
                  Warna Bohlam
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(LIGHT_COLOR_PALETTES) as LightColorId[]).map((colorId) => {
                    const pal = LIGHT_COLOR_PALETTES[colorId];
                    const active = tree.lightColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        disabled={!tree.lightsOn}
                        onClick={() => commitTree({ ...tree, lightColor: colorId })}
                        aria-pressed={active}
                        className={clsx(
                          'pressable flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 text-xs font-medium cursor-pointer disabled:opacity-45 sm:text-sm',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
                        )}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: pal.bulbs[0] }}
                          aria-hidden="true"
                        />
                        <span>{pal.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">
                  Pola Cahaya
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'steady', label: 'Diam' },
                      { id: 'twinkle', label: 'Berkelip' },
                      { id: 'cascade', label: 'Mengalir' },
                    ] as Array<{ id: LightPatternId; label: string }>
                  ).map((pattern) => {
                    const active = tree.lightPattern === pattern.id;
                    return (
                      <button
                        key={pattern.id}
                        type="button"
                        disabled={!tree.lightsOn}
                        onClick={() => commitTree({ ...tree, lightPattern: pattern.id })}
                        aria-pressed={active}
                        className={clsx(
                          'pressable min-h-11 rounded-xl border px-3 text-sm font-medium cursor-pointer disabled:opacity-45',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
                        )}
                      >
                        {pattern.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Tabs.Panel>

            {/* Tab 4: Hiasan & Topper */}
            <Tabs.Panel value="ornaments" className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">
                  Hiasan Puncak
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TOPPER_CATALOG.map((item) => {
                    const active = tree.topper === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => commitTree({ ...tree, topper: item.id })}
                        aria-pressed={active}
                        className={clsx(
                          'pressable min-h-11 rounded-xl border px-3 text-xs font-medium cursor-pointer sm:text-sm',
                          active
                            ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--ink-muted)]">
                    Pilih Ornamen lalu Ketuk Pohon
                  </p>
                  {armedOrnament && (
                    <button
                      type="button"
                      onClick={() => setArmedOrnament(null)}
                      className="text-xs font-semibold text-[var(--accent)] cursor-pointer"
                    >
                      Mode Geser Saja
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {ORNAMENT_CATALOG.map((item) => {
                    const active = armedOrnament === item.kind;
                    return (
                      <button
                        key={item.kind}
                        type="button"
                        onClick={() => setArmedOrnament(active ? null : item.kind)}
                        aria-pressed={active}
                        aria-label={`Pilih ${item.label}`}
                        className={clsx(
                          'pressable flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 cursor-pointer',
                          active
                            ? 'border-[var(--accent)] bg-[var(--surface)] ring-2 ring-[var(--accent)]'
                            : 'border-[var(--border)] bg-[var(--surface)]',
                        )}
                      >
                        <OrnamentGraphic kind={item.kind} size={26} />
                        <span className="text-center text-xs leading-tight font-medium text-[var(--ink)]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                <Button
                  variant="outline"
                  size="md"
                  onClick={handleClearOrnaments}
                  disabled={tree.ornaments.length === 0}
                >
                  Kosongkan Hiasan
                </Button>
                <Button variant="ghost" size="md" onClick={handleReset}>
                  Reset Default
                </Button>
              </div>
            </Tabs.Panel>
          </Tabs.Root>
        </div>
      </div>
    </section>
  );
}
