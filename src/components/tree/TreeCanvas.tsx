import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ThemeMode } from '../../hooks/useTheme';
import { triggerSubtleHaptic } from '../../lib/date-countdown';
import type { OrnamentKind, PlacedOrnament, TreeState } from '../../types/christmas';
import {
  clampToTreeBounds,
  getBranchAnchors,
  getTierShapes,
  LIGHT_COLOR_PALETTES,
  OrnamentGraphic,
  StandGraphic,
  TopperGraphic,
  TREE_THEMES,
} from './tree-assets';

interface TreeCanvasProps {
  tree: TreeState;
  appTheme: ThemeMode;
  armedOrnament: OrnamentKind | null;
  onPlaceOrnament: (x: number, y: number) => void;
  onMoveOrnament: (id: string, x: number, y: number) => void;
  onRemoveOrnament: (id: string) => void;
}

interface DragSession {
  id: string;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  isOutsideRemoveZone: boolean;
}

export function TreeCanvas({
  tree,
  appTheme,
  armedOrnament,
  onPlaceOrnament,
  onMoveOrnament,
  onRemoveOrnament,
}: TreeCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<DragSession | null>(null);

  const themeSpec = TREE_THEMES[tree.theme];
  const tiers = useMemo(() => getTierShapes(tree.tiers), [tree.tiers]);
  const anchors = useMemo(() => getBranchAnchors(tree.tiers), [tree.tiers]);
  const lightPalette = LIGHT_COLOR_PALETTES[tree.lightColor];

  const bulbs = useMemo(() => {
    const points: Array<{ id: string; x: number; y: number; color: string; delay: string }> = [];
    tiers.forEach((tier, tierIdx) => {
      const count = tierIdx + 3;
      const yBase = tier.topY + (tier.bottomY - tier.topY) * 0.72;
      const span = tier.halfWidth * 1.45;
      for (let i = 0; i < count; i += 1) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const x = 160 - span / 2 + t * span;
        const sag = Math.sin(t * Math.PI) * 11;
        const color = lightPalette.bulbs[(tierIdx + i) % lightPalette.bulbs.length];
        points.push({
          id: `bulb-${tierIdx}-${i}`,
          x: Math.round(x),
          y: Math.round(yBase + sag),
          color,
          delay: `${((tierIdx * 0.25 + i * 0.16) % 1.8).toFixed(2)}s`,
        });
      }
    });
    return points;
  }, [tiers, lightPalette.bulbs]);

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 160, y: 180 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 320;
    const y = ((clientY - rect.top) / rect.height) * 404 - 14;
    return { x, y };
  };

  const handleStageClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!armedOrnament || drag) return;
    // Ignore clicks originating on an existing ornament control
    if ((e.target as HTMLElement).closest('[data-ornament-id]')) return;
    const coords = toSvgCoords(e.clientX, e.clientY);
    const clamped = clampToTreeBounds(coords.x, coords.y, tree.tiers);
    triggerSubtleHaptic(12);
    onPlaceOrnament(clamped.x, clamped.y);
  };

  const handleOrnamentPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    ornament: PlacedOrnament,
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const coords = toSvgCoords(e.clientX, e.clientY);
    setDrag({
      id: ornament.id,
      offsetX: ornament.x - coords.x,
      offsetY: ornament.y - coords.y,
      x: ornament.x,
      y: ornament.y,
      isOutsideRemoveZone: false,
    });
  };

  const handleOrnamentPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!drag) return;
    const coords = toSvgCoords(e.clientX, e.clientY);
    const nextX = coords.x + drag.offsetX;
    const nextY = coords.y + drag.offsetY;
    const outside = nextY > 344 || Math.abs(nextX - 160) > 136 || nextY < 32;
    setDrag({
      ...drag,
      x: Math.max(18, Math.min(302, nextX)),
      y: Math.max(24, Math.min(372, nextY)),
      isOutsideRemoveZone: outside,
    });
  };

  const handleOrnamentPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const currentDrag = drag;
    setDrag(null);

    if (currentDrag.isOutsideRemoveZone) {
      triggerSubtleHaptic(18);
      onRemoveOrnament(currentDrag.id);
    } else {
      const clamped = clampToTreeBounds(currentDrag.x, currentDrag.y, tree.tiers);
      triggerSubtleHaptic(10);
      onMoveOrnament(currentDrag.id, clamped.x, clamped.y);
    }
  };

  const handleOrnamentKeyDown = (
    e: React.KeyboardEvent<SVGGElement>,
    ornament: PlacedOrnament,
  ) => {
    const step = 10;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onRemoveOrnament(ornament.id);
      return;
    }
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    if (e.key === 'ArrowRight') dx = step;
    if (e.key === 'ArrowUp') dy = -step;
    if (e.key === 'ArrowDown') dy = step;
    if (dx !== 0 || dy !== 0) {
      e.preventDefault();
      const clamped = clampToTreeBounds(ornament.x + dx, ornament.y + dy, tree.tiers);
      onMoveOrnament(ornament.id, clamped.x, clamped.y);
    }
  };

  const stageBg = appTheme === 'dark' ? themeSpec.stageTintDark : themeSpec.stageTintLight;

  return (
    <div
      data-snow-surface="tree-stage"
      className="relative overflow-hidden rounded-3xl border border-[var(--border)] transition-colors duration-300"
      style={{ backgroundColor: stageBg }}
    >
      {/* Contextual hint banner */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3 text-xs font-medium text-[var(--ink-muted)]">
        <span>
          {drag?.isOutsideRemoveZone
            ? 'Lepas di luar pohon untuk menghapus hiasan'
            : armedOrnament
              ? 'Ketuk cabang pohon untuk menaruh hiasan'
              : 'Geser hiasan di pohon, atau tekan Delete untuk melepas'}
        </span>
        <span className="shrink-0 tabular-nums">{tree.ornaments.length} hiasan</span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 -14 320 404"
        onClick={handleStageClick}
        role="img"
        aria-label="Kanvas pohon Natal interaktif"
        className={`mx-auto block h-auto w-full max-w-[360px] select-none ${
          armedOrnament ? 'cursor-crosshair' : 'cursor-default'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Subtle floor shadow */}
        <ellipse
          cx="160"
          cy="374"
          rx="86"
          ry="10"
          fill={appTheme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(28,38,32,0.12)'}
        />

        {/* Stand & Trunk */}
        <StandGraphic stand={tree.stand} />

        {/* Foliage Tiers (bottom to top so upper tiers overlap cleanly) */}
        {[...tiers].reverse().map((tier, revIdx) => {
          const tierIdx = tiers.length - 1 - revIdx;
          const leftX = 160 - tier.halfWidth;
          const rightX = 160 + tier.halfWidth;
          const midY = tier.bottomY - 6;

          return (
            <motion.g
              key={`tier-${tree.tiers}-${tierIdx}`}
              initial={{ opacity: 0, scale: 0.92, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.16, duration: 0.4 }}
              style={{ transformOrigin: `160px ${tier.bottomY}px` }}
            >
              {/* Main bough */}
              <path
                d={`M160 ${tier.topY} L${rightX} ${midY} Q160 ${tier.bottomY + 12} ${leftX} ${midY} Z`}
                fill={tierIdx % 2 === 0 ? themeSpec.needlesMid : themeSpec.needlesDark}
              />
              {/* Left sunlit facet */}
              <path
                d={`M160 ${tier.topY} L160 ${tier.bottomY + 4} Q${160 - tier.halfWidth * 0.5} ${tier.bottomY + 8} ${leftX} ${midY} Z`}
                fill={themeSpec.needlesHighlight}
                fillOpacity="0.35"
              />
              {/* Optional Snow Dusting */}
              {tree.snowDusted && (
                <path
                  d={`M160 ${tier.topY} L${160 + tier.halfWidth * 0.34} ${tier.topY + (tier.bottomY - tier.topY) * 0.32} Q160 ${tier.topY + (tier.bottomY - tier.topY) * 0.42} ${160 - tier.halfWidth * 0.34} ${tier.topY + (tier.bottomY - tier.topY) * 0.32} Z`}
                  fill="#F7F5F0"
                  fillOpacity="0.82"
                />
              )}
            </motion.g>
          );
        })}

        {/* Garland Wires */}
        {tiers.map((tier, tierIdx) => {
          const yBase = tier.topY + (tier.bottomY - tier.topY) * 0.72;
          const span = tier.halfWidth * 1.45;
          const x1 = 160 - span / 2;
          const x2 = 160 + span / 2;
          return (
            <path
              key={`wire-${tierIdx}`}
              d={`M${x1} ${yBase} Q160 ${yBase + 16} ${x2} ${yBase}`}
              fill="none"
              stroke={appTheme === 'dark' ? '#2A4236' : '#1E382B'}
              strokeWidth="1.6"
              strokeOpacity={tree.lightsOn ? '0.85' : '0.45'}
            />
          );
        })}

        {/* Fairy Light Bulbs */}
        {bulbs.map((bulb) => {
          const animClass =
            !tree.lightsOn || tree.lightPattern === 'steady'
              ? ''
              : tree.lightPattern === 'twinkle'
                ? 'bulb-twinkle'
                : 'bulb-cascade';

          return (
            <g key={bulb.id}>
              {tree.lightsOn && (
                <circle
                  cx={bulb.x}
                  cy={bulb.y}
                  r="8"
                  fill={lightPalette.glow}
                  className={animClass}
                  style={{ animationDelay: bulb.delay }}
                />
              )}
              <circle
                cx={bulb.x}
                cy={bulb.y}
                r={tree.lightsOn ? 3.8 : 2.9}
                fill={tree.lightsOn ? bulb.color : '#596960'}
                className={animClass}
                style={{ animationDelay: bulb.delay }}
              />
            </g>
          );
        })}

        {/* Topper */}
        <motion.g
          key={tree.topper}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', bounce: 0.28, duration: 0.38 }}
          style={{ transformOrigin: '160px 44px' }}
        >
          <TopperGraphic topper={tree.topper} lightsOn={tree.lightsOn} />
        </motion.g>

        {/* Tap-to-place branch anchors when an ornament is armed */}
        {armedOrnament &&
          anchors.map((anchor) => (
            <g
              key={anchor.id}
              transform={`translate(${anchor.x}, ${anchor.y})`}
              role="button"
              tabIndex={0}
              aria-label="Pasang hiasan di cabang ini"
              onClick={(e) => {
                e.stopPropagation();
                triggerSubtleHaptic(12);
                onPlaceOrnament(anchor.x, anchor.y);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPlaceOrnament(anchor.x, anchor.y);
                }
              }}
              className="cursor-pointer"
            >
              <circle r="14" fill="transparent" />
              <circle
                r="5.5"
                fill="rgba(255, 253, 249, 0.28)"
                stroke="#FFFDF9"
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
            </g>
          ))}

        {/* Placed Ornaments */}
        <AnimatePresence>
          {tree.ornaments.map((ornament) => {
            const isDraggingThis = drag?.id === ornament.id;
            const posX = isDraggingThis ? drag.x : ornament.x;
            const posY = isDraggingThis ? drag.y : ornament.y;

            return (
              <motion.g
                key={ornament.id}
                data-ornament-id={ornament.id}
                role="button"
                tabIndex={0}
                aria-label={`Hiasan ${ornament.kind}, geser dengan panah atau tekan Delete untuk hapus`}
                initial={{ x: posX, y: posY, scale: 0.4, opacity: 0 }}
                animate={{
                  x: posX,
                  y: posY,
                  scale: isDraggingThis ? 1.18 : 1,
                  opacity: isDraggingThis && drag.isOutsideRemoveZone ? 0.55 : 1,
                  rotate: ornament.rotation,
                }}
                exit={{ scale: 0.2, opacity: 0 }}
                transition={
                  isDraggingThis
                    ? { duration: 0 }
                    : { type: 'spring', bounce: 0.26, duration: 0.35 }
                }
                onPointerDown={(e) => handleOrnamentPointerDown(e, ornament)}
                onPointerMove={handleOrnamentPointerMove}
                onPointerUp={handleOrnamentPointerUp}
                onPointerCancel={handleOrnamentPointerUp}
                onKeyDown={(e) => handleOrnamentKeyDown(e, ornament)}
                className="cursor-grab active:cursor-grabbing"
                style={{ touchAction: 'none' }}
              >
                {/* Invisible 44px-equivalent hit area */}
                <circle cx="0" cy="0" r="20" fill="transparent" />
                <g transform="translate(-14, -14)">
                  <OrnamentGraphic kind={ornament.kind} size={28} />
                </g>
              </motion.g>
            );
          })}
        </AnimatePresence>
      </svg>

      {tree.ornaments.length === 0 && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-center text-xs text-[var(--ink-muted)]">
          Pohon masih polos. Pilih hiasan di tab <strong className="text-[var(--ink)]">Hiasan</strong> lalu ketuk cabang pohon.
        </div>
      )}
    </div>
  );
}
