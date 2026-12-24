---
name: ordinary-skeleton
description: 'Builds loading placeholders that match the real content, stay away for fast answers and never flicker or shift the layout.'
argument-hint: '[what loads]'
---

# Skeleton

Target: `$ARGUMENTS`

**Gate.** Do you know the shape of what comes (`loading-strategy`)? If not, use a small
spinner. For a button press, show it in the button. For something over about 10 seconds,
show real progress.

**Start from `examples/skeleton.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Values

All `[convention]`.

| Moment | Do |
|---|---|
| 0 to 200ms | nothing. Most answers are here |
| after 200ms | the skeleton, for at least 400ms |
| content arrives | in place, with a fade under 200ms, or none |
| after about 10s | say that it takes longer, and offer to cancel |

## Build it

1. **Use the real component** with transparent text and a bar behind it. A second one
   drawn by hand will drift from it.
2. **Same height, to the pixel.** Nothing below may move.
3. **Only what is unknown.** Titles, tabs and buttons are there from the start.
4. **Refreshing keeps the old content,** with a quiet sign. A skeleton is for the first
   time.
5. **Hide the bars from screen readers,** set `aria-busy`, and announce "Loading" and
   the result once.
6. **Drop answers that are out of date.** Two quick clicks must not show the first
   result last.
7. **Failure replaces it** with a sentence and "Try again".

## What usually goes wrong

| Look for | Fix |
|---|---|
| Every box pulses on its own | One calm pulse for all. None with reduced motion |
| Twenty rows, then two arrive | Three rows, or the number from last time |
| Skeleton, then spinner, then content | One loading state per area |

**Done when** tested with an answer in 100ms, in 3 seconds, empty, failed, and requested
twice. Measure that nothing shifts.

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
