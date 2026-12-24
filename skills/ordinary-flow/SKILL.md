---
name: ordinary-flow
description: 'Maps how someone gets a whole task done across screens, then removes steps, dead ends and repeated questions. Use before designing single screens.'
argument-hint: '[the task, from start to finish]'
---

# Flow

Target: `$ARGUMENTS`

**Gate.** One person, one task, a clear start and end: "A new customer books a first
appointment". If it is only one screen, go to that screen's skill.

## Map what is there

Walk through it, in the product or the code. One row per step:

| Step | They want | They have to | They may ask | Can go wrong |
|---|---|---|---|---|

Include what happens outside: waiting for an email, finding a card, asking the boss.
People get lost there most.

## Then cut, in this order

1. **Remove.** Is the answer used? Can it be known already, or asked later?
2. **Give a default** that suits most, and can be changed.
3. **Merge** steps with the same subject. Split only where the subject changes.
4. **Reorder:** easy and useful first. Ask for an account or money when they have seen
   what it is for.
5. **Then** design what is left.

## Every flow needs

- **A way back** that keeps what was typed.
- **A way to leave and return,** on another device if it takes long.
- **An honest length:** "3 steps", with their names.
- **An end** that says what happened, what comes next and when.
- **A way out of each failure:** declined card, expired link, wrong account.
- **A way in from the middle:** from an email link, logged out, or a second time.

## What usually goes wrong

| Look for | Fix |
|---|---|
| The same question twice | Carry the answer along |
| "Check your email" as a dead end | Send again, change the address, go on meanwhile |
| Login loses the place | Return to exactly there |
| Success page with "Back to home" | The next useful step |

**Done when** every step has a reason to exist, and every failure has a next step.

**Report** the map before and after with the number of steps and fields, what you
removed, and the guesses that real data or users should confirm. Then name the skill for
the first screen to build.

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
