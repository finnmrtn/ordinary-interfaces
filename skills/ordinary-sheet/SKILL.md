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
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **`<dialog>` with `showModal()`.** Focus, Esc and the top layer come with it
   (`native-elements-first`).
2. **Make sheet and list one scroller,** as in the example: an empty space first, then
   the sheet. A pull that starts deep in the list goes on into the sheet without letting
   go, with the momentum of the phone. Two scrollers inside each other stop dead at the
   seam.
3. **Pull it from anywhere:** header, list, and up from the button that opens it. A
   mouse can pull too.
4. **The backdrop follows the position,** not a clock.
5. **It can be caught at any moment,** also while it closes.
6. **On release, look at speed first:** faster than 0.5px per ms closes, past 40% of the
   height closes, everything else springs back `[convention]`.
7. **One spring for everything:** opening, letting go, closing. It starts with the speed
   of the finger, without bounce (`spring-physics`). Then call `close()`, and focus goes
   home.
8. **Height:** by content, 85dvh at most. Keep the button above the keyboard and the
   home bar (`env(safe-area-inset-bottom)`).
9. **A visible way to close.** Dragging is never the only way.

Vaul does most of this in React. If the project has it, use it.

## What usually goes wrong

| Look for | Fix |
|---|---|
| It grows out of the button, or arrives smaller and swells | A sheet comes up from its edge, at its own width and size. The page behind it stays where it is. Growing out of a button is for popups and menus |
| The page scrolls behind it | `overscroll-behavior: contain`, and lock the page (`scroll-lock`) |
| It lags behind the finger | No transition while dragging |
| Momentum from the list throws the sheet shut | A scroll that began in the list ends at its top |
| A double click opens and closes it | Ignore the second click |
| Touching it while it opens closes it | Without a pull it goes on where it was going |
| Tab to a fixed button makes the list jump | Keep the scroll position when focus lands on it |
| The header does nothing once the list is scrolled | Hold the list where it is and move the sheet, as in the example |
| People need the map or list behind it | Not modal: no dimming, and two heights, half and full. The example is the modal kind |
| A press on the button while it closes is lost | Open it again from where it is |
| Typed text gone after a swipe | Keep a draft, or ask |

**Done when** pulled a little, pulled far, thrown, closed halfway through opening, used
with the keyboard open, and used without dragging. A real phone has to confirm the feel.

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
