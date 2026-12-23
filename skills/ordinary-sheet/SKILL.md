---
name: ordinary-sheet
description: 'Builds a bottom sheet that follows the finger: dragging, throwing it shut, scrolling inside, the keyboard and focus.'
argument-hint: '[what the sheet holds]'
---

# Bottom sheet

Target: `$ARGUMENTS`

**Gate.** For a short task on a phone that needs the page behind it. A yes or no is a
dialog, a long form is a page. `ordinary-dialog` decides that. On a wide screen this
same content is a dialog or popover.

**Start from `examples/sheet.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words.

## Build it

1. **`<dialog>` with `showModal()`.** Focus, Esc and the top layer come with it
   (`native-elements-first`).
2. **Drag from the handle area,** at least 36px high. If the content can scroll, only
   let the sheet follow when it is at the very top.
3. **Follow the finger exactly downwards.** Upwards, give an eighth of the way.
4. **On release, look at speed first:** faster than 0.5px per ms closes, past 40% of the
   height closes, everything else springs back `[convention]`.
5. **Open in 400ms, close in about 240ms.** Then call `close()`, and focus goes home.
6. **Height:** by content, 85dvh at most. Keep the button above the keyboard and the
   home bar (`env(safe-area-inset-bottom)`).
7. **A visible close button.** Dragging is never the only way.

Vaul does most of this in React. If the project has it, use it.

## What usually goes wrong

| Look for | Fix |
|---|---|
| The page scrolls behind it | `overscroll-behavior: contain`, and lock the page (`scroll-lock`) |
| It lags behind the finger | No transition while dragging |
| A gap below it when pulled up | Let the surface continue below the edge |
| Typed text gone after a swipe | Keep a draft, or ask |

**Done when** pulled a little, pulled far, thrown, closed halfway through opening, used
with the keyboard open, and used without dragging. A real phone has to confirm the feel.

**Report** what you built, how to try it, and what is not verified.

## Shared by every ordinary skill

- **What wins:** WCAG, then what the user or `DESIGN.md` decided, then the project's
  own tokens, then the values here. Never add a second system to fix one value.
- **Evidence:** `[spec]` is required, `[measured]` has a source, `[convention]` is a
  default, and so is any number without a tag.
- **An id in brackets,** such as (`touch-target`), is a rule. `ordinary-rule` looks it up.
- **Paths** start in this skill's folder, `${CLAUDE_SKILL_DIR}`, and `../` is the
  skill next door. If it is not installed, do the step without it and say so.
- **Before calling it done:** text at 4.5:1, targets of at least 24px, visible focus,
  nothing by colour alone, usable at 320px. Look at it running, or say you could not.
