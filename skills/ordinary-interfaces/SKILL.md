---
name: ordinary-interfaces
description: 'Builds, refines and reviews interfaces for web, landing pages, native mobile and desktop, using evidence-graded UI rules with exact numbers and a set of commands (build, explore, review, a11y, motion, type, color, states, copy, adapt, mobile, polish, ship and more). Use when building or restyling a screen or component, choosing a UI value (padding, line height, contrast, hit area, duration, radius), adding or fixing animation, handling empty, loading and error states, checking WCAG 2.2, adapting a layout to another device, or when an interface looks generic or feels off.'
argument-hint: '[command] [target]'
---

# Ordinary Interfaces

One skill for interface work: 211 rules that carry an evidence grade, guides for
the judgement calls, and commands that each do one job.

Ordinary means unremarkable in use. The interface behaves the way people already
expect (`jakobs-law`) and matches the system the project already has . It does not mean generic, which is what happens when
nothing was decided (`default-tells`).

## Start here

Request: `$ARGUMENTS`

1. **If the first word is a command below,** read `commands/<name>.md` and follow
   it. The remaining words are its target, and `$ARGUMENTS` inside that file
   means those words.
2. **If there is a request but no command,** pick the one command that fits, say
   which in a line, and follow it. A bare question about a value is `rule`.
3. **If there is nothing at all,** show the command table and ask what they are
   working on.

Run one command at a time. `<skill>` in any file here means the folder holding
this SKILL.md: `${CLAUDE_SKILL_DIR}`.

## Commands

| Command | Does | Changes code |
|---|---|---|
| **Measure** | | |
| `scan` | Reads the tokens, scales and motion values the project already uses | no |
| `rule` | Looks up one rule: value, grade, where it stops applying | no |
| `contrast` | Measures a colour pair, and finds the nearest passing one | no |
| `space` | Measures padding against the gap it contains | no |
| **Make** | | |
| `explore` | Builds a few different directions behind a switcher, until one is picked | throwaway |
| `build` | Builds a screen or component, hardest state first | yes |
| `adapt` | Moves a design to another width, input, language or platform | yes |
| `mobile` | Builds or specifies one native iOS interaction in SwiftUI | yes |
| **Refine** | | |
| `type` | Fixes scale, measure, leading, wrapping and numerals | yes |
| `color` | Fixes palette, tokens, dark mode and contrast | yes |
| `motion` | Decides whether something moves, then builds, fixes or removes it | yes |
| `states` | Finds the missing states, stresses the content, fills the gaps | yes |
| `copy` | Rewrites labels, errors, confirmations and empty states | yes |
| `polish` | Subtracts, then fixes the last small things on a finished screen | yes |
| **Check** | | |
| `review` | Full review, ordered by severity, each finding measured | no |
| `a11y` | The seven gates only: pass, fail or unverified | no |
| `ship` | Pre-launch sweep, ending in one verdict | no |
| **Keep** | | |
| `taste` | Turns your corrections into written rules for the next session | on approval |

Not sure which: a new screen goes `scan`, `build`, `states`, `polish`, `review`.
An existing one that feels off goes `review` first, then the command that owns
the worst finding.

## Which value wins

1. **The seven gates and anything graded `[spec]`.** No house style repeals WCAG.
2. **What the user has decided:** `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, and what
   they say in the conversation.
3. **The project's own system.** Run
   `python3 "<skill>/scripts/project-system.py" .` before quoting a default. A 7px
   radius in a system built on 7px is correct. "This breaks your own scale" is a
   better finding than "this differs from the reference".
4. **The rules in this skill.**

Reuse the project's notation, components and tokens. Never add a second system to
fix one value.

## Evidence grades

| Tag | Meaning | Say |
|---|---|---|
| `[spec]` | Normative: WCAG 2.2, ISO, OpenType, platform minimum | "required", "fails AA" |
| `[measured]` | From a study or a measurement | "measured at", with the source |
| `[convention]` | Industry practice, no primary source | "a reasonable default" |

Never present a `[convention]` as a law, and never hedge a `[spec]`. Cite the rule
id after a claim, as in `(touch-target)`, so it can be checked in `RULE_INDEX.md`.
Guides hold judgement, not rules. Treat an ungraded number in one as a
`[convention]`.

## The seven gates

Checked before anything ships. Detail in `references/accessibility.md`.

1. **Contrast.** 4.5:1 for text, 3:1 for large text (24px, or 18.66px bold) and
   UI components. Rendered value, worst point, both themes. `wcag-contrast`
2. **Never colour alone.** A second channel for every state: text, icon, underline
   or pattern. `red-green-color-blindness`
3. **Hit areas.** 24×24px is the floor. Aim for 44×44 on touch and 40×40 with a
   pointer. `touch-target`
4. **Text alternatives.** Every informative image, icon button and chart, naming
   the job and not the picture. `alt-by-purpose`
5. **Visible focus.** `:focus-visible` styled, 3:1 against its surroundings.
   `focus-visible`
6. **Motion.** Nothing flashes more than three times a second. Reduced motion is
   gentler, not absent. Every animated change leaves a static cue. `reduced-motion`
7. **Reflow.** Works at 320 CSS px and at 200% text zoom. `wcag-layout`

## Working rules

- **Subtract first.** Remove the caption that repeats the heading and the divider
  that spacing already replaces, before restyling anything.
- **One primary action and one focal point per view** (`fill-one-action`).
- **Design with the worst real content,** not the tidiest.
- **Order the work:** structure, then type and colour, then component states, then
  motion, then character. Motion cannot rescue a weak layout.
- **Look at it.** Run the page at a phone width and a desktop width, in each theme,
  once by keyboard. If it cannot be run, say so.
- **Report honestly.** Layout, states and contrast can be verified. Feel cannot, so
  say what needs the user's eye and how to look at it.

## Routing

Load only what the task touches, two files at a time at most.

| Working on | Read |
|---|---|
| **Rules** | |
| Palette, ramps, tokens, dark mode, contrast | `references/color.md` |
| Type scale, leading, measure, wrapping, font details | `references/typography.md` |
| Padding, gaps, grids, breakpoints, RTL, translation growth | `references/spacing-layout.md` |
| Buttons, links, inputs, forms, navigation | `references/interaction.md` |
| Tooltips, popovers, menus, dialogs, sheets, toasts | `references/overlays.md` |
| Radius, shadow borders, image outlines, press feedback | `references/surfaces.md` |
| Elevation, borders, depth strategy, token roles | `references/interface-craft.md` |
| Shadow scale, icon size, stroke, optical alignment | `references/depth-and-icons.md` |
| Whether to animate, duration, easing, gestures | `references/motion.md` |
| Empty, loading, error, partial, overflow, offline | `references/states.md` |
| Tables, density, sticky columns, truncation | `references/data-display.md` |
| Focus, keyboard, ARIA, live regions | `references/a11y-implementation.md` |
| WCAG criteria and audit order | `references/accessibility.md` |
| Labels, errors, empty-state copy | `references/writing.md` |
| Hierarchy, emphasis, focal points | `references/composition.md` |
| Memory, choice, attention, perception | `references/ux-laws.md` |
| Signs that an interface was generated | `references/ai-tells.md` |
| Print, packaging, signage, logos | `references/beyond-screen.md` |
| **Guides** | |
| How a web app, landing page, mobile app and desktop app differ | `references/product-types.md` |
| Moving a design to another width, input, language or medium | `references/adaptation.md` |
| Component API, pointer intent, drag, timers, library choice | `references/components.md` |
| Implementing motion in CSS and JavaScript | `references/motion-build.md` |
| Personality, special moments, sound, haptics | `references/delight.md` |
| Layout shift, loading speed, input delay | `references/performance.md` |
| iOS and Android conventions | `references/native-mobile.md` |
| Principles of native mobile motion | `references/mobile-motion.md` |
| SwiftUI patterns with measured springs | `references/mobile-patterns.md` |
