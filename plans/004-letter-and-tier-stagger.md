# 004 — Add subtle stagger to letter paragraph reveal and tree tier assembly

- **Status**: TODO
- **Commit**: `3aa3631`
- **Severity**: LOW
- **Category**: Cohesion & missed opportunities
- **Estimated scope**: 2 files (`LetterCard.tsx`, `TreeCanvas.tsx`)

## Problem

1. In `src/components/LetterCard.tsx:172-176`, when the letter unfolds, all paragraphs appear at once inside a single card fade rather than leading the eye down the note with a light `45ms` stagger.
2. In `src/components/tree/TreeCanvas.tsx:215-221`, switching between `3`, `4`, and `5` tree tiers animates every tier simultaneously instead of cascading bottom-to-top (`35ms` per tier).

```tsx
/* src/components/LetterCard.tsx:172-176 — current */
              <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--ink)] select-text">
                {config.letterParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
```

```tsx
/* src/components/tree/TreeCanvas.tsx:215-221 — current */
            <motion.g
              key={`tier-${tree.tiers}-${tierIdx}`}
              initial={{ opacity: 0, scale: 0.92, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.16, duration: 0.4 }}
```

## Target

Apply a non-blocking `35–45ms` stagger (`delay: idx * 0.045` capped at `0.18s` on letter paragraphs, `delay: revIdx * 0.035` on tree tiers) with `y: 8 -> 0` and `opacity: 0 -> 1`.

## Repo conventions to follow

- Uses `motion` spring defaults (`bounce: 0`, `duration: 0.35`) in `LetterCard.tsx` and (`bounce: 0.16`, `duration: 0.38`) in `TreeCanvas.tsx`.

## Steps

1. In `src/components/LetterCard.tsx:173-175`, change each `<p key={idx}>` to `<motion.p key={idx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.34, delay: Math.min(idx * 0.045, 0.18) }}>`.
2. In `src/components/tree/TreeCanvas.tsx:219`, add `delay: revIdx * 0.035` to the tier `transition` object so lower tiers settle just ahead of the crown.

## Boundaries

- Never block clicks or text selection during the stagger.
- Under `MotionConfig reducedMotion="user"` (Plan `001`), vertical offsets are suppressed automatically.

## Verification

- **Mechanical**: `npm run build` exits with code 0.
- **Feel check**:
  - Open the envelope and watch the letter paragraphs settle top-to-bottom within ~250ms.
  - Switch between `3 Tingkat` and `5 Tingkat` and confirm the tiers stack rhythmically bottom-to-top.
- **Done when**: Both letter unfold and tier assembly read as choreographed rather than instantaneous swaps.
