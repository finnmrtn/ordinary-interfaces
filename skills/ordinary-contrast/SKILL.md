---
name: ordinary-contrast
description: 'Measures a colour pair against WCAG 2.2 and reports the ratio. With --fix it returns the nearest passing colour in the same hue. Use instead of estimating contrast.'
argument-hint: '<foreground> <background> [--fix]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Contrast

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/contrast.py" "<foreground>" "<background>"   # add --fix for the nearest pass
```

Take the two colours from `$ARGUMENTS` and keep the quotes. Without them the shell
reads `#777` as a comment.

The script is dependency-free and read-only. It reports the ratio and pass or
fail for normal text, large text and UI components; `--fix` returns the nearest
passing foreground with the hue kept.

When reporting the result:

- **4.5:1 is normal text. 3:1 is large text (≥24px regular, ≥18.66px bold) and UI
  components.** Say which threshold applies to the pair in question rather than
  quoting all three.
- **Measure the rendered value.** A token is not a colour: opacity, a blend mode
  or a gradient beneath it changes what the eye receives. Measure the worst point
  of a gradient, and each theme independently.
- **4.5:1 is a `[spec]` value, not a preference.** Do not hedge it, and do not
  round 4.48 up.

If `$ARGUMENTS` is empty, ask for the two colours rather than guessing.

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
