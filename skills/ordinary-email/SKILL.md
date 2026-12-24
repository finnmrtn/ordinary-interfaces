---
name: ordinary-email
description: 'Designs, builds and fixes product emails, such as receipts, invites, resets and digests, so they work in Gmail, Outlook, dark mode and on phones.'
argument-hint: '[the email]'
---

# Product email

Target: `$ARGUMENTS`

**Gate.** Someone did something, or has to do something. If neither, it is marketing:
other consent, other sender, not this skill.

## Content

1. **Subject:** the thing itself, under about 50 characters. "Your receipt for May,
   €24". Not "Important information".
2. **Preview text:** what the subject leaves out. Set it, or the client shows "View in
   browser".
3. **First line:** the answer. Order arrives Friday. Password can be reset here.
4. **One button,** and the address below it as text, for when it does not work.
5. **Why you got this,** and how to stop it, if it can be stopped.

| Kind | Must have |
|---|---|
| Receipt | amount, date, what, tax, number. Complete without the link |
| Invite | who invites, to what, what happens on accepting |
| Reset, login | how long it works, and what to do if it was not you. No other content |
| Digest | the three things that matter. Skipped when there are none |

## Build it

Email clients are old. Outlook on Windows long used Word to draw. All `[convention]`.

- **600px wide,** one column, tables for layout, styles inline.
- **System fonts.** Web fonts often do not load.
- **The button is a padded link** with a background colour, not a picture.
- **Images are often blocked.** It has to make sense without them, with alt text. No
  SVG.
- **Dark mode may change your colours.** Avoid pure white and black, and give a dark
  logo a light edge or surface.
- **Under about 100 KB,** or Gmail cuts it off.
- **A plain text version** as well.
- **Use the project's tool,** such as React Email or MJML, if there is one.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Sent from no-reply | An address someone reads |
| Links work once, and a scanner used them up | Do the action on a button press after opening |
| "Hi {first_name}" | A fallback without a name |
| Time without a zone | Add it |

**Done when** seen in Gmail, Outlook and Apple Mail, light and dark, on a phone, without
images. A browser preview does not count. Say which ones you could not see.

**Report** subject, preview text and first line, and the clients you checked.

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
