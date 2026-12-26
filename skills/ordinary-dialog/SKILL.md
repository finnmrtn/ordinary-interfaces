---
name: ordinary-dialog
description: 'Designs, builds and fixes dialogs, sheets, popovers, menus and toasts: choosing the right one or none, sizes, buttons, focus, dismissal and stacking.'
argument-hint: '[the overlay, or a path]'
---

# Dialogs and overlays

Target: `$ARGUMENTS`

An overlay interrupts. Most of the time something on the page would do.

## Gate: does it have to interrupt?

| Situation | Use |
|---|---|
| It happened, nothing to decide | change the page itself, or a toast |
| The action can be undone | do it, and offer undo in a toast |
| Extra information about one element | popover (`overlay-taxonomy`) |
| Picking an action or value | menu |
| A short task that needs the page behind it | side sheet |
| A decision that has to come first | dialog |
| More than about 5 fields, or several steps | a page with its own URL |

An overlay opened from an overlay means the first one should have been a page
(`overlay-stacking`).

## Dialog

- **The title is the question or the task:** "Delete 3 files?" Not "Confirm" or "Are
  you sure?"
- **The body adds only what the title leaves out:** what is lost, who is affected.
- **Buttons answer the title:** "Delete files" and "Cancel" (`verb-first-buttons`).
  Never "Yes" and "OK".
- **Two buttons.** A third means there is a second question.
- **Focus** starts on the first field, or on the safe button if it is destructive. It
  is trapped, and goes back to the trigger afterwards (`focus-trap`).

## Values

For the exact numbers, open the one entry you need in `references/overlays.md`.

| Part | Do |
|---|---|
| Width | 400 to 560px for a decision `[convention]`, height by content |
| Long content | Body scrolls, title and buttons stay |
| On phones | A bottom sheet (`dialog-to-sheet`), following the finger (`sheet-drag-contract`) |
| Behind it | Dimmed (`backdrop-spec`), not scrolling, not jumping (`scroll-lock`) |
| Closing | Esc always. A click outside too, unless something was typed (`dismiss-contract`) |
| Near an edge | Flip, shift, then limit the height (`anchor-collision`) |
| Opening | A popup or menu from its trigger (`transform-origin`), a sheet from its edge at full size, never scaled. 150 to 250ms, closing faster |
| By shortcut | No animation |

## Toast

- For something that finished elsewhere. Not for errors in a form, and not to repeat
  what the page already shows.
- One line, one action at most, usually "Undo".
- Stays while hovered or focused. With an action or an error it stays until closed
  (`toast-budget`).

## Build on the platform

`<dialog>` with `showModal()` brings focus trapping, Esc and the top layer. The
`popover` attribute brings light dismiss. Use these or the project's headless
library before writing your own (`native-elements-first`).

## What usually goes wrong

| Look for | Fix |
|---|---|
| `z-index: 9999` | The top layer, or a small named scale |
| A dialog to confirm something harmless | Do it, and offer undo |
| Form data lost by a click outside | Ask, or keep the draft |
| A tooltip holding a link | A popover, since a tooltip cannot be reached |
| The page jumps when it opens | Reserve the scrollbar |
| Newsletter dialog on load | Remove it |

## Done when

Opened and closed by mouse, touch and keyboard, interrupted halfway, with content
twice as long, at 320px, with the phone keyboard open.

**Report** which overlays were removed or changed in kind, and what is not verified.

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
