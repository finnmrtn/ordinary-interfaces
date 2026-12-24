---
name: ordinary-rule
description: 'Looks up one design rule by id or topic: the value, its evidence grade and where it stops applying. Use when a rule id is cited or someone asks for a single value.'
argument-hint: '[rule-id or topic]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Look up a rule

Looking for: `$ARGUMENTS`.

1. Search `RULE_INDEX.md` in this folder for the id or the
   topic. Ids look like `touch-target`, `concentric-radius`,
   `padding-gap-ratio`.
2. Find the heading in the file the index points at, and read that one entry, not
   the whole file and not only the number. The `When It Breaks` note is usually the part that decides
   whether the rule applies here at all.
3. If nothing matches, say so and name the closest two rules rather than
   inventing a value. A number this skill does not carry is not a number this
   skill should give.

Report:

- **The value**, with its unit and its condition.
- **The evidence grade.** `[spec]` is normative and required, `[measured]` cites
  a study and should carry the sample where it matters, `[convention]` is
  industry practice with no primary source. Speak about each accordingly:
  "required" and "fails AA" for a spec, "measured at" for a study, "convention
  is" for a convention.
- **Where it stops applying**, from the `When It Breaks` note.
- **The rule id in parentheses**, so the reader can check it.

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
