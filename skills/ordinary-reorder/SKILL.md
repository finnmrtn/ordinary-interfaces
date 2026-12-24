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
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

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
4. **Every row has a place, a speed and a goal,** and one spring loop moves them all. On
   drop, change the real order and let the springs bring each row home. The dropped row
   starts with the speed of the hand (`spring-physics`), and any row can be caught on
   the way.
5. **Past both ends it gives a little,** about a sixth of the way.
6. **Save at once,** and put it back with a message if that fails
   (`optimistic-rollback`).
7. **Scroll the list** when the row is held near its edge.

With dnd-kit or a similar library in the project, use it and check the list below.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Focus is lost after a move | Focus the same handle again |
| Instructions fill the top of a phone | One short sentence. Details in the handle's description |
| Holding Enter picks up and drops over and over | Ignore repeated key events |
| Text gets selected while dragging | Capture the pointer on the handle |
| It says nothing | "Low tide, position 2 of 4" in a live region |
| Tab leaves a row in the air | Leaving the list drops it and saves |
| Pressing a checkbox moves the held row | Controls in a row do their own job |
| The row grows when it is picked up | Extra buttons float, or sit where the handle was |
| Keyboard users never learn the keys | Show them while a row is held: arrows, Space, Esc |
| Dropped in the wrong place | Offer Undo after the drop |
| Order lost on reload | Save a position per item, not the whole list, if others edit too |

**Done when** first, last and middle rows move by all three ways, and a cancelled drag
changes nothing.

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
