# Ordinary Interfaces

One skill for interface work. 211 rules with exact numbers, each graded by how well
it is evidenced, plus 18 commands that build, refine and check a screen.

## Install

```bash
npx skills add finnmrtn/ordinary-interfaces
```

Works in Claude Code, Codex, Opencode and other agents. As a Claude Code plugin:

```text
/plugin marketplace add finnmrtn/ordinary-interfaces
/plugin install ordinary-interfaces
```

Or by hand. Copy `skills/ordinary-interfaces/` into `.claude/skills/` for one
project, or into `~/.claude/skills/` for all of them.

## Commands

The skill loads itself when a task calls for it. A command runs one job.

```text
/ordinary-interfaces review src/Checkout.tsx
```

Installed as a plugin, each is also a command of its own:
`/ordinary-interfaces:review src/Checkout.tsx`.

**Measure**

| | Does |
|---|---|
| `scan` | Reads the tokens, scales and motion values the project already uses |
| `rule` | Looks up one rule: the value, its grade, and where it stops applying |
| `contrast` | Measures a colour pair, and finds the nearest one that passes |
| `space` | Measures padding against the gap it contains |

**Make**

| | Does |
|---|---|
| `explore` | Builds a few different directions behind a switcher, until you pick one |
| `build` | Builds a screen or component, hardest state first |
| `adapt` | Moves a design to another width, input, language or platform |
| `mobile` | Builds or specifies one native iOS interaction in SwiftUI |

**Refine**

| | Does |
|---|---|
| `type` | Fixes scale, line length, wrapping and numerals |
| `color` | Fixes palette, tokens, dark mode and contrast |
| `motion` | Decides whether something moves, then builds, fixes or removes it |
| `states` | Finds the missing states, stresses the content, fills the gaps |
| `copy` | Rewrites labels, errors, confirmations and empty states |
| `polish` | Removes what is not needed, then fixes the last small things |

**Check**

| | Does |
|---|---|
| `review` | Full review, worst first, every finding measured |
| `a11y` | The seven accessibility gates: pass, fail or unverified |
| `ship` | Pre-launch sweep with one verdict |

**Keep**

| | Does |
|---|---|
| `taste` | Turns your corrections into written rules for the next session |

Each workflow starts with a gate that can stop it, says when it is done, and says
what it could not verify. `motion` often ends by deleting code. That is a good
result.

## Why use it?

Ask an agent for a card and it will guess. Probably `1.4` line-height, probably
`rounded-xl`, probably `#777` for the muted label, which is 4.48:1 on white and
fails AA by one hex digit. The guesses are plausible, which is exactly what makes
them expensive: nothing in the output tells you which numbers were checked.

Every value here is checked and carries its grade. `[spec]` is normative and gets
stated as law. `[measured]` comes from a study and gets cited. `[convention]` is
industry practice with no primary source, and never gets quoted as more than
that. A rule you can't check is a rule you shouldn't trust.

And step 0 is always the project itself. The skill reads your codebase before it
quotes any default, so a 7px radius in a system built on 7px stays 7px instead of
being corrected to 8. The most useful finding is "this breaks your own system,"
not "this differs from my reference."

Ordinary is the goal, and it is not the same as generic. An ordinary interface is
unremarkable *in use*. It behaves the way people expect, its hit areas are where
fingers go, its errors appear where the user is looking. Where an interface
should be distinctive, that judgement is yours, and `taste` writes it down.

## Reference

`SKILL.md` routes to the one file a task needs; nothing else loads.

- **[color](skills/ordinary-interfaces/references/color.md)**: 21 rules. Ramps, tokens, dark mode, and the two contrast gates.
- **[typography](skills/ordinary-interfaces/references/typography.md)**: 23 rules. Measure, leading, hierarchy, web font details.
- **[motion](skills/ordinary-interfaces/references/motion.md)**: 22 rules. Duration, easing, transitions, gestures.
- **[overlays](skills/ordinary-interfaces/references/overlays.md)**: 12 rules. Which element the job calls for, backdrops, sheet drag, dismissal, stacking.
- **[ai-tells](skills/ordinary-interfaces/references/ai-tells.md)**: 10 rules. What marks a UI as agent-built, each with a cue you can grep for.
- **[data-display](skills/ordinary-interfaces/references/data-display.md)**: 9 rules. Table chrome, alignment, density, sticky columns, truncation.
- **[ux-laws](skills/ordinary-interfaces/references/ux-laws.md)**: 20 rules. The most quoted and worst quoted findings in design.
- **[spacing-layout](skills/ordinary-interfaces/references/spacing-layout.md)**: 17 rules. Padding, gaps, grids, breakpoints, RTL, translation growth.
- **[depth-and-icons](skills/ordinary-interfaces/references/depth-and-icons.md)**: 10 rules. Elevation scale, icon sizing, stroke, optical alignment.
- **[states](skills/ordinary-interfaces/references/states.md)**: 10 rules. Empty, loading, error, partial, overflow, offline.
- **[a11y-implementation](skills/ordinary-interfaces/references/a11y-implementation.md)**: 9 rules. Focus, keyboard, ARIA, live regions, hit areas.
- **[writing](skills/ordinary-interfaces/references/writing.md)**: 9 rules. Button labels, errors, empty-state copy, capitalization.
- **[composition](skills/ordinary-interfaces/references/composition.md)**: 9 rules. Hierarchy, emphasis, focal points, optical center.
- **[interaction](skills/ordinary-interfaces/references/interaction.md)**: 8 rules. Buttons, links, inputs, forms, nav, component states.
- **[interface-craft](skills/ordinary-interfaces/references/interface-craft.md)**: 8 rules. Layering, borders, tokens: system versus a pile of components.
- **[surfaces](skills/ordinary-interfaces/references/surfaces.md)**: 5 rules. Radius, depth, press feedback, theme switch.
- **[accessibility](skills/ordinary-interfaces/references/accessibility.md)**: the WCAG cross-index. Which success criterion each rule answers, and the audit order.

Every id is listed one line each in
[RULE_INDEX.md](skills/ordinary-interfaces/RULE_INDEX.md).

- **[beyond-screen](skills/ordinary-interfaces/references/beyond-screen.md)**: 9 rules. Print, packaging, signage and logos.

Next to the rules are guides, which hold judgement and not thresholds:
[product types](skills/ordinary-interfaces/references/product-types.md),
[adaptation](skills/ordinary-interfaces/references/adaptation.md),
[components](skills/ordinary-interfaces/references/components.md),
[building motion](skills/ordinary-interfaces/references/motion-build.md),
[delight](skills/ordinary-interfaces/references/delight.md),
[performance](skills/ordinary-interfaces/references/performance.md),
[native mobile](skills/ordinary-interfaces/references/native-mobile.md),
[mobile motion](skills/ordinary-interfaces/references/mobile-motion.md) and
[SwiftUI patterns](skills/ordinary-interfaces/references/mobile-patterns.md), with ten
[SwiftUI examples](skills/ordinary-interfaces/examples/swiftui).

## Scripts

Dependency-free, read-only, standard library only.

```bash
# Step 0, always: what has this project already decided?
python3 skills/ordinary-interfaces/scripts/project-system.py .

# A colour pair, and the nearest passing value if it fails
python3 skills/ordinary-interfaces/scripts/contrast.py "#777" "#fff" --fix

# Padding against the gap it contains, across a codebase or as one pair
python3 skills/ordinary-interfaces/scripts/spacing.py src
python3 skills/ordinary-interfaces/scripts/spacing.py --pair 16 24
```

`project-system.py` reports the token families, radius and spacing scales, colour
notation, type sizes, breakpoints and motion curves a codebase already uses, plus
whether `:focus-visible`, `prefers-reduced-motion` and `tabular-nums` appear at
all. `contrast.py` gives the ratio and the AA/AAA verdicts, and `--fix` walks a
foreground to the nearest passing value at constant hue. `spacing.py` pairs a
container's padding with the gap between its children wherever both sit on one
element, on the axis the gap actually separates, and reports which spacing
steps the project uses and which fall off the scale.

[CONTRIBUTING.md](CONTRIBUTING.md) has the rule schema and the evidence bar for
pull requests.

## Licence

[MIT](LICENSE), © 2026 Board-ly. Some rules adapt MIT licensed work by Emil Kowalski
and Jakub Krehel, see [NOTICE](skills/ordinary-interfaces/NOTICE.md).
