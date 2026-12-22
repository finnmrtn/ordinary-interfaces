---
description: 'Fixes colour: palette roles, tokens, contrast, dark mode and the number of accents in use.'
argument-hint: '[file, component or path]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Color

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Target: `$ARGUMENTS`

**Gate.** View it in greyscale. If the order of importance disappears, the problem
is size, weight or space. Say so and fix that first (`greyscale`).

1. **Scan,** then read `references/color.md`. Stay in the project's notation.
2. **Give each colour one job** (`one-color-one-meaning`). An accent that marks
   links, buttons, badges and headings marks nothing. One filled action per view
   (`fill-one-action`).
3. **Search for these:**

   | Look for | Rule |
   |---|---|
   | Literal colours inside components | `token-role-discipline` |
   | Red against green as the only difference | `red-green-color-blindness` |
   | Grey text on a tinted surface | `wcag-contrast` |
   | Dark mode made by inverting | `dark-mode-color-adaptation` |
   | Ramps whose hue drifts | `ramp-construction` |

4. **Measure every pair you touch,** in both themes:
   `python3 "<skill>/scripts/contrast.py" "#fg" "#bg" --fix`
5. **Change the token,** then look at everything else that uses it.

**Done when** every text and control pair passes in both themes by measurement.

**Report** a table of token, before, after, ratio and rule id.
