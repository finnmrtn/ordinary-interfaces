---
name: ordinary-data-table
description: 'Designs, builds and fixes data tables and admin lists: which columns, alignment, density, sorting, selection, bulk actions, truncation and what a table becomes on a phone.'
argument-hint: '[the table, or a path]'
---

# Data table

Target: `$ARGUMENTS`

People use a table to find a row, compare rows, or act on many. Those need different
tables.

## Gate: is it a table?

| Their job | Use |
|---|---|
| Compare the same facts across items | a table |
| Pick one item by looks or name | a list or a grid |
| Read one item in full | a detail page |
| Fewer than about 5 rows with 2 facts each | a definition list |

## Choose columns by job

1. **Identity first:** the name people use, not the id. It links to the item.
2. **Then the columns people sort or decide by.** Ask "would you ever pick a row
   because of this?"
3. **Everything else** goes to the detail view or an optional column.

Five to seven columns is a comfortable width for a laptop `[convention]`.

## Values

For the exact numbers, open the one entry you need in `references/data-display.md`.

| Part | Do |
|---|---|
| Alignment | Text left, numbers right, headers follow their column (`column-alignment`) |
| Rows | Pick one of the three densities for the whole table (`row-density`) |
| Lines | Hairlines between rows, no vertical lines (`table-chrome`) |
| Header | Sticky. The name column sticks too when it scrolls sideways (`sticky-chrome`) |
| Long text | One column may truncate, with the full value reachable (`cell-truncation`) |
| Status | A dot and a word (`status-encoding`) |
| Dates | Relative under a week, with the exact time on focus |
| Empty cell | An en dash. Never blank, never "null" (`partial-data`) |
| Sorting | One sorted column, shown and announced (`sort-affordance`) |

## Acting on rows

- **One action per row is visible,** the rest sit in a menu. An action that shows
  only on hover does not exist on a touch screen.
- **Reserve the checkbox column** so nothing shifts (`selection-without-shift`).
- **Selecting brings up a bar** with the count and the actions: "12 selected".
- **"Select all" says what all means:** "All 50 on this page. Select all 2,310?"
- **When 3 of 20 fail,** keep those 3 selected and say why. Do not report failure
  for all, or success for all.
- **Deleting** offers undo. If undo is impossible, the button names the number:
  "Delete 12 invoices" (`verb-first-buttons`).

## On a phone

Do not shrink it. Choose:

| If people | Then |
|---|---|
| look for one item | turn each row into a two-line list item: name and the deciding value on top, two facts below |
| really compare | keep the table, pin the name, scroll the rest, show part of the next column (`progressive-disclosure-cue`) |

## What usually goes wrong

| Look for | Fix |
|---|---|
| A card around the table around cards | One frame |
| Centred columns | Left or right |
| Every status a filled pill | A dot and a word. Fill only what needs action |
| Search, filters and page reset on back | Keep them in the URL |
| `onClick` on `<tr>` as the only way in | A real link in the name cell (`native-elements-first`) |
| Five icon buttons per row | One visible action and a menu |
| Filters that find nothing show "No data" | Name the filter and offer to clear it (`table-empty-and-loading`) |

## Done when

It has been seen with 0, 1 and 500 rows, a 60-character name, a failed bulk action,
at 320px wide, and used once with only a keyboard.

**Report** the job it serves, columns kept and dropped, and what is not verified.
The filter and search bar belongs to `ordinary-search`.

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
