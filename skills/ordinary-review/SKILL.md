---
name: ordinary-review
description: 'Full review of a screen, component, diff or screenshot. Findings are ordered by harm, each with a rule id, a measured value and the fix.'
argument-hint: '[file, component, diff or screenshot]'
allowed-tools: Read Glob Grep Bash(python3 *) Bash(npx --yes github:finnmrtn/ordinary-interfaces check *)
---

# Review

Target: `$ARGUMENTS`. If empty, review the uncommitted changes. If there are none,
ask.

**Gate.** Say what you can see: running page, code only, or screenshot only. It
limits what you may claim. This command does not edit code.

1. **Run the checker** when the target is code and Node is there:
   `npx --yes github:finnmrtn/ordinary-interfaces check <files or folder>`, with
   `--changed` in their place for uncommitted changes. Take its findings as measured: `!`
   breaks for somebody, the others are worth a look. It is silent where the code is not
   certain, so nothing found is no pass. If it cannot run, say so and go on.
2. **Scan.** `python3 "${CLAUDE_SKILL_DIR}/../ordinary-scan/scripts/project-system.py" .` and read `DESIGN.md`.
   A finding is first "this breaks the project's own system".
3. **Check the seven gates** in `../ordinary-a11y/SKILL.md`.
4. **Run the cues in `references/ai-tells.md`** when the target is a codebase.
5. **Open the one skill for this surface,** such as `ordinary-dashboard`, and check
   against its table of what usually goes wrong.
6. **Measure.** Contrast through `contrast.py`, spacing through `spacing.py`. A
   value you did not measure is marked inferred.
7. **Read the exemption** in each rule before flagging. Full-bleed media, dense
   tables, disabled controls and decoration have real ones.

**Severity**

| Level | Means |
|---|---|
| CRITICAL | a gate fails, or someone cannot finish the task |
| HIGH | misleads, loses work, or repeats across the system |
| MEDIUM | slower or harder than it should be |
| LOW | polish |

**Report** a verdict in one line first: **Blocked**, **Fix first** or **Ship it**.
Then the findings, worst first, 15 at most:

```
CRITICAL  wcag-contrast      Card.tsx:41  #777777 on #fff is 4.48:1, AA needs 4.5:1
                             → #767676 or darker
HIGH      concentric-radius  Card.tsx:12  card and inner panel both 16px, 8px padding
                             → outer 24px
```

- One row per cause, listing every place it appears. Fix the token, not each use.
- Prefer the cheapest fix: delete, then use the platform, then reuse a token, then
  change a value, then add something.
- Do not pad the list and do not give a score. No findings is a valid result.
- Keep the evidence grade. A `[convention]` is never CRITICAL.
- End with what was measured, what was inferred, and what could not be checked.

**Done when** each gate and each file you loaded has a result or a "not checked".
Then stop, and offer the command that owns the worst finding.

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
