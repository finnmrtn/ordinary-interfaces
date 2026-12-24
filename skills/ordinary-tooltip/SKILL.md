---
name: ordinary-tooltip
description: 'Builds tooltips that wait the first time and are instant for the next, reachable by keyboard, and never the only place for information.'
argument-hint: '[the elements]'
---

# Tooltip

Target: `$ARGUMENTS`

**Gate.** A tooltip is a bonus. Phones never show it. Anything people need goes on the
page, and anything with a link or button is a popover. If every label needs explaining,
change the labels.

**Start from `examples/tooltip.html`.** It works without a library. Take its behaviour,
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
| First one | after 500ms at rest |
| The next, within 300ms | at once, without animation |
| Keyboard focus | at once |
| Leaving | about 100ms, so the pointer can reach it |
| Touch | not at all |
| Fade | 120ms |

## Build it

1. **One tooltip element** for the page, moved to whatever is active.
2. **The name belongs on the button,** `aria-label`. If the tooltip says more than the
   name, connect it with `aria-describedby`.
3. **Esc closes it, the pointer may enter it, and it stays** until you leave. WCAG
   1.4.13 `[spec]`.
4. **Above by default.** Flip near an edge, and stay 8px inside (`anchor-collision`).
5. **Under about 8 words.** Add the shortcut if there is one.
6. **Close it on press.** It has done its job.

## What usually goes wrong

| Look for | Fix |
|---|---|
| `title` attribute | Slow, and no keyboard. Replace it |
| Tooltip on a disabled button | Keep it focusable, use `aria-disabled`, or write the reason beside it |
| It repeats the visible label | Remove it |

**Done when** swept along a toolbar, reached with Tab, closed with Esc, and opened at
every edge of the window.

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
