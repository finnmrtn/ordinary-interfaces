---
name: ordinary-settings
description: 'Designs, builds and fixes settings and account pages: what deserves a setting, grouping, save behaviour, dependent options, search and dangerous actions.'
argument-hint: '[the settings, or a path]'
---

# Settings

Target: `$ARGUMENTS`

People come here for one thing, rarely, and often annoyed. Help them find it, change
it and trust that it worked.

## Gate: should it be a setting?

| Ask | If yes |
|---|---|
| Would almost everyone pick the same? | Make it the default and drop the setting |
| Can it be changed where it takes effect? | Put it there, and here only as a second way |
| Is it a decision the team could not make? | Make it |

Each setting left is a promise to support both sides of it.

## Group

- **By the user's topic:** Profile, Notifications, Billing, Members. Not "General"
  and "Advanced", which nobody can predict.
- **Say who it affects.** "Your settings" and "Workspace settings" are separate
  areas. Changing something for forty people looks different from changing it for
  yourself.
- **One page per topic,** most used first, on its own URL.
- **Search from about 20 settings on.** Match the words people use, not only the
  label.

## The row

Label, one line on what it does when it is on, control at the end. The current value
is visible without opening anything. The whole row is the target.

- **Name the on state** (`toggle-labels`): "Send read receipts".
- **Say what happens, not what it is.** "People see when you have read a message."
- **Dependent options** appear under their parent, indented. If one is unavailable,
  say why and how to get it.

## Saving

Pick one per page and never mix them.

| Kind | Save |
|---|---|
| Independent switches and choices | At once, with a small "Saved" beside it |
| Text, or fields that only make sense together | A Save button that appears when something changed |
| Something others notice, or that costs money | A step that states the effect first |

An instant save that fails puts the control back and says so at the row
(`optimistic-rollback`). Leaving with unsaved text asks once.

## Dangerous actions

At the end, apart, in plain words. Match the friction to the damage:

| Damage | Do |
|---|---|
| Can be undone | Do it and offer undo |
| Affects only them, for good | A dialog whose button names it: "Delete account" |
| Affects others or destroys data | Say exactly what goes, offer an export, and have them type the name |

Red only on the final button. A page of red warnings teaches people to ignore them.
Cancelling a plan is as easy as starting it.

## What usually goes wrong

| Look for | Fix |
|---|---|
| A switch and a Save button on one page | Pick one way |
| A toast "Settings updated" | Say it at the row |
| Each setting in its own card | One list with dividers (`border-instead-of-surface`) |
| "Enable advanced mode" | Say what it does |
| A disabled control with no reason | The reason, and the way out (`permission-states`) |
| A matrix of 40 notification boxes | Three levels, with details behind one of them |

## Done when

Five people-like requests ("stop the emails", "change my card") each lead to the right
row in one guess or one search, a failed save is visible, and it works by keyboard.

**Report** settings removed, moved and renamed, the save model per page, and what is
not verified.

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
