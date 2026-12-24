---
name: ordinary-build
description: 'Builds a screen or component: adopts the project system, works structure first and builds the hardest state first.'
argument-hint: '[what you are building]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Build

Building: `$ARGUMENTS`

**Gate.** Is this a dashboard, a table, a form or another surface with its own skill?
Use that one: `ordinary` lists them. Does the project already have this component? Search first. Extending one
beats adding a second. If the direction is still open, use `ordinary-explore`.

1. **Scan.** `python3 "${CLAUDE_SKILL_DIR}/../ordinary-scan/scripts/project-system.py" .` and read `DESIGN.md`
   if there is one. Adopt what exists.
2. **Say what kind of product this is,** in one line, using
   `references/product-types.md`. It sets density and how much motion is allowed.
3. **Write the state list** before any markup (`state-ledger`): each state is to be
   built, or not applicable with a reason.
4. **Structure in greyscale.** One focal point, one primary action, groups made
   with space. If the hierarchy fails without colour, colour will not fix it
   (`greyscale`).
5. **Build the hardest state first,** with the longest name and the most rows. Then
   the others.
6. **Add type and colour** from project tokens, then interaction states: hover,
   focus, pressed, disabled, busy (`interactive-states`).
7. **Add motion last,** and only through the gate in `../ordinary-motion/SKILL.md`.
8. **Check** with `ordinary-a11y`.

Take each value from the project, then from a rule. Not from memory.

**Done when** every row of the state list is built or excused, and you have looked
at the result at 320px and at desktop width.

**Report** what was built, which existing pieces it reuses, the state list, what
you verified and what you could not. Point the user to the two or three places
most likely to need their eye.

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
