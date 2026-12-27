---
name: ordinary-adapt
description: 'Moves an existing design to another language, input method, platform or medium, such as Arabic, touch, TV or print, by deciding what the new context changes. For screen widths alone use ordinary-responsive.'
argument-hint: '[target] [to where]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Adapt

Adapting: `$ARGUMENTS`

**Gate.** Name what changes in the new context: how it is held, how it is operated,
how long someone stays, and what they came for. If none of those change, this is
only a width problem: use `ordinary-responsive`.

1. **Read `references/adaptation.md`.** For a native target, also read
   `../ordinary-mobile-home/references/native-mobile.md`.
2. **Sort every element:** keep, move, merge, or drop. The main task must stay
   complete. Dropping something means saying where it can still be reached.
3. **Resize slowly from 320px to 1920px** and note the widths where something
   breaks. Those are the breakpoints (`content-breakpoints`).
4. **Swap the text** for something 40% longer, then mirror it with `dir="rtl"`
   (`translation-growth`).
5. **Drive it with the other input.** Everything on hover needs a way in by touch
   and by keyboard. What you press takes the size of the new device: 44 for a finger, 48
   on Android, 60 on Vision Pro, 66 on Apple TV, 76 in a car (`touch-target`).
6. **Fix the structure** before individual values. A minimum width on a flex child
   is worth more than another media query.

**Done when** the main task works in the new context and nothing scrolls sideways
at 320px.

**Report** a table of element, decision and reason, the widths you checked, and
what you could not check, such as a real device.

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
