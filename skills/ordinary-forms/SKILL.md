---
name: ordinary-forms
description: 'Designs, builds and fixes forms: which fields to ask, order, labels, validation timing, error recovery, multi-step flows and checkout. Use for any screen where people type or choose and submit.'
argument-hint: '[the form, or a path]'
---

# Forms

Target: `$ARGUMENTS`

A form is a conversation in which one side is not allowed to ask back.

## Gate: earn every field

For each field, say who uses the answer and when. "It might be useful" removes it.
Then try to avoid asking: look it up from a postcode, take it from the account, or
ask later.

## Pick the control

| Answer | Control |
|---|---|
| yes or no, applies at once | switch |
| yes or no, applies on submit | checkbox |
| one of 2 to 5 | radio buttons, all visible |
| one of 6 to 15 | select |
| one of many | a field that filters as you type |
| a known date, such as a birthday | three text fields |
| a date to plan | a calendar |
| a number people know | a text field with `inputmode="numeric"`, no stepper |

## Layout

- **One column.** Two fields share a row only when they are one answer, such as city
  and postcode.
- **Label above, always visible** (`form-tells`). The placeholder shows an example of
  the format, or nothing.
- **Mark the rarer kind.** Mostly required means marking "optional".
- **Field width hints at the length.** A postcode field is short.
- **Group with space and a heading** past about six fields (`chunking`).
- **One main button,** lined up with the fields, naming the result: "Pay €48"
  (`verb-first-buttons`).

## Validation timing

This decides whether the form feels helpful or hostile.

| Moment | Do |
|---|---|
| While typing for the first time | nothing |
| Leaving a field | check it, if something was typed |
| Typing in a field that shows an error | re-check on each key, so the error clears at once |
| Submit | check everything, move focus to the first problem |
| Server says no | keep all input, and put the message at the field |

Keep the button enabled. A dead button does not say what is missing
(`error-announcement`). Hints come before the mistake, not after
(`error-copy`).

## Values

Buttons, links and inputs in detail: `references/interaction.md`.

| Part | Do |
|---|---|
| Text size | 16px or more on phones, or iOS zooms in (`ios-input-zoom`) |
| Height | 44px on touch (`touch-target`) |
| Autofill | A correct `autocomplete` on every personal field (`form-controls`) |
| Paste | Never blocked, and spaces are trimmed for them |
| Error slot | Reserve the line, so the button does not move |
| Sending | Button keeps its width, says what is happening, and cannot send twice |
| Formats | Accept every way people write a phone or card number, and tidy it yourself |

## Several steps

Split when the parts are different topics, or when an answer changes what follows.
Not to make it look short. Each step has a name, back keeps the answers, and the last
one shows a summary with a way to edit each part. Save as they go.

**Checkout:** show the full price before asking for anything, let people buy without
an account, and never clear a card field because another field was wrong.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Placeholder used as the label | A visible `<label>` |
| Inputs outside a `<form>` | A real form, so Enter submits |
| Red borders on fields nobody has touched | Validate on leaving |
| "Invalid input" | Say what to enter instead |
| An error in a toast | At the field (`error-taxonomy`) |
| "Confirm email" as a second field | Show the address back on the next screen |
| Password rules that appear after failing | Show them from the start |

## Done when

You have submitted it empty, with one wrong field, with the server failing, twice
quickly, by keyboard only and with autofill, and nothing typed was ever lost.

**Report** fields removed, before and after for each message, and what is not
verified.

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
