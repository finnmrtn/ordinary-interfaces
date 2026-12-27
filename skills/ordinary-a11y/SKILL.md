---
name: ordinary-a11y
description: 'Checks only the seven accessibility gates: contrast, never colour alone, hit areas, text alternatives, focus, motion and reflow. Pass, fail or unverified.'
argument-hint: '[file, component or path]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# The seven gates

Target: `$ARGUMENTS`

**Gate.** This is pass or fail on the floors and nothing else. Opinions about the
design go to `ordinary-review`. This command does not edit code.

Read `references/accessibility.md` and `references/a11y-implementation.md`.

| Gate | How to check it | Rule |
|---|---|---|
| 1. Contrast | `python3 "${CLAUDE_SKILL_DIR}/../ordinary-contrast/scripts/contrast.py" "#fg" "#bg"` on the rendered value, at the worst point of a gradient, in both themes. 4.5:1 text, 3:1 large text and components | `wcag-contrast` |
| 2. Never colour alone | View in greyscale. Each state still tells itself apart | `red-green-color-blindness` |
| 3. Hit areas | Measure the area, not the sign. 24×24px is the floor. For a finger 44×44, on Android 48×48dp, other devices in the rule. No two areas overlap | `touch-target` |
| 4. Text alternatives | Each informative image, icon button and chart has a name that says what it does | `alt-by-purpose` |
| 5. Focus | Tab through all of it. Focus is always visible, in order, and never hidden behind something | `focus-visible` |
| 6. Motion | Turn on reduced motion. Nothing flashes over three times a second, and each change leaves a static cue | `reduced-motion` |
| 7. Reflow | 320 CSS px wide without sideways scrolling, and 200% text zoom without clipping | `wcag-layout` |

**Report** one line per gate: `PASS`, `FAIL` with the measured value and the fix, or
`UNVERIFIED` with what you would need. A gate you could not test is never a pass.
Under 44px but over 24px misses the size of the platform, not WCAG AA.

**Done when** all seven have a line. Close with one sentence: all seven pass, or
they do not. No score.

## Shared by every ordinary skill

- **Three values:** show only what this moment needs. Nothing jumps: what stays on
  screen travels to its new place. Daily things stay quiet, delight is for rare moments.
- **What wins:** WCAG, then what the user or `DESIGN.md` decided, then the project's
  own tokens, then the values here. Never add a second system to fix one value.
- **Evidence:** `[spec]` is required, `[measured]` has a source, `[convention]` is a
  default, and so is any number without a tag.
- **An id in brackets,** such as (`touch-target`), is a rule. `ordinary-rule` looks it up.
- **Paths** start in this skill's folder, `${CLAUDE_SKILL_DIR}`, and `../` is the
  skill next door. If it is not installed, do the step without it and say so.
- **Before calling it done:** text at 4.5:1, targets of at least 24px, visible focus,
  nothing by colour alone, usable at 320px. Look at it running, or say you could not.
