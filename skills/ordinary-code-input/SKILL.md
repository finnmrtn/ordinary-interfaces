---
name: ordinary-code-input
description: 'Builds the field for a one-time code or PIN: six boxes that still paste, autofill, delete and read aloud correctly.'
argument-hint: '[where the code is needed]'
---

# Code input

Target: `$ARGUMENTS`

**Gate.** For a short code someone copies from a message. Card numbers, passwords and
vouchers get a normal field.

**Start from `examples/code-input.html`.** It works without a library. Take its
behaviour, and use the project's own component library, tokens and words. Its looks are
only a placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Build it

1. **One real input, six drawn boxes.** Six inputs break pasting, autofill, deleting and
   screen readers.
2. **`autocomplete="one-time-code"` and `inputmode="numeric"`.** The phone offers the
   code by itself.
3. **Clean what is pasted:** "12 34-56" becomes 123456. Never block pasting
   (`form-controls`).
4. **Check it when the last digit arrives,** once. Keep a button as well.
5. **Wrong code:** keep the digits, say what to do, and let them correct it. Do not
   clear it.
6. **Say where it was sent,** with a way to change that.
7. **"Send a new code"** is always there. If there is a wait, show the seconds.

## Sentences

| Case | Say |
|---|---|
| Too short | "2 digits are missing." |
| Wrong | "That code does not match. Check the last email, or send a new code." |
| Expired | "This code is too old. We sent you a new one." And do it |
| Too many tries | How long to wait, and another way in |

## What usually goes wrong

| Look for | Fix |
|---|---|
| Letters in the code, number keyboard | `inputmode="text"` and `autocapitalize="characters"` |
| Leaving to read the email loses the page | Keep the step on reload |
| Six boxes run over at 320px | Let them shrink |

**Done when** typed, pasted with spaces, corrected in the middle, sent again, and filled
in by a phone. Say if you had no phone.

**Report** what you built, how to try it, and what is not verified.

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
