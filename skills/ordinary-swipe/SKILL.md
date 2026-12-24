---
name: ordinary-swipe
description: 'Adds swipe actions to a list row, such as archive or delete, with the right thresholds, resistance and a visible alternative.'
argument-hint: '[the row, and its actions]'
---

# Swipe actions

Target: `$ARGUMENTS`

**Gate.** Swiping is a shortcut and nobody sees it. The action must also exist as a
button or in a menu (WCAG 2.5.7 `[spec]`). No other horizontal gesture may live in the
same place, such as a carousel or the system back swipe at the screen edge.

**Start from `examples/swipe.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Values

All `[convention]`.

| Moment | Do |
|---|---|
| Starts | after 8px, and only if sideways is more than up and down |
| Follows | the finger exactly. On a side without actions, a fifth of the way |
| Opens | past half the width of the action, or when flicked faster than about 0.4px per ms |
| Runs the action | past 60% of the row, never on speed alone |
| Settles | in 200 to 250ms, from where the finger let go |

## Build it

1. **`touch-action: pan-y`** on the row. The browser keeps scrolling, you get the
   sideways part.
2. **One row open at a time.** Esc, scrolling or another row closes it.
3. **Actions behind a closed row are `inert`.** Otherwise the keyboard lands on hidden
   buttons.
4. **Two actions per side at most,** each with a word, not only an icon.
5. **Follow a delete with undo,** see `ordinary-undo`.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Rows open while scrolling | Decide the direction once, at the start |
| The tap after a swipe opens the row | Ignore the click that ends a swipe |
| `pointercancel` leaves it half open | Treat it as letting go without an action |

**Done when** short, long and cancelled swipes behave, scrolling through the list opens
nothing, and every action works without swiping. A real phone has to confirm the feel.
Say so if you had none.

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
