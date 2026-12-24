---
name: ordinary-copy
description: 'Rewrites interface text: buttons, labels, errors, confirmations and empty states, in the product voice that already exists.'
argument-hint: '[file, component or path]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Copy

Target: `$ARGUMENTS`

**Gate.** Read the text around it first. A consistent voice you would not have
chosen is not a defect.

1. **Read `references/writing.md`.** Note the product's nouns and verbs, its
   capitalisation, and how strings are translated.
2. **Delete before rewriting.** Remove text that repeats the heading, explains a
   control that is already clear, or describes the interface to itself.
3. **Rewrite what is left:**

   | Text | Test |
   |---|---|
   | Button | Can it be answered without reading the dialog? (`verb-first-buttons`) |
   | Error | Does it say what to do next? (`error-copy`) |
   | Empty state | Does it say what goes here and offer one step? (`empty-state-copy`) |
   | Link | Does it make sense alone in a list? (`link-text`) |
   | Toggle | Does it describe the on state? (`toggle-labels`) |

4. **Use one word per concept** everywhere (`consistent-vocabulary`).
5. **Edit the translation source,** and keep variables inside full sentences
   (`no-string-concatenation`).

**Done when** each string passes its test and still fits when it grows by 40%.

**Report** a before and after table. List separately any claim you could not check,
such as a limit, a price or a legal phrase, and leave those unchanged.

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
