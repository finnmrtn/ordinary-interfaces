---
description: 'Finds the empty, loading, error, partial, overflow and offline states a UI is missing, stresses it with hostile content, and builds what is absent.'
argument-hint: '[component, screen or path]'
disable-model-invocation: true
allowed-tools: Read Glob Grep Bash(python3 *)
---

# States

`<skill>` is the folder that holds SKILL.md. Installed as a plugin, that is `${CLAUDE_PLUGIN_ROOT}/skills/ordinary-interfaces`.

Target: `$ARGUMENTS`

**Gate.** Does it load, accept or show data that changes? A static component has no
loading state, and adding one is noise.

1. **Read `references/states.md`.** Write the ledger (`state-ledger`): each state is
   designed, missing, or not applicable with a reason.
2. **Search for the usual gaps:** `return null` on empty, a `catch` that only logs,
   a spinner with no delay, a list with no end, an error that clears the form.
3. **Render it with hostile content** on a temporary page, one block per case:

   | Kind | Try |
   |---|---|
   | Text | 1 character, 60 with no spaces, 3 lines, Arabic, only emoji |
   | Numbers | 0, negative, 1,000,000 |
   | Lists | 0, 1, 2 and 500 items |
   | Images | missing, very tall, very wide, transparent on dark |
   | Network | slow, failed, failed twice |

   Skip any kind the component cannot receive.
4. **Look at every block** and write down what visibly broke. A break you only
   predicted is not a finding.
5. **Build the missing states,** starting with the one that costs the user the most:
   lost input, then a filtered list that looks like deleted data, then a dead end.

**Done when** the ledger has no missing row and each hostile case has been seen, or
is marked not verified.

**Report** the ledger and a table of case, what happened and fix. Delete the
temporary page when the user is finished with it.
