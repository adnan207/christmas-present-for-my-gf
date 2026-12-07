# Animation Improvement Plans

Audit performed at commit `3aa3631` using the `improve-animations` rubric.

| # | Plan | Severity | Category | Status |
| --- | --- | --- | --- | --- |
| 001 | [Add global MotionConfig reduced-motion and shared easing tokens](001-reduced-motion-and-easing-tokens.md) | HIGH | Accessibility / Cohesion | TODO |
| 002 | [Hand off release velocity when envelope flick commits open](002-envelope-velocity-handoff.md) | MEDIUM | Interruptibility | TODO |
| 003 | [Fix ornament entrance scale physicality and add sliding Tab indicator](003-ornament-physicality-and-tab-indicator.md) | MEDIUM | Physicality / Cohesion | TODO |
| 004 | [Add subtle stagger to letter paragraph reveal and tree tier assembly](004-letter-and-tier-stagger.md) | LOW | Cohesion / Missed opportunities | TODO |

## Recommended Execution Order

1. `001-reduced-motion-and-easing-tokens.md` (establishes `--ease-out`, `--ease-in-out`, and `MotionConfig reducedMotion="user"` used by all later plans)
2. `002-envelope-velocity-handoff.md` (independent gesture refinement on `EnvelopeHero`)
3. `003-ornament-physicality-and-tab-indicator.md` (depends on `--ease-out` from `001`)
4. `004-letter-and-tier-stagger.md` (depends on `MotionConfig` from `001`)
