---
name: ordinary-detail-page
description: 'Designs, builds and fixes the page of one thing, such as a customer, order, ticket or product: what leads, actions, editing, history and related items.'
argument-hint: '[the page]'
---

# Detail page

Target: `$ARGUMENTS`

**Gate.** What do people come here to find out or do? Look at who opens it and from
where. If it is one fact and one action, a side panel from the list is enough.

## Order

1. **What is it, and how is it doing?** Name, status, and the two or three facts people
   check. Seen without scrolling.
2. **What needs doing?** The next step for this status. A late invoice says "Send
   reminder", a paid one does not.
3. **The content itself.** For an order the items, for a ticket the conversation.
4. **Facts,** grouped by question, not by database table. Leave out empty ones, or offer
   to add them.
5. **What happened,** newest first: who, what, when.
6. **Related things,** with their status, linked.

## Rules

- **One main button,** which changes with the status. The rest go in a menu, deleting
  last and apart.
- **Edit in place** for a single value, a form for things that belong together. Never
  one giant edit mode.
- **Tabs only for different jobs.** People do not open tabs to look around, so nothing
  urgent goes in one.
- **Two columns when wide:** content in the middle, facts beside it. On a phone the
  facts that decide come first.
- **Keep the list:** Back returns to the same place and filter. Offer previous and next
  if people work through it.
- **The address is stable** and can be shared. The page title starts with the name.

## States

| State | Show |
|---|---|
| Deleted or moved | what happened and where to go, not only 404 |
| No access | who can give it (`permission-states`) |
| Changed by someone else | say so, and offer the new version. Do not overwrite |
| Archived | readable, with a way back |
| Brand new | the first useful step in place of empty sections |

## What usually goes wrong

| Look for | Fix |
|---|---|
| 30 fields in equal type | Pick the three that decide |
| Internal ids as the headline | A name people use. The id small, with copy |
| "Updated 2 hours ago" and no more | By whom, and what |
| Six buttons in the header | One, and a menu |

**Done when** checked with the emptiest record, the fullest, the longest name, and
someone without rights.

**Report** the question the page answers, what you moved or removed, and what is not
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
