---
name: ordinary-calendar
description: 'Designs, builds and fixes calendars, date pickers and booking: which view, choosing dates and ranges, time zones, overlaps, and a phone version.'
argument-hint: '[the calendar or date field]'
---

# Calendar and dates

Target: `$ARGUMENTS`

**Gate.** Does the person need to see time, or only enter a date? A known date, such as
a birthday, is typed into a field. A calendar is for choosing by weekday, distance or
what is free.

## Which view?

| They ask | Show |
|---|---|
| What is next? | an agenda list. The best start on a phone |
| When am I free? | a week with hours |
| Which days, roughly? | a month |
| Which slot can I book? | days with free slots, then times. No empty days |
| How long does each take? | a timeline |

## Rules

- **The week starts where the person lives:** Monday in most of Europe, Sunday in the
  US. Take it from the locale, and 12 or 24 hours too.
- **Write the month as a word.** 03/04 means two different days.
- **Today, chosen and unavailable** look different without colour. Say why a day is
  unavailable.
- **A range** shows its length, "3 nights", while choosing. Clicking an earlier day
  starts over.
- **Overlaps** share the width. From four on, show three and "2 more".
- **Creating:** press for the default length, drag for more, and a form without dragging
  (WCAG 2.5.7 `[spec]`).
- **The month grid needs arrow keys** (`keyboard-patterns`), and a text field beside it
  does the same faster.

## Time zones

| Thing | Store |
|---|---|
| Something that happened | the instant in UTC |
| A future meeting | local time and the zone name, `Europe/Berlin`. Offsets change |
| A birthday, a holiday | only the date, no zone |

- Show the zone when it is not the reader's own: "15:00 your time, 9:00 in New York".
- Days have 23 or 25 hours twice a year where clocks change. Never add 24 hours to get
  tomorrow.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Dates one day off | A plain date was read as UTC midnight |
| A month squeezed onto a phone | Dots per day, and the list below |
| All-day events cover the hours | Their own row on top |
| The current time cannot be found | A line for now, and scroll to it |

**Done when** tested on the days the clocks change, over New Year, with a leap day, in
another zone, with five overlaps and with none.

**Report** the view and why, what is stored, and what is not verified.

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
