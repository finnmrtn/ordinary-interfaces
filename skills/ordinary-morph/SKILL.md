---
name: ordinary-morph
description: 'Morphs one element into another so people see it is the same thing: a button that becomes a panel, a card that becomes a page, a thumbnail that becomes a photo.'
argument-hint: '[from what, into what]'
---

# Morph

Target: `$ARGUMENTS`

**Gate.** The two have to be the same thing. A button that opens an unrelated page does
not morph, it navigates. Something opened dozens of times a day, or by shortcut, changes
at once. A bottom sheet does not grow out of its button either: it comes up from the edge
at its own size, and `ordinary-sheet` builds that. A popup, a menu or a card may.

**Start from `examples/morph.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Pick the technique

| Case | Use |
|---|---|
| Button into a panel of the same colour | `clip-path` on the finished panel, as in the example. Text and corners never stretch |
| Card into a page, thumbnail into a photo, on one page | One number from 0 to 1 that a spring moves, and everything drawn from it, as in `examples/morph-card.html`. It turns round halfway without a jump |
| Between two real pages | `document.startViewTransition` or `@view-transition`, with shared names set just before and removed after |
| React with Motion | the same `layoutId` on both, and `layout` on children whose text would stretch |

## Build it

1. **Lay out both ends for real.** Each has its normal size and is right without motion.
2. **Measure the start when it opens,** not on load. The button may have moved.
3. **Move the container, fade the content.** The old content is gone in about 80ms, the
   new one follows after about 100ms. Two texts on top of each other look broken.
4. **Whatever both ends show travels by itself:** picture, name and price each move from
   their old place to their new one. If they fade out and in again, people see a blank
   panel and not the same thing.
5. **Open in 250 to 350ms, close in about 220ms** `[convention]`, back into the place it
   came from. If that place is gone, fade instead.
6. **Keep it interruptible.** Closing halfway runs back from where it is, with the speed
   it has. Keyframes start again and jump.
7. **On a phone, the back button closes it.** Add a history entry on open.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Stretched text or oval corners | Clip or move the container, do not scale the content |
| A jump at the end | Both ends need the same radius, colour and border |
| It reads as a panel sliding in | Same order at both ends: picture above title stays picture above title. Do not move the title to the other side |
| The new text pops into an empty panel | Hang it below the shared part, let it ride along, and fade it in from about a third of the way |
| Two elements with one transition name | Name only the one that moves |
| A blank or cropped moment in the middle | Slow it to 3 seconds and look. Every frame has to show the thing |
| Focus left behind | Into the panel on open, back to the trigger on close (`focus-trap`) |

**Done when** opened and closed twice quickly, closed halfway, by keyboard, and with
reduced motion, where it only appears.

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
