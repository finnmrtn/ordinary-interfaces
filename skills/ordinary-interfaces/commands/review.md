---
description: 'Full review of a screen, component, diff or screenshot. Findings are ordered by harm, each with a rule id, a measured value and the fix.'
argument-hint: '[file, component, diff or screenshot]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Review

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Target: `$ARGUMENTS`. If empty, review the uncommitted changes. If there are none,
ask.

**Gate.** Say what you can see: running page, code only, or screenshot only. It
limits what you may claim. This command does not edit code.

1. **Scan.** `python3 "<skill>/scripts/project-system.py" .` and read `DESIGN.md`.
   A finding is first "this breaks the project's own system".
2. **Check the seven gates** in SKILL.md.
3. **Run the cues in `references/ai-tells.md`** when the target is a codebase.
4. **Load only the reference files the target touches.**
5. **Measure.** Contrast through `contrast.py`, spacing through `spacing.py`. A
   value you did not measure is marked inferred.
6. **Read the exemption** in each rule before flagging. Full-bleed media, dense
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
