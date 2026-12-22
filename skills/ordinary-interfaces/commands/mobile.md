---
description: 'Builds, applies or specifies one native iOS interaction in SwiftUI: sheets that change shape, shared elements, travelling status, numbers, lists and charts.'
argument-hint: '[interaction or screen]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Mobile

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Interaction: `$ARGUMENTS`

**Gate.** Name the one thing that exists both before and after. If nothing does, it
is not a morph: use the plain screen change and stop there. If it happens many
times an hour, give it a press state and a haptic, and nothing else.

1. **Read `references/mobile-motion.md`.** State what persists, which edge or
   control stays still, and what the direction means.
2. **Match a pattern** in `references/mobile-patterns.md`, and start from its file:

   | Situation | Start from `<skill>/examples/swiftui/` |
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
`motion`.
