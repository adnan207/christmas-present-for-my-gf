# 003 — Fix ornament entrance scale physicality and add sliding Tab indicator

- **Status**: TODO
- **Commit**: `3aa3631`
- **Severity**: MEDIUM
- **Category**: Physicality & origin / Cohesion
- **Estimated scope**: 2 files (`TreeCanvas.tsx`, `TreeStudio.tsx`)

## Problem

1. In `src/components/tree/TreeCanvas.tsx:354-362`, newly placed ornaments enter from `scale: 0.4` and exit to `scale: 0.2`, which feels overly shrunk/poppy rather than emerging from a physical near-scale (`0.88`):

```tsx
/* src/components/tree/TreeCanvas.tsx:354-362 — current */
                initial={{ x: posX, y: posY, scale: 0.4, opacity: 0 }}
                animate={{
                  x: posX,
                  y: posY,
                  scale: isDraggingThis ? 1.18 : 1,
                  opacity: isDraggingThis && drag.isOutsideRemoveZone ? 0.55 : 1,
                  rotate: ornament.rotation,
                }}
                exit={{ scale: 0.2, opacity: 0 }}
```

2. In `src/components/tree/TreeStudio.tsx:149-174`, switching between `Susun`, `Warna`, `Lampu`, and `Hiasan` snaps the active background abruptly instead of sliding cleanly between tabs.

```tsx
/* src/components/tree/TreeStudio.tsx:149-174 — current */
            <Tabs.List
              aria-label="Alat dekorasi pohon Natal"
              className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface-muted)] p-1.5"
            >
              {[ ... ].map((tab) => (
                <Tabs.Tab ... className="pressable min-h-11 rounded-xl ... data-[active]:bg-[var(--surface)] ...">
```

## Target

1. Set ornament `initial` to `{ x: posX, y: posY, scale: 0.85, opacity: 0 }` and `exit` to `{ scale: 0.85, opacity: 0 }` with `{ type: 'spring', duration: 0.35, bounce: 0.22 }`.
2. Add Base UI's `<Tabs.Indicator />` inside `<Tabs.List className="relative grid grid-cols-4 ...">` using `transition-transform duration-200 ease-[var(--ease-out)]` so the active pill glides across tabs without restarting on rapid clicks.

## Repo conventions to follow

- `@base-ui/react/tabs` (`v1.9.0`) exports `Tabs.Indicator` directly (`node_modules/@base-ui/react/tabs/index.d.ts:3`).
- Use `--ease-out` defined in `src/styles/index.css`.

## Steps

1. In `src/components/tree/TreeCanvas.tsx:354-367`, replace `scale: 0.4` and `scale: 0.2` with `scale: 0.85`, and tune the spring transition to `{ type: 'spring', bounce: 0.22, duration: 0.35 }`.
2. In `src/components/tree/TreeStudio.tsx:149-174`, add `relative` to `Tabs.List`, remove `data-[active]:bg-[var(--surface)] data-[active]:shadow-xs` from `Tabs.Tab` (keeping `relative z-10`), and render `<Tabs.Indicator className="absolute top-1.5 bottom-1.5 left-0 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] rounded-xl bg-[var(--surface)] shadow-xs transition-[transform,width] duration-200 ease-[var(--ease-out)]" />` inside `Tabs.List`.

## Boundaries

- Do NOT animate `Tabs.Panel` height/layout properties.
- Do NOT break keyboard tab switching (`ArrowLeft`/`ArrowRight`).

## Verification

- **Mechanical**: `npm run build` succeeds with zero TypeScript errors.
- **Feel check**:
  - Rapidly click across `Susun -> Warna -> Lampu -> Hiasan -> Susun` and confirm the pill indicator retargets mid-slide without snapping back to zero.
  - Tap branches to place ornaments and drag outside to remove; confirm ornaments settle naturally from `0.85` scale without shrinking into a pinpoint.
- **Done when**: Tab indicator glides smoothly under `200ms` and ornament pop feels grounded.
