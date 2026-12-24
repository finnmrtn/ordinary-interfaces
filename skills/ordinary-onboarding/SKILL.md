---
name: ordinary-onboarding
description: 'Designs, builds and fixes sign-up and first run: getting to the first useful result, which questions to ask, permissions, empty accounts, and what to do instead of a product tour.'
argument-hint: '[the flow, or a path]'
---

# Onboarding

Target: `$ARGUMENTS`

Onboarding ends when someone has got something out of the product, not when the last
screen is closed.

## Gate: name the first win

"They have understood it when they have **[done something real]**." Sent an invoice,
seen their own data, finished one lesson. If you cannot name it, stop and ask. Every
step is judged by whether it brings that closer.

## Cut the path

Write down each step between opening the product and the first win. For each:

| Question | If so |
|---|---|
| Can it happen after the win? | Move it there |
| Can we work it out or pick a good default? | Do that (`default-effect`) |
| Does the answer change what they see next? | Keep it, and show that it did |
| None of these | Delete it |

Account creation can often wait too. Let people try, then offer to save.

## Teach by doing

| Instead of | Do |
|---|---|
| a tour with arrows | a working example they can change |
| an intro carousel | the first real screen |
| a video | one sentence beside the control, when it first matters |
| a checklist of features | the one next step, in the empty state (`empty-state-copy`) |

A checklist works when setup really has several parts. Three to five items, the first
one already done, and it can be dismissed.

## Asking for things

- **Permissions:** ask when the feature is used, after the user tapped something that
  needs it. The system asks only once, so explain first in one sentence. Saying no
  must leave a working app and a way to change it later.
- **Personal questions:** one per screen, big targets, skippable, and say what the
  answer is for.
- **Email codes:** let them paste, autofill and resend. Never lose what they typed.
- **Payment before the win** loses people. If it is needed, say so on the first
  screen.

## Values

| Part | Do |
|---|---|
| Progress | Show it from 3 steps on, with honest steps |
| Back | Always possible, with answers kept (`wcag-forms`) |
| Skip | A visible text button, not a grey hint |
| Choices | Few per screen, with the common one first (`hicks-law`) |
| Motion | Allowed here, since it is seen once. Never blocks a tap (`staged-enter`) |
| Ending | End on their result, not on "You're all set!" (`peak-end-rule`) |

## What usually goes wrong

| Look for | Fix |
|---|---|
| Three slides of benefits before anything works | Delete them. They already installed it |
| "What best describes you?" with no effect | Use the answer or drop the question |
| Notification prompt on first launch | Move it to the first moment it is useful |
| An empty dashboard after sign-up | Land on the first win |
| Closing the app restarts the flow | Resume where they were |
| Invited teammates get the founder's setup | A separate, shorter path |

## Done when

You have timed the path from first open to first win and it is shorter than before,
and it survives: skip everything, refuse every permission, leave halfway and return.

**Report** the first win, steps before and after, what moved later, and what is not
verified. The fields themselves belong to `ordinary-forms`.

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
