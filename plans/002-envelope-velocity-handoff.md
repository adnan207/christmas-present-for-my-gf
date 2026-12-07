# 002 — Hand off release velocity when envelope flick commits open

- **Status**: TODO
- **Commit**: `3aa3631`
- **Severity**: MEDIUM
- **Category**: Interruptibility
- **Estimated scope**: 1 file (`src/components/EnvelopeHero.tsx`), ~15 lines

## Problem

When the visitor flicks the envelope upward past the commit threshold (`src/components/EnvelopeHero.tsx:91-92`), `commitOpen()` flips `isOpened = true`, which triggers the `useEffect` at `src/components/EnvelopeHero.tsx:33-39`. That effect calls `animate(dragY, -120, ...)` without passing `velocityRef.current`, creating a velocity reset seam right after the finger leaves the screen:

```tsx
/* src/components/EnvelopeHero.tsx:33-39 — current */
  useEffect(() => {
    animate(dragY, isOpened ? -120 : 0, {
      type: 'spring',
      bounce: isOpened ? 0.14 : 0,
      duration: 0.42,
    });
  }, [isOpened, dragY]);
```

## Target

Pass `velocity: velocityRef.current` into `animate(dragY, ...)` when opening via drag release, and reset `velocityRef.current = 0` once consumed so external button clicks still animate from rest:

```tsx
/* target */
  useEffect(() => {
    const initialVelocity = velocityRef.current;
    velocityRef.current = 0;
    animate(dragY, isOpened ? -120 : 0, {
      type: 'spring',
      bounce: isOpened ? 0.15 : 0,
      duration: 0.42,
      velocity: initialVelocity,
    });
  }, [isOpened, dragY]);
```

## Repo conventions to follow

- `src/components/EnvelopeHero.tsx:94-99` already passes `velocity: velocityRef.current` when snapping back to `0` on cancel.

## Steps

1. In `src/components/EnvelopeHero.tsx:33-39`, capture `const initialVelocity = velocityRef.current; velocityRef.current = 0;` before calling `animate(dragY, ...)`, and pass `velocity: initialVelocity`.
2. In `handleToggle` (`src/components/EnvelopeHero.tsx:46-53`) and the CTA button handler (`src/components/EnvelopeHero.tsx:124-127`), ensure `velocityRef.current = 0` so non-drag triggers never inherit stale velocity.

## Boundaries

- Do NOT modify the SVG envelope geometry or layout in `src/components/EnvelopeHero.tsx`.
- Do NOT change the `0.99` deceleration projection constant at line `89`.

## Verification

- **Mechanical**: `npm run build` passes with zero TypeScript errors.
- **Feel check**:
  - In DevTools at 10% animation playback speed, flick the envelope upward quickly and confirm the flap continues moving at the finger's release speed without stuttering or pausing at the commit point.
  - Tap the wax seal gently (without dragging) and confirm it opens smoothly from zero initial velocity.
- **Done when**: Fast upward flicks seamlessly hand off release velocity into the spring open animation.
