---
name: ordinary-collapse
description: 'Opens and closes content in place: accordions, show more, expandable rows, with height that animates to its real size.'
argument-hint: '[what opens]'
---

# Collapse

Target: `$ARGUMENTS`

**Gate.** Is it all right if most people never see this? Price, limits, errors and
requirements stay visible. If nearly everyone opens it, do not hide it.

**Start from `examples/collapse.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **A real button in a real heading,** with `aria-expanded` and `aria-controls`. Or
   `<details>` if it needs no animation.
2. **Animate `grid-template-rows` from `0fr` to `1fr`,** with `min-height: 0; overflow:
   clip` on the child. No measuring, no `max-height: 999px`. It moves layout, so keep it
   to one short section at a time.
3. **260ms open, 200ms closed** `[convention]`. Longer content does not get more time.
4. **Closed content gets `visibility: hidden`** after the transition. The keyboard must
   not reach it.
5. **Keep the header where it was.** Do not close another one above it, or the page
   jumps under the pointer.

| Choice | Default |
|---|---|
| One open, or several | several. People compare |
| First one open | yes, if it is what most came for |
| Label | the question or the thing: "Shipping costs", not "More" |
| Find in page | `hidden="until-found"` if it must be searchable |

## What usually goes wrong

| Look for | Fix |
|---|---|
| Closing seems delayed | That is `max-height`. Use the grid |
| Only the arrow can be pressed | The whole row |
| Padding is left when closed | Put the padding on the inner element |

**Done when** opened and closed twice quickly, by keyboard, with very long content, and
at once under reduced motion.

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
