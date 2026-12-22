---
description: 'Rewrites interface text: buttons, labels, errors, confirmations and empty states, in the product voice that already exists.'
argument-hint: '[file, component or path]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Copy

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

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
