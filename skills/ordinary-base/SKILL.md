---
name: ordinary-base
description: 'The basic rules every screen has to pass: one focal point, spacing, type, colour, controls, states. Use to set up a new interface, or as a quick check of any screen.'
argument-hint: '[a screen, a path, or nothing for a new project]'
---

# Base rules

Target: `$ARGUMENTS`

**Gate.** Does the project have a system? Run `ordinary-scan` and keep it. These values
are for what it leaves open. A screen with its own skill, such as a dashboard, uses that
one, and these rules underneath.

## The rules

| Topic | Rule | Start with |
|---|---|---|
| Focus | One thing leads, one main button (`fill-one-action`) | Squint. What do you see first? |
| Spacing | Closer means related (`proximity`) | 4, 8, 12, 16, 24, 32, 48, 64 |
| Cards | More padding outside than gaps inside (`padding-gap-ratio`) | 24 around, 16 between |
| Edges | Few shared edges (`align-to-shared-edges`) | Left, and numbers right |
| Text size | Few sizes, clear steps (`type-hierarchy`) | 14, 16, 20, 28, 40 |
| Weight | Two weights | 400 and 600 |
| Lines | 45 to 75 characters (`line-length`) | `max-width: 65ch` |
| Line height | Tighter as text grows (`line-height`) | 1.5 body, 1.15 headline |
| Colour | Greys do the work, one accent means "act" (`one-color-one-meaning`) | 1 accent, plus red for danger |
| Contrast | 4.5:1 for text, 3:1 for control edges `[spec]` | Measure with `ordinary-contrast` |
| Targets | 24px at least `[spec]`, 44px for fingers, 48dp on Android (`touch-target`) | 40px buttons, 44px on phones |
| Depth | Border or shadow, not both (`depth-strategy`) | 1px border |
| Corners | Outside is inside plus padding (`concentric-radius`) | 8 controls, 12 cards |
| Controls | Hover, focus, pressed, disabled, busy (`interactive-states`) | Visible focus, always |
| States | Empty, loading, error, long, none allowed (`state-ledger`) | Empty first |
| Words | Buttons start with the verb (`verb-first-buttons`) | "Save changes" |
| Motion | None is fine. Under 300ms (`animation-duration`) | 150ms for hover |

Numbers without a tag are `[convention]`.

## New project

1. Write the values above as tokens, once, in the project's format.
2. Build a button, field, card and list row with only those tokens.
3. Put them on one real screen with real content before making more.

## Checking a screen

Go down the table. Report only what fails: rule, where, measured value, fix. Worst three
first. For a deep look use `ordinary-review`.

**Done when** every row passes, or is an exception with a reason.

**Report** the failures, what you measured, and what you only judged by eye.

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
