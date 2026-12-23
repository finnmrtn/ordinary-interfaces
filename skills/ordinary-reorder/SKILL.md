---
name: ordinary-reorder
description: 'Builds a list people can put in their own order: dragging, keyboard, a way without dragging, and saving.'
argument-hint: '[the list]'
---

# Reorder

Target: `$ARGUMENTS`

**Gate.** Is there an order only the person can know? If the right order is by date or
name, sort it for them. For more than about 30 items, "Move to top" beats dragging.

**Start from `examples/reorder.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder: if there is no project to match, design the screen around it too, with real
content, and check it against `../ordinary-base/SKILL.md`.

## Three ways to do it

| Way | How |
|---|---|
| Drag | The whole row with a mouse. On touch the handle at once, the rest of the row after a 250ms hold, so the list still scrolls |
| Keyboard | Space picks up, arrows move, Space drops, Esc puts it back |
| Without dragging | Press a handle, then press the place, with a visible "Cancel". Or "Move up" in a menu. WCAG 2.5.7 `[spec]` |

## Build it

1. **`touch-action: none` on the handle only.** Fields and links inside a row keep
   working.
2. **Drag starts after about 5px** `[convention]`. Less is a press.
3. **The others move when the edge of the dragged row passes their middle.** Measure
   once at the start, in the layout and not on the screen, where rows may still be
   sliding.
4. **On drop,** change the real order, then slide each row from where it was seen, in
   about 200ms, with a transition. A row caught while sliding goes on from there.
5. **Save at once,** and put it back with a message if that fails
   (`optimistic-rollback`).
6. **Scroll the list** when the row is held near its edge.

With dnd-kit or a similar library in the project, use it and check the list below.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Focus is lost after a move | Focus the same handle again |
| Text gets selected while dragging | Capture the pointer on the handle |
| It says nothing | "Low tide, position 2 of 4" in a live region |
| Order lost on reload | Save a position per item, not the whole list, if others edit too |

**Done when** first, last and middle rows move by all three ways, and a cancelled drag
changes nothing.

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
