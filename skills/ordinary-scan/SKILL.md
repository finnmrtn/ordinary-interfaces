---
name: ordinary-scan
description: 'Reports the tokens, scales, colour notation, breakpoints and motion values a codebase already uses, so new work adopts them. Run before quoting any default.'
argument-hint: '[path, default .]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Read the project's system first

Run the scanner on the path in `$ARGUMENTS`, or `.` if empty:

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/project-system.py" $ARGUMENTS
```

Then report, in this order:

1. **What the project has decided.** Token families, radius and spacing scales,
   colour notation, type sizes, breakpoints, motion durations and curves.
2. **What is missing.** Absent `:focus-visible`, `prefers-reduced-motion` or
   `tabular-nums` are the three that matter most, because each one is a rule in
   this skill that the project currently cannot satisfy.
3. **Which scales the reference values would collide with.** Name them
   explicitly so later findings can be phrased against the project's own system
   rather than against the reference.

On a shadcn project also run `npx shadcn@latest info --json` for resolved paths
and installed components.

Matching the project comes before every rule here that is not `[spec]`. A 7px radius in
a system built on 7px is correct, and "should be 8px per the grid" is noise. Do
not recommend a value this scan shows the project has already settled.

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
