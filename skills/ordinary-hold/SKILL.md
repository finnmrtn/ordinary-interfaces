---
name: ordinary-hold
description: 'Builds a hold-to-confirm button for an action that cannot be undone, with a filling progress, cancelling and a way for people who cannot hold.'
argument-hint: '[the action]'
---

# Hold to confirm

Target: `$ARGUMENTS`

**Gate.** Can it be undone? Then do it and offer undo, see `ordinary-undo`. Does it need
explaining, such as what gets lost? Then use a dialog. Holding is for a clear, rare,
final action.

**Start from `examples/hold.html`.** It works without a library. Take its behaviour, and
use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **The label says it:** "Hold to delete". Without the word nobody guesses.
2. **Fill it from the side** with a copy of the label on top, cut by `clip-path`.
   Linear, because it shows time.
3. **1 to 1.5 seconds** `[convention]`. Under that it happens by accident.
4. **Letting go cancels,** and it empties in 200ms. Leaving the window or losing focus
   cancels too.
5. **Space and Enter hold too.** Ignore the key repeat.
6. **A short press offers another way:** a plain "Delete now" beside it. Voice control,
   switches and screen readers cannot hold.
7. **Say what happened,** and disable the button.

## What usually goes wrong

| Look for | Fix |
|---|---|
| The phone opens a menu or selects text | `user-select: none`, and stop the context menu |
| A double click deletes | The second way appears beside it, never under the pointer |
| Reduced motion removes the fill | Keep it. It is information, not decoration |
| Colour is the only sign of danger | The word carries it (`red-green-color-blindness`) |

**Done when** a click, a half hold, a full hold, the keyboard and a click from assistive
technology all do the right thing.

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
