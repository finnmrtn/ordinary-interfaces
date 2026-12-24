---
name: ordinary-notifications
description: 'Designs, builds and fixes notifications: what deserves one, which channel, grouping, wording, the inbox, badges and settings.'
argument-hint: '[the product, or one notification]'
---

# Notifications

Target: `$ARGUMENTS`

**Gate.** For each one: what will the person do with it now? If nothing, it is a line in
the history, not a notification. If only the company profits, it is marketing and needs
its own consent.

## Which channel?

| Situation | Use |
|---|---|
| Someone waits for you, and it matters within the hour | push |
| Someone waits, but not urgently | inbox and badge, email if unread |
| Money, security, legal | email, always, and in the product |
| It changes what is on the screen now | change the screen |
| News and tips | a digest, only if wanted |

One event, one channel at a time. Read in one place means read everywhere.

## Rules

- **Who, what, where, in that order:** "Mira commented on May report: Can we ship
  Friday?" Never "You have a new notification".
- **It opens the exact place,** not the start page.
- **Group by thing:** "Mira and 3 others commented on May report". A second event
  updates the first notification.
- **The badge counts what is waiting,** not everything new. Seen clears the badge,
  handled clears the item.
- **Act right there** when it takes one step: approve, reply.
- **Quiet hours** in the person's time zone. Security alerts are the exception.
- **Nothing private on a lock screen** unless chosen.
- **Ask for push permission** when they do something that needs it, not at the first
  start.

## Settings

By topic, each with its channels: "Comments: push, email". Mute one thing directly from
its notification. Few on by default, and each email can be stopped with one click.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Notified about your own action | Leave the actor out |
| 40 at once after an import | One for all of it |
| The thing is gone when opened | Say so, and mark it read |
| All red dots | Red for urgent, or none |

**Done when** you wrote out one busy day for one real person, and each notification on
it earns its place.

**Report** a table of event, channel, sentence and reason, and which ones you removed.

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
