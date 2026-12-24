---
name: ordinary-mobile-motion
description: 'Builds, applies or specifies one native iOS interaction in SwiftUI: sheets that change shape, shared elements, travelling status, numbers, lists and charts.'
argument-hint: '[interaction or screen]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Mobile motion

Interaction: `$ARGUMENTS`

**Gate.** Name the one thing that exists both before and after. If nothing does, it
is not a morph: use the plain screen change and stop there. If it happens many
times an hour, give it a press state and a haptic, and nothing else.

1. **Read `references/mobile-motion.md`.** State what persists, which edge or
   control stays still, and what the direction means.
2. **Match a pattern** in `references/mobile-patterns.md`, and start from its file:

   | Situation | Start from `examples/` |
   |---|---|
   | A sheet changes size between steps | `MorphingSheet.swift` |
   | A pill grows into a card | `PillExpand.swift` |
   | A row or card appears on the next screen | `SharedElement.swift`, `CardToScreen.swift` |
   | Loading should end where the result lives | `TravellingStatus.swift` |
   | An amount, count or label changes | `TextAndNumbers.swift` |
   | Items regroup or reorder | `Collections.swift` |
   | A chart is scrubbed | `ChartScrub.swift` |
   | One hero moment with a colour backing | `GradientBacking.swift` |

   If none fits, answer the questions at the end of `mobile-motion.md`.
3. **Use the project's springs and haptics** if it has them. `Motion.swift` is for
   projects that have none. The examples need iOS 17.
4. **Ask once what to deliver,** unless it is clear: a standalone view with a
   preview, a change to the current screen, or a written spec.
5. **Build it from one state change** in one animation. No chained delays, because
   people tap halfway through.
6. **Give it a Reduce Motion form** and one haptic per step.

**Done when** it compiles, and has been run forward, backward and interrupted. If
there is no Mac or simulator here, call the result an uncompiled draft.

**Report** the pattern, what persists, the spring values, and what was not tested.
Tell the user to turn on Debug, then Slow Animations, in the Simulator and which
moment to watch.

React Native, Compose and web reuse the reasoning but not the code. For web, use
`ordinary-motion`.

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
