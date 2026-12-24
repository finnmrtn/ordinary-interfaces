---
name: ordinary-scroll
description: 'Adds effects tied to scrolling: progress bars, stacking cards, pinned steps, parallax, without hiding text or taking over the scroll.'
argument-hint: '[the page or section]'
---

# Scroll effects

Target: `$ARGUMENTS`

**Gate.** The effect has to explain something: how far, what belongs together, what
comes next. On a tool people use daily, leave it out. Text that fades in on arrival is
not an effect, it is a delay (`load-animation-on-everything`).

**Start from `examples/scroll.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Two kinds

| | Tied to the position | Started once |
|---|---|---|
| Example | progress bar, stacking cards | a drawing that plays when seen |
| Use | `animation-timeline: scroll()` or `view()` | `IntersectionObserver`, then stop watching |
| Going back up | runs backwards by itself | stays finished |

## Build it

1. **Finish the page without it.** Everything readable, right order, right height. What
   connects the steps, such as a line, numbers or a step bar that marks where you are,
   exists without the effect. With reduced motion the story stays, and changes from step
   to step without travel.
2. **Give the effect something to carry.** One real object that changes from step to
   step says more than text sliding past. The best one is the real thing, such as the
   invoice, the file or the screen itself, shown large and exact. A cartoon or a small
   picture on an empty page looks unfinished.
3. **Add the effect inside `@supports (animation-timeline: view())`** and
   `prefers-reduced-motion: no-preference`. Browsers without it show the finished page.
4. **For a story in steps, pin the picture and the words together,** as in
   `examples/scroll-story.html`. In every position both are in view. The words change
   quickly at the middle, and the picture rests around each step.
5. **Only `transform`, `opacity` and `clip-path`,** and no opacity on text people came
   to read.
6. **Pin with `position: sticky`.** One screen height per step is plenty.
7. **Every link lands on a finished moment,** not halfway through one. Leave a rest
   between two movements.
8. **Keep it small:** parallax under about 10% of the screen height, cards shrinking to
   0.88 at least `[convention]`.

## What usually goes wrong

| Look for | Fix |
|---|---|
| The scroll wheel is slowed or redirected | Remove it. Scrolling belongs to the browser |
| Sticky does nothing | A parent has `overflow: hidden`. Use `clip` |
| A pinned card is taller than a phone screen | Do not pin it there |
| In-page links land in the wrong place | `scroll-padding-top`, and test each link |
| Blurs or shadows animate too | Move a flat layer instead |

**Done when** scrolled slowly, thrown to the end, jumped by link, searched with find in
page, and checked on a slow phone or with the processor slowed 4x.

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
