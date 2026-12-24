---
name: ordinary-motion
description: 'Decides whether something should animate at all, then builds, fixes or removes the motion with exact values and a reduced-motion form.'
argument-hint: '[what should move, or a path to check]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Motion

Target: `$ARGUMENTS`

**Gate.** Stop at the first yes.

| Question | Result |
|---|---|
| Is it started from the keyboard, or used a hundred times a day? | No animation. Remove what is there |
| Is it data someone is reading? | No animation, except a short highlight on a real change |
| Can you not finish "it moves so that the user can..."? | No animation, unless it is a rare moment (`../ordinary-polish/references/delight.md`) |
| Would giving both states the same size remove the jump? | Fix the layout (`seam-principle`) |

Ending here with less code is a good result. Say which row decided it.

**If it should move:**

1. **Look for the project's motion tokens** with `ordinary-scan`. Use them.
2. **Choose duration and curve** from `references/motion.md`, and the mechanism from
   `references/motion-build.md`. Take the simplest that works: a transition, then
   `@starting-style`, then a library that is already installed.
   With springs, a calm one for what follows and a livelier one for what lands
   (`spring-physics`).
3. **Move `transform` and `opacity`.** Anything else needs a reason
   (`animation-performance`).
4. **Write the exit too.** Shorter and quieter than the entrance.
5. **Ship reduced motion and hover gating in the same change** (`reduced-motion`,
   `hover-gating`).

**If it exists and feels wrong,** find the cause before changing the number:

| It feels | Check first |
|---|---|
| slow | the delay, then ease-in, then the duration |
| jumpy when clicked fast | keyframes where a transition should be |
| detached | the transform origin and the direction it came from |
| choppy | which property is animated, then work on the main thread |
| busy | what can be deleted |

Change one thing per round, and state the old and new value.

**Done when** you have triggered it twice quickly, reversed it halfway, and tried
it with reduced motion on.

**Report** the reason it moves, the values, and what was tested. Do not claim it
feels right. Say where to look, and to slow it to 10% in the browser's Animations
panel.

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
