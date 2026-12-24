---
name: ordinary-undo
description: 'Replaces Are you sure? with doing it at once and offering undo: delete, archive, move, send. Includes failures and focus.'
argument-hint: '[the action]'
---

# Undo

Target: `$ARGUMENTS`

**Gate.** Can it be taken back, at least for a few seconds? Then do it at once. If it
cannot, such as a payment, ask first or use `ordinary-hold`.

**Start from `examples/undo.html`.** It works without a library. Take its behaviour, and
use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Where does undo live?

| Way | When |
|---|---|
| Wait to send it | Nobody else sees it yet, and it is cheap to lose. Send early if the person leaves |
| Send, then reverse | The server can restore. Safest for data |
| Trash | It matters. Undo for seconds, trash for weeks |

## Build it

1. **Change the screen first.** Remove the row, move the card.
2. **Say what, and offer one button:** "Deleted Contract.pdf" and "Undo".
3. **5 to 10 seconds** `[convention]`, longer while it is hovered or focused.
4. **Undo restores the exact place,** selection and scroll included.
5. **Ctrl or Cmd Z works too,** except in a text field.
6. **A second action finishes the first,** or both stay in a history. Decide which.
7. **If the server refuses, it comes back** with the reason (`optimistic-rollback`).
8. **Focus** goes to Undo or the next row. Never nowhere.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Closing the tab loses the delete | Send what is waiting on `pagehide`, with `keepalive` |
| 20 items deleted, 20 messages | One message, one undo for all |
| Undo is the only way back | Add the trash |

**Done when** undone, not undone, refused by the server, done twice quickly, and done by
keyboard.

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
