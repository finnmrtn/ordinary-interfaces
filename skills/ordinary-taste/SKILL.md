---
name: ordinary-taste
description: 'Turns the design corrections made in this session into written rules with their reasons, and saves the ones the user approves to DESIGN.md.'
argument-hint: '[nothing, or prune]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Taste

Mode: `$ARGUMENTS`. Empty means this session. `prune` means tidy the existing rules.

**Gate.** Only what the user expressed counts. If they corrected nothing, say so and
stop. A rule you believe in is not their taste.

1. **Collect** corrections from the session: things they said, values they changed
   by hand, the same nudge twice, a revert, one option picked over another. Quote
   the words or show the diff.
2. **Drop** bugs, content for one screen, and misunderstandings of the task. Keep
   what someone building a different component here would probably get wrong too.
3. **Find the right width.** "This card has a shadow" is too narrow. "No borders
   anywhere" is too wide. "Raised surfaces use the raised shadow, not a border" is
   a rule.
4. **Add the reason.** Use theirs. If they gave none, suggest one, mark it as a
   guess and ask.
5. **Suggest a check** where code could catch it, such as a lint rule for a banned
   value. A check runs every time.
6. **Show the list and wait.** Write only what is approved.

Write to `DESIGN.md` at the project root, not into this skill, where an update would
erase it. If neither `AGENTS.md` nor `CLAUDE.md` mentions `DESIGN.md`, offer to add
a line that does.

```md
## Surfaces
- **Raised surfaces use `shadow-raised`, never a solid border.**
  Why: borders looked heavy in dark mode. (2026-03-02, "too boxy, use the shadow")
```

For `prune`: propose merging duplicates, resolving contradictions with the user, and
tightening vague rules. Then wait in the same way.

**Done when** each correction is written, rejected or skipped with a reason.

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
