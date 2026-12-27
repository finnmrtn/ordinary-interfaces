---
name: ordinary-split
description: 'Builds panels people can resize: a dragged divider, limits, collapsing, keyboard, and remembering the width.'
argument-hint: '[the panels]'
---

# Resizable panels

Target: `$ARGUMENTS`

**Gate.** Do people really need different widths, as with files next to a document? If
one width suits all, set it. On a phone there is no divider: show one panel at a time.

**Start from `examples/split.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **The line is 1px, the grip 24px wide, 44px for a finger.** Invisible, but easy to
   hit (`touch-target`).
2. **Set one CSS variable** while dragging. Do not re-render the content.
3. **Limits for both sides:** the smallest width at which the content still works. Stop
   there.
4. **Past half the minimum it collapses.** A visible button does the same and brings it
   back.
5. **Double click returns to the default.**
6. **Remember it** per person and per screen. Read it before the first paint.

| For the keyboard | |
|---|---|
| Role | `separator`, focusable, with `aria-valuenow`, `min` and `max` |
| Name | what it changes: "Width of the file list" |
| Arrows | about 2% per press |
| Home, End | smallest, largest |
| Enter | collapse and back |

## What usually goes wrong

| Look for | Fix |
|---|---|
| The drag stops over an iframe | Capture the pointer |
| Text is selected while dragging | Prevent the default on `pointerdown` |
| Broken after moving to a smaller window | Apply the limits again on resize |
| Cannot shrink below its content | `minmax(0, 1fr)` |

**Done when** dragged to both ends and beyond, moved by keyboard, collapsed, reloaded,
and opened in a narrow window.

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
