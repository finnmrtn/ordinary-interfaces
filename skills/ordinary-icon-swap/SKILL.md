---
name: ordinary-icon-swap
description: 'Swaps one icon for another in place: copy to check, play to pause, menu to close. Includes the label, the return and the timing.'
argument-hint: '[which icon, into which]'
---

# Icon swap

Target: `$ARGUMENTS`

**Gate.** The icon has to report something: a state (playing, open) or a result
(copied). If nothing changed, nothing swaps.

**Start from `examples/icon-swap.html`.** It works without a library. Take its
behaviour, and use the project's own component library, tokens and words. Its looks are
only a placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## State or result?

| | State, such as play | Result, such as copied |
|---|---|---|
| Shows | what a press will do next | that it worked |
| Returns | on the next press | by itself after about 1.5s |
| Label | changes with the icon | stays, and "Copied" is announced (`live-regions`) |

With a toggle, change the label or set `aria-pressed`. Not both, or it says "Pause,
pressed".

## Build it

1. **Both icons share one grid cell** inside a button of fixed size. Nothing around it
   moves.
2. **Cross over:** opacity in 150ms, scale from 0.6 to 1 in 200ms `[convention]`. Not
   from zero (`never-scale-zero`).
3. **Related shapes move their lines.** Two bars turn into a cross. Do this only if the
   paths match, otherwise cross over.
4. **Same frame, stroke and weight** for both (`icon-stroke-weight`).
5. **Show the check only once it worked.** If copying fails, say so.

## What usually goes wrong

| Look for | Fix |
|---|---|
| The check stays, or vanishes too early after two clicks | Clear the old timer first |
| The button gets wider at "Copied!" | Reserve the width of the longer word |
| Nothing for screen readers | `aria-label` on the button, icons hidden |

**Done when** it survives five fast clicks, reads correctly aloud, and swaps without
scaling under reduced motion.

**Report** what you built, how to try it, and what is not verified.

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
