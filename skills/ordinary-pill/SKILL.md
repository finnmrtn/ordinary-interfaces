---
name: ordinary-pill
description: 'Builds the sliding highlight behind tabs, segmented controls and menus, with text that changes colour exactly at its edge.'
argument-hint: '[the control]'
---

# Sliding highlight

Target: `$ARGUMENTS`

**Gate.** Two to five choices in one row, and the same place shows the result. For more,
use a select or a list. For separate pages, use links, and no arrow keys.

**Start from `examples/pill.html`.** It works without a library. Take its behaviour, and
use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **Two layers.** The normal labels, and on top a copy in the active colours, hidden
   from screen readers.
2. **Cut the copy to the active tab** with `clip-path: inset()`. The text changes colour
   exactly where the edge passes, which a moving box behind it cannot do.
3. **Measure the active tab,** and again when the control changes size or the font
   arrives (`ResizeObserver`).
4. **200 to 250ms** `[convention]`. The content below changes at once and does not wait.
5. **No slide on load.** Turn the transition on one frame later.

| Pattern | Roles | Keys |
|---|---|---|
| Tabs, swap a panel | `tablist`, `tab`, `tabpanel` | One Tab stop, arrows move |
| One setting of several | radio buttons | The browser does it |
| Links | `nav`, `aria-current` | Tab |

## What usually goes wrong

| Look for | Fix |
|---|---|
| Bold only when active, so widths jump | Same weight, or reserve the bold width |
| Active shown by colour alone | The filled shape counts if it has 3:1 against the track |
| Labels cut off at 320px | Let the row scroll, or shorten the words |

**Done when** clicked fast from end to end, used with arrows, resized, and in the
longest language.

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
