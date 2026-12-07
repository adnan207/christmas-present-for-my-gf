# 001 — Add global MotionConfig reduced-motion and shared easing tokens

- **Status**: TODO
- **Commit**: `3aa3631`
- **Severity**: HIGH
- **Category**: Accessibility / Cohesion & tokens
- **Estimated scope**: 3 files, small CSS + wrapper edits

## Problem

1. JS-driven `motion` springs in `EnvelopeHero`, `LetterCard`, and `TreeCanvas` still translate and scale when `prefers-reduced-motion: reduce` is enabled because `src/App.tsx:33` has no `<MotionConfig reducedMotion="user">` wrapper, while `src/styles/index.css:172-178` only clamps CSS `transition-duration` and `animation-duration`.
2. `src/styles/index.css:109-111` defines a custom press curve inline (`cubic-bezier(0.2, 0.8, 0.2, 1)`) paired with bare `ease`, and `src/components/tree/TreeStudio.tsx:216` relies on Tailwind's weak default `transition-transform` (`150ms cubic-bezier(0.4, 0, 0.2, 1)`).

```css
/* src/styles/index.css:109-111 — current */
.pressable {
  transition: transform 110ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color 160ms ease, border-color 160ms ease;
}
```

```tsx
/* src/App.tsx:33-35 — current */
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">
```

## Target

Introduce shared easing tokens on `:root` and wrap the app in `<MotionConfig reducedMotion="user">` so OS reduced-motion drops positional springs while preserving opacity/color feedback:

```css
/* target in :root */
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);

.pressable {
  transition:
    transform 140ms var(--ease-out),
    background-color 160ms ease,
    border-color 160ms ease;
}
```

```tsx
/* target in src/App.tsx */
import { MotionConfig } from 'motion/react';
...
<MotionConfig reducedMotion="user">
  <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)]">...</div>
</MotionConfig>
```

## Repo conventions to follow

- Design tokens live on `:root` in `src/styles/index.css:3-24`.
- Global utility classes (`.pressable`, `.glass-chrome`) live in `src/styles/index.css:108-130`.

## Steps

1. In `src/styles/index.css`, add `--ease-out: cubic-bezier(0.23, 1, 0.32, 1);` and `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);` inside `:root, [data-theme="light"]` (`src/styles/index.css:3`).
2. Update `.pressable` at `src/styles/index.css:109-111` to `transition: transform 140ms var(--ease-out), background-color 160ms ease, border-color 160ms ease;`.
3. In `src/components/tree/TreeStudio.tsx:216` and `src/components/tree/TreeStudio.tsx:296`, update both `Switch.Thumb` elements to use `transition-transform duration-200 ease-[var(--ease-out)]`.
4. In `src/App.tsx:1-35`, import `{ MotionConfig } from 'motion/react'` and wrap `<div className="min-h-dvh ...">` inside `<MotionConfig reducedMotion="user">`.

## Boundaries

- Do NOT modify `src/styles/index.css` palette colors or `@media (hover: hover)` gating.
- Do NOT alter `bulbTwinkle` or `bulbCascade` keyframes in this plan.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run build` completes with exit code 0 and zero TypeScript errors.
- **Feel check**:
  - Toggle `prefers-reduced-motion: reduce` in DevTools Rendering panel: opening the envelope and switching tree tiers cross-fade cleanly without sliding or bouncing.
  - At normal motion, pressing any button shows crisp `140ms` scale-down (`0.97`) and flipping `Switch` thumbs lands smoothly with `var(--ease-out)`.
- **Done when**: Build passes, `:root` exposes `--ease-out` / `--ease-in-out`, and `App` is wrapped in `MotionConfig reducedMotion="user"`.
