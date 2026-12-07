import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../hooks/useTheme';

interface SnowOverlayProps {
  enabled: boolean;
  theme: ThemeMode;
}

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  swayPhase: number;
  swaySpeed: number;
}

interface PuffParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

interface CursorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  crystal: boolean;
  angle: number;
  spin: number;
}

interface ClickRipple {
  x: number;
  y: number;
  age: number;
  duration: number;
}

function drawSnowCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 3; arm += 1) {
    const a = (arm * Math.PI) / 3;
    const dx = Math.cos(a) * radius;
    const dy = Math.sin(a) * radius;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

interface SurfaceEntry {
  el: HTMLElement;
  rect: DOMRect;
  radiusTL: number;
  radiusTR: number;
  cols: number;
  heights: Float32Array;
  nextHeights: Float32Array;
  maxDrift: number;
}

const CELL_WIDTH = 4;

/** Exact Y of a rounded rectangle's top edge at horizontal offset lx. */
function getRoundedTopY(
  lx: number,
  totalWidth: number,
  baseTop: number,
  rTL: number,
  rTR: number,
): number {
  if (lx < rTL && rTL > 0) {
    const dx = rTL - lx;
    return baseTop + rTL - Math.sqrt(Math.max(0, rTL * rTL - dx * dx));
  }
  if (lx > totalWidth - rTR && rTR > 0) {
    const dx = lx - (totalWidth - rTR);
    return baseTop + rTR - Math.sqrt(Math.max(0, rTR * rTR - dx * dx));
  }
  return baseTop;
}

/** Taper max snow thickness near steep rounded side edges so snow hugs the top arc naturally. */
function getEdgeCapMultiplier(lx: number, totalWidth: number, rTL: number, rTR: number): number {
  const insetLeft = Math.max(4, rTL * 0.22);
  const insetRight = Math.max(4, rTR * 0.22);
  if (lx < insetLeft || lx > totalWidth - insetRight) return 0;

  const rampLeft = Math.max(10, rTL * 0.9);
  const rampRight = Math.max(10, rTR * 0.9);
  const leftFactor = Math.min(1, (lx - insetLeft) / rampLeft);
  const rightFactor = Math.min(1, (totalWidth - insetRight - lx) / rampRight);
  return Math.max(0, Math.min(leftFactor, rightFactor));
}

export function SnowOverlay({ enabled, theme }: SnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = reducedMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cols = Math.max(1, Math.ceil(width / CELL_WIDTH));
    let floorHeights = new Float32Array(cols);
    let nextFloorHeights = new Float32Array(cols);

    const surfaceStore = new WeakMap<
      HTMLElement,
      { heights: Float32Array; nextHeights: Float32Array; radiusTL: number; radiusTR: number }
    >();
    let cachedElements: HTMLElement[] = [];
    let activeSurfaces: SurfaceEntry[] = [];
    let surfacesDirty = true;

    const getMaxFloorDrift = () => Math.min(54, Math.round(height * 0.07));

    const seedInitialFloor = () => {
      for (let i = 0; i < cols; i += 1) {
        const wave = Math.sin(i * 0.08) * 1.6 + Math.cos(i * 0.03) * 1.2;
        floorHeights[i] = Math.max(2, 4 + wave);
      }
    };

    const refreshSurfaceElements = () => {
      cachedElements = Array.from(document.querySelectorAll<HTMLElement>('[data-snow-surface]'));
      surfacesDirty = true;
    };

    const syncSurfaces = () => {
      const list: SurfaceEntry[] = [];

      for (let eIdx = 0; eIdx < cachedElements.length; eIdx += 1) {
        const el = cachedElements[eIdx];
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 20) continue;
        if (rect.bottom < 0 || rect.top > height + 40) continue;
        if (rect.right < 0 || rect.left > width) continue;

        const surfCols = Math.max(2, Math.ceil(rect.width / CELL_WIDTH) + 1);
        let stored = surfaceStore.get(el);

        if (!stored || stored.heights.length !== surfCols) {
          const cs = getComputedStyle(el);
          const maxR = Math.min(rect.width * 0.5, rect.height * 0.5);
          const radiusTL = Math.min(maxR, parseFloat(cs.borderTopLeftRadius) || 0);
          const radiusTR = Math.min(maxR, parseFloat(cs.borderTopRightRadius) || 0);

          const h = new Float32Array(surfCols);
          const nh = new Float32Array(surfCols);
          for (let i = 0; i < surfCols; i += 1) {
            const lx = Math.min(rect.width, i * CELL_WIDTH);
            const capMult = getEdgeCapMultiplier(lx, rect.width, radiusTL, radiusTR);
            h[i] = Math.max(0, (1.8 + Math.sin(i * 0.22) * 0.55) * capMult);
          }
          stored = { heights: h, nextHeights: nh, radiusTL, radiusTR };
          surfaceStore.set(el, stored);
        }

        list.push({
          el,
          rect,
          radiusTL: stored.radiusTL,
          radiusTR: stored.radiusTR,
          cols: surfCols,
          heights: stored.heights,
          nextHeights: stored.nextHeights,
          maxDrift: Math.min(15, Math.max(6, Math.round(rect.height * 0.16))),
        });
      }

      activeSurfaces = list;
      surfacesDirty = false;
    };

    refreshSurfaceElements();

    const resize = () => {
      const prevCols = cols;
      const prevFloor = floorHeights;

      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(1, Math.ceil(width / CELL_WIDTH));
      floorHeights = new Float32Array(cols);
      nextFloorHeights = new Float32Array(cols);

      if (prevFloor.length > 0 && prevCols > 0) {
        for (let i = 0; i < cols; i += 1) {
          const mapped = Math.min(prevCols - 1, Math.floor((i / cols) * prevCols));
          floorHeights[i] = prevFloor[mapped];
        }
      } else {
        seedInitialFloor();
      }
      syncSurfaces();
    };

    const createFlake = (randomY: boolean): Flake => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 14,
      vy: 30 + Math.random() * 44,
      radius: 1.3 + Math.random() * 2.2,
      alpha: 0.4 + Math.random() * 0.5,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.8 + Math.random() * 1.4,
    });

    resize();
    seedInitialFloor();

    const flakeCount = width < 640 ? 78 : 135;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => createFlake(true));
    const puffs: PuffParticle[] = [];
    const cursorParticles: CursorParticle[] = [];
    const clickRipples: ClickRipple[] = [];

    const pointer = {
      active: false,
      isMouse: false,
      x: -999,
      y: -999,
      vx: 0,
      vy: 0,
      lastTime: 0,
      lastMoveTime: 0,
      idleEmitAccum: 0,
    };

    const spawnSweepPuffs = (px: number, py: number, vx: number, sweptAmount: number) => {
      if (sweptAmount <= 0.7 || puffs.length >= 160) return;
      const burstCount = Math.min(7, Math.ceil(sweptAmount / 3.5));
      const dirX = Math.max(-220, Math.min(220, vx * 0.28));
      for (let b = 0; b < burstCount; b += 1) {
        puffs.push({
          x: px + (Math.random() - 0.5) * 24,
          y: Math.min(height - 4, py + (Math.random() - 0.5) * 8),
          vx: dirX + (Math.random() - 0.5) * 90,
          vy: -50 - Math.random() * 105,
          radius: 1.4 + Math.random() * 2,
          alpha: 0.75 + Math.random() * 0.25,
        });
      }
    };

    const sweepHeightmap = (
      arr: Float32Array,
      arrCols: number,
      leftX: number,
      totalWidth: number,
      baseY: number,
      rTL: number,
      rTR: number,
      maxDrift: number,
      px: number,
      py: number,
      vx: number,
      vy: number,
    ) => {
      if (py < baseY - maxDrift - 26 || py > baseY + Math.max(18, rTL, rTR)) return;

      const brushRadiusPx = 42;
      const localX = px - leftX;
      if (localX < -brushRadiusPx || localX > totalWidth + brushRadiusPx) return;

      const centerCol = Math.floor(localX / CELL_WIDTH);
      const radiusCols = Math.ceil(brushRadiusPx / CELL_WIDTH);
      const speed = Math.min(900, Math.hypot(vx, vy));
      const carveStrength = 0.58 + Math.min(0.4, speed / 1200);

      let sweptSnow = 0;

      for (let offset = -radiusCols; offset <= radiusCols; offset += 1) {
        const idx = centerCol + offset;
        if (idx < 0 || idx >= arrCols) continue;

        const lx = Math.min(totalWidth, idx * CELL_WIDTH);
        const distPx = Math.abs(lx - localX);
        if (distPx > brushRadiusPx) continue;

        const falloff = Math.cos((distPx / brushRadiusPx) * (Math.PI / 2));
        const edgeY = getRoundedTopY(lx, totalWidth, baseY, rTL, rTR);
        const surfaceY = edgeY - arr[idx];

        if (py >= surfaceY - 22 && py <= edgeY + 14) {
          const removed = arr[idx] * falloff * carveStrength;
          if (removed > 0.2) {
            arr[idx] = Math.max(0, arr[idx] - removed);
            sweptSnow += removed;
          }
        }
      }

      spawnSweepPuffs(px, py, vx, sweptSnow);
    };

    const sweepAt = (px: number, py: number, vx: number, vy: number) => {
      sweepHeightmap(
        floorHeights,
        cols,
        0,
        width,
        height,
        0,
        0,
        getMaxFloorDrift(),
        px,
        py,
        vx,
        vy,
      );

      for (let s = 0; s < activeSurfaces.length; s += 1) {
        const surf = activeSurfaces[s];
        sweepHeightmap(
          surf.heights,
          surf.cols,
          surf.rect.left,
          surf.rect.width,
          surf.rect.top,
          surf.radiusTL,
          surf.radiusTR,
          surf.maxDrift,
          px,
          py,
          vx,
          vy,
        );
      }
    };

    const spawnCursorMoveTrail = (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      vx: number,
      vy: number,
    ) => {
      if (cursorParticles.length >= 140) return;
      const dist = Math.hypot(toX - fromX, toY - fromY);
      const count = Math.min(4, Math.max(1, Math.floor(dist / 12)));
      for (let i = 0; i < count; i += 1) {
        const t = (i + 1) / count;
        cursorParticles.push({
          x: fromX + (toX - fromX) * t + (Math.random() - 0.5) * 6,
          y: fromY + (toY - fromY) * t + (Math.random() - 0.5) * 6,
          vx: vx * 0.06 + (Math.random() - 0.5) * 32,
          vy: vy * 0.04 + 10 + Math.random() * 24,
          radius: 1.5 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          crystal: Math.random() < 0.28,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 3.5,
        });
      }
    };

    const spawnClickSnowBurst = (px: number, py: number) => {
      if (clickRipples.length < 8) {
        clickRipples.push({ x: px, y: py, age: 0, duration: 0.36 });
      }
      const burstTotal = 12;
      for (let i = 0; i < burstTotal; i += 1) {
        if (cursorParticles.length >= 165) break;
        const theta = (i / burstTotal) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = 55 + Math.random() * 85;
        cursorParticles.push({
          x: px,
          y: py,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed - 20,
          radius: i % 3 === 0 ? 3.4 : 1.7 + Math.random() * 1.6,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.24,
          crystal: i % 3 === 0,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 5,
        });
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - (pointer.lastTime || now - 16));
      const prevX = pointer.x;
      const prevY = pointer.y;
      const wasActive = pointer.active;
      const nextVx = wasActive ? ((e.clientX - prevX) / dt) * 1000 : 0;
      const nextVy = wasActive ? ((e.clientY - prevY) / dt) * 1000 : 0;

      pointer.active = true;
      pointer.isMouse = e.pointerType === 'mouse' || e.pointerType === 'pen';
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.vx = nextVx;
      pointer.vy = nextVy;
      pointer.lastTime = now;
      pointer.lastMoveTime = now;

      if (!prefersReduced) {
        sweepAt(e.clientX, e.clientY, nextVx, nextVy);
        if (wasActive && Math.hypot(e.clientX - prevX, e.clientY - prevY) > 2) {
          spawnCursorMoveTrail(prevX, prevY, e.clientX, e.clientY, nextVx, nextVy);
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const now = performance.now();
      pointer.active = true;
      pointer.isMouse = e.pointerType === 'mouse' || e.pointerType === 'pen';
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.lastTime = now;
      pointer.lastMoveTime = now;

      if (!prefersReduced) {
        sweepAt(e.clientX, e.clientY, 0, -120);
        spawnClickSnowBurst(e.clientX, e.clientY);
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
    };

    const handleScroll = () => {
      surfacesDirty = true;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    const mutationObserver = new MutationObserver(() => refreshSurfaceElements());
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    let rafId = 0;
    let lastFrame = performance.now();
    let lastSyncTime = 0;

    const depositOnArray = (
      arr: Float32Array,
      arrCols: number,
      localX: number,
      totalWidth: number,
      rTL: number,
      rTR: number,
      maxDrift: number,
      amount: number,
      taperEdges: boolean,
    ) => {
      const center = Math.floor(localX / CELL_WIDTH);
      for (let d = -2; d <= 2; d += 1) {
        const idx = center + d;
        if (idx < 0 || idx >= arrCols) continue;
        const weight = d === 0 ? 0.44 : Math.abs(d) === 1 ? 0.22 : 0.06;
        let cap = maxDrift;
        if (taperEdges) {
          const lx = Math.min(totalWidth, idx * CELL_WIDTH);
          cap = maxDrift * getEdgeCapMultiplier(lx, totalWidth, rTL, rTR);
        }
        arr[idx] = Math.min(cap, arr[idx] + amount * weight);
      }
    };

    const drawObjectSnowCap = (
      surf: SurfaceEntry,
      isDark: boolean,
    ) => {
      const { arr, arrCols, startX, totalWidth, baseY, rTL, rTR, maxDrift } = {
        arr: surf.heights,
        arrCols: surf.cols,
        startX: surf.rect.left,
        totalWidth: surf.rect.width,
        baseY: surf.rect.top,
        rTL: surf.radiusTL,
        rTR: surf.radiusTR,
        maxDrift: surf.maxDrift,
      };

      let hasSnow = false;
      for (let i = 0; i < arrCols; i += 1) {
        if (arr[i] > 0.25) {
          hasSnow = true;
          break;
        }
      }
      if (!hasSnow) return;

      ctx.beginPath();
      // Trace snow top surface from left to right along the rounded upper edge
      for (let i = 0; i < arrCols; i += 1) {
        const lx = Math.min(totalWidth, i * CELL_WIDTH);
        const x = startX + lx;
        const y = getRoundedTopY(lx, totalWidth, baseY, rTL, rTR) - arr[i];
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          const prevLx = Math.min(totalWidth, (i - 1) * CELL_WIDTH);
          const prevX = startX + prevLx;
          const prevY = getRoundedTopY(prevLx, totalWidth, baseY, rTL, rTR) - arr[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }

      // Trace back along the object's exact rounded border arc so corners fit flush
      for (let i = arrCols - 1; i >= 0; i -= 1) {
        const lx = Math.min(totalWidth, i * CELL_WIDTH);
        const x = startX + lx;
        const capFactor = getEdgeCapMultiplier(lx, totalWidth, rTL, rTR);
        const y = getRoundedTopY(lx, totalWidth, baseY, rTL, rTR) + (capFactor > 0 ? 1.2 : 0);
        ctx.lineTo(x, y);
      }
      ctx.closePath();

      if (isDark) {
        const grad = ctx.createLinearGradient(0, baseY - maxDrift, 0, baseY + 6);
        grad.addColorStop(0, 'rgba(235, 229, 220, 0.9)');
        grad.addColorStop(1, 'rgba(186, 178, 168, 0.84)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(245, 239, 230, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        const grad = ctx.createLinearGradient(0, baseY - maxDrift, 0, baseY + 6);
        grad.addColorStop(0, 'rgba(255, 253, 249, 0.98)');
        grad.addColorStop(1, 'rgba(224, 232, 228, 0.95)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(118, 144, 134, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    const drawFloorDrift = (isDark: boolean) => {
      const maxDrift = getMaxFloorDrift();
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < cols; i += 1) {
        const x = i * CELL_WIDTH;
        const y = height - floorHeights[i];
        if (i === 0) {
          ctx.lineTo(x, y);
        } else {
          const prevX = (i - 1) * CELL_WIDTH;
          const prevY = height - floorHeights[i - 1];
          ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        }
      }
      ctx.lineTo(width, height - floorHeights[cols - 1]);
      ctx.lineTo(width, height);
      ctx.closePath();

      if (isDark) {
        const grad = ctx.createLinearGradient(0, height - maxDrift, 0, height);
        grad.addColorStop(0, 'rgba(235, 229, 220, 0.9)');
        grad.addColorStop(1, 'rgba(186, 178, 168, 0.85)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(245, 239, 230, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else {
        const grad = ctx.createLinearGradient(0, height - maxDrift, 0, height);
        grad.addColorStop(0, 'rgba(255, 253, 249, 0.98)');
        grad.addColorStop(1, 'rgba(224, 232, 228, 0.95)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(118, 144, 134, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const diffuseArray = (
      arr: Float32Array,
      nextArr: Float32Array,
      len: number,
      totalWidth: number,
      rTL: number,
      rTR: number,
      maxDrift: number,
      clampCorners: boolean,
    ) => {
      for (let i = 0; i < len; i += 1) {
        const left = arr[Math.max(0, i - 1)];
        const right = arr[Math.min(len - 1, i + 1)];
        let val = arr[i] * 0.94 + (left + right) * 0.03;
        if (clampCorners) {
          const lx = Math.min(totalWidth, i * CELL_WIDTH);
          val = Math.min(val, maxDrift * getEdgeCapMultiplier(lx, totalWidth, rTL, rTR));
        }
        nextArr[i] = val;
      }
      arr.set(nextArr);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      if (surfacesDirty || now - lastSyncTime > 180) {
        syncSurfaces();
        lastSyncTime = now;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';
      const maxFloor = getMaxFloorDrift();

      if (!prefersReduced) {
        diffuseArray(floorHeights, nextFloorHeights, cols, width, 0, 0, maxFloor, false);
        for (let s = 0; s < activeSurfaces.length; s += 1) {
          const surf = activeSurfaces[s];
          diffuseArray(
            surf.heights,
            surf.nextHeights,
            surf.cols,
            surf.rect.width,
            surf.radiusTL,
            surf.radiusTR,
            surf.maxDrift,
            true,
          );
        }

        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          const prevY = f.y;
          f.swayPhase += f.swaySpeed * dt;
          const sway = Math.sin(f.swayPhase) * 14;

          if (pointer.active) {
            const dx = f.x - pointer.x;
            const dy = f.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 5600 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const push = ((75 - dist) / 75) * 165;
              f.vx += (dx / dist) * push * dt + pointer.vx * 0.03 * dt;
              f.vy += (dy / dist) * push * 0.45 * dt;
            }
          }

          f.vx *= 0.97;
          f.vy = Math.max(24, Math.min(115, f.vy + 18 * dt));
          f.x += (f.vx + sway) * dt;
          f.y += f.vy * dt;

          if (f.x < -10) f.x = width + 8;
          if (f.x > width + 10) f.x = -8;

          let landedOnObject = false;
          if (f.y > 68) {
            for (let s = 0; s < activeSurfaces.length; s += 1) {
              const surf = activeSurfaces[s];
              if (surf.rect.top < 64) continue;
              const localX = f.x - surf.rect.left;
              const edgeMult = getEdgeCapMultiplier(
                localX,
                surf.rect.width,
                surf.radiusTL,
                surf.radiusTR,
              );
              if (edgeMult <= 0.05) continue;

              const col = Math.max(0, Math.min(surf.cols - 1, Math.floor(localX / CELL_WIDTH)));
              const baseArcY = getRoundedTopY(
                localX,
                surf.rect.width,
                surf.rect.top,
                surf.radiusTL,
                surf.radiusTR,
              );
              const topSurfaceY = baseArcY - surf.heights[col];

              if (prevY <= topSurfaceY + 6 && f.y >= topSurfaceY) {
                if (Math.random() < 0.72) {
                  depositOnArray(
                    surf.heights,
                    surf.cols,
                    localX,
                    surf.rect.width,
                    surf.radiusTL,
                    surf.radiusTR,
                    surf.maxDrift,
                    f.radius * 0.8,
                    true,
                  );
                  flakes[i] = createFlake(false);
                  landedOnObject = true;
                  break;
                }
              }
            }
          }
          if (landedOnObject) continue;

          const floorCol = Math.max(0, Math.min(cols - 1, Math.floor(f.x / CELL_WIDTH)));
          const groundY = height - floorHeights[floorCol];

          if (f.y >= groundY) {
            depositOnArray(floorHeights, cols, f.x, width, 0, 0, maxFloor, f.radius * 0.85, false);
            flakes[i] = createFlake(false);
            continue;
          }

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(238, 232, 224, ${(f.alpha * 0.58).toFixed(2)})`
            : `rgba(128, 152, 144, ${Math.min(0.68, f.alpha * 0.75)})`;
          ctx.fill();

          if (!isDark && f.radius > 1.9) {
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius * 0.52, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, f.alpha)})`;
            ctx.fill();
          }
        }

        for (let i = puffs.length - 1; i >= 0; i -= 1) {
          const p = puffs[i];
          p.vy += 340 * dt;
          p.vx *= 0.98;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha -= 1.2 * dt;

          if (p.alpha <= 0.04 || p.y > height + 10) {
            puffs.splice(i, 1);
            continue;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(255, 253, 249, ${p.alpha})`
            : `rgba(148, 170, 162, ${p.alpha * 0.88})`;
          ctx.fill();
        }
      }

      for (let s = 0; s < activeSurfaces.length; s += 1) {
        const surf = activeSurfaces[s];
        if (surf.rect.top < 64) continue;
        drawObjectSnowCap(surf, isDark);
      }

      drawFloorDrift(isDark);

      // Cursor snow effects: idle orbit + frost shedding, move trail, click burst & ripple
      if (!prefersReduced) {
        const isIdleMouse =
          pointer.active && pointer.isMouse && now - pointer.lastMoveTime > 200;

        if (isIdleMouse) {
          pointer.idleEmitAccum += dt;
          if (pointer.idleEmitAccum >= 0.16 && cursorParticles.length < 140) {
            pointer.idleEmitAccum = 0;
            const orbitAngle = Math.random() * Math.PI * 2;
            cursorParticles.push({
              x: pointer.x + Math.cos(orbitAngle) * 10,
              y: pointer.y + Math.sin(orbitAngle) * 10,
              vx: Math.cos(orbitAngle) * 12 + (Math.random() - 0.5) * 10,
              vy: 18 + Math.random() * 20,
              radius: 1.5 + Math.random() * 1.4,
              life: 0,
              maxLife: 0.65,
              crystal: Math.random() < 0.35,
              angle: orbitAngle,
              spin: 2.2,
            });
          }

          // Subtle breathing frost halo + 3 orbiting ice motes when cursor rests
          const pulse = 11 + Math.sin(now * 0.0045) * 1.8;
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, pulse, 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? 'rgba(223, 179, 92, 0.36)'
            : 'rgba(94, 124, 114, 0.34)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          for (let m = 0; m < 3; m += 1) {
            const a = now * 0.0024 + (m * Math.PI * 2) / 3;
            const mx = pointer.x + Math.cos(a) * pulse;
            const my = pointer.y + Math.sin(a) * pulse;
            ctx.beginPath();
            ctx.arc(mx, my, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = isDark ? 'rgba(245, 239, 230, 0.8)' : 'rgba(94, 124, 114, 0.72)';
            ctx.fill();
          }
        } else if (pointer.active && pointer.isMouse) {
          // Subtle frost tip highlight while moving
          drawSnowCrystal(
            ctx,
            pointer.x,
            pointer.y,
            4.5,
            now * 0.003,
            isDark ? 'rgba(245, 239, 230, 0.55)' : 'rgba(94, 124, 114, 0.45)',
          );
        }

        // Expanding click frost ripples
        for (let i = clickRipples.length - 1; i >= 0; i -= 1) {
          const r = clickRipples[i];
          r.age += dt;
          const progress = r.age / r.duration;
          if (progress >= 1) {
            clickRipples.splice(i, 1);
            continue;
          }
          const eased = 1 - Math.pow(1 - progress, 3);
          const radius = 6 + eased * 34;
          const alpha = (1 - progress) * 0.72;
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? `rgba(223, 179, 92, ${alpha.toFixed(2)})`
            : `rgba(94, 124, 114, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Move trail & click burst particles
        for (let i = cursorParticles.length - 1; i >= 0; i -= 1) {
          const p = cursorParticles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            cursorParticles.splice(i, 1);
            continue;
          }
          p.vy += 65 * dt;
          p.vx *= 0.96;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.spin * dt;

          const alpha = (1 - p.life / p.maxLife) * 0.85;
          const color = isDark
            ? `rgba(245, 239, 230, ${alpha.toFixed(2)})`
            : `rgba(94, 124, 114, ${alpha.toFixed(2)})`;

          if (p.crystal) {
            drawSnowCrystal(ctx, p.x, p.y, p.radius, p.angle, color);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * (1 - (p.life / p.maxLife) * 0.35), 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();

            if (!isDark) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
              ctx.fill();
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      mutationObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerleave', handlePointerLeave);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-dvh w-screen"
    />
  );
}
