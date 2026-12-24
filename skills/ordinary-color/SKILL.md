---
name: ordinary-color
description: 'Fixes colour: palette roles, tokens, contrast, dark mode and the number of accents in use.'
argument-hint: '[file, component or path]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Color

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
   `python3 "${CLAUDE_SKILL_DIR}/../ordinary-contrast/scripts/contrast.py" "#fg" "#bg" --fix`
5. **Change the token,** then look at everything else that uses it.

**Done when** every text and control pair passes in both themes by measurement.

**Report** a table of token, before, after, ratio and rule id.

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
