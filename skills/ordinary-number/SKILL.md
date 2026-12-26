---
name: ordinary-number
description: 'Animates a changing number, such as a counter, price, total or timer, by rolling the digits without the layout jumping.'
argument-hint: '[the number, and when it changes]'
---

# Rolling number

Target: `$ARGUMENTS`

**Gate.** Does the change matter, and does it happen while someone looks? Then roll it.
A figure that is only being read, or one that changes several times a second, just
updates. Never count up from zero on load: for a second the page shows a false value.

**Start from `examples/number.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **Tabular figures** (`tabular-numerals`). Without them the row shakes.
2. **One window per digit,** with 0 to 9 inside it, moved by `transform`.
3. **Match digits from the right.** When 96 becomes 1,046, the ones stay the ones.
4. **Let the locale write the number:** `Intl.NumberFormat`, so separators and the
   currency sit where people expect them.
5. **Hide the digits from screen readers** and put the plain value next to them, updated
   once it has settled.
6. **Under a slider, do not roll every digit.** While the hand moves, write the value
   directly. Roll when it jumps.
7. **Holding plus or minus goes on counting,** after a short wait and then faster, and it
   stops at the last value there is. Letting go anywhere ends it.
8. **400 to 600ms** `[convention]`, and a new value starts from the current position.
9. **With reduced motion** the figure changes at once and fades in briefly, so the
   change is still seen.

In React, NumberFlow does this. If the project has it, use it.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Text beside it jumps when a digit is added | Reserve the width, or align the number to that side |
| Green for up, red for down on every change | Only if up is good, and with a sign or word too (`red-green-color-blindness`) |
| Every step is announced | Announce the result |
| A gap where a new digit will be | Show the digit from the first frame and fade it in, or open its width with it |
| A word or digit is cut off while it changes | Give the window the width of the wider one until it is done |
| Large digits look sliced while they roll | A short fade at the top and bottom edge |

**Done when** it is right after five fast changes, when digits are added and removed,
with a minus sign, and with reduced motion.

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
