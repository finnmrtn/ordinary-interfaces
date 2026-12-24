---
name: ordinary-search
description: 'Designs, builds and fixes search, filters, result lists and command menus: the field, suggestions, ranking, zero results and keyboard use.'
argument-hint: '[the search, or a path]'
---

# Search

Target: `$ARGUMENTS`

People use search when they know what they want and not where it is. Speed and
forgiveness matter more than looks.

## Gate: search, filter or neither?

| They | Give them |
|---|---|
| know its name | search |
| know what it is like | filters |
| know what they want to do | a command menu |
| have fewer than about 20 items | a good list. No search |

If people search for the same few things each time, those belong in `ordinary-navigation`.

## The field

- **Visible as a field** when search is a main way in. An icon alone is for when it
  is not.
- **Says what it searches:** "Search invoices".
- **On focus,** show recent searches before anything is typed.
- **`type="search"`**, a clear button, and `/` or Cmd+K as a shortcut, shown in the
  field.
- **The query stays** after searching, and lives in the URL.

## Results

| Part | Do |
|---|---|
| Timing | Local results at once. For remote ones wait about 150ms after a key, and ignore late answers |
| While loading | Keep the old results, dimmed. No flash of empty (`loading-strategy`) |
| Order | Exact name, then starts with, then contains. Recent and used first on a tie |
| Forgive | Case, accents, spaces, small typos, plural |
| Show why | Mark the matching part with weight, not only colour |
| Mixed kinds | Grouped by kind, best group first, a few each |
| Count | "24 results", announced politely (`live-regions`) |

## Nothing found

The most important screen in search. Never only "No results".

1. Repeat the query, so a typo is seen.
2. Name the filters that are on, with one button to remove them (`empty-states`).
3. Offer the closest match, or a way to create it: "Create client 'Mayr'".

## Filters

- **Offer the ones that split the list usefully.** A filter nobody uses is clutter.
- **Show the active ones** as removable items above the results, plus "Clear all".
- **Show counts,** and do not offer choices that lead to nothing.
- **Desktop applies at once. A phone uses a sheet** with "Show 24 results" as its
  button.
- **Within one filter "or", between filters "and".**

## Command menu

- Opens and closes **without animation** (`animation-necessity`).
- First result is already selected, so Enter always does something.
- Arrows move, Enter runs, Esc goes one level back and then closes
  (`keyboard-patterns`).
- Before typing: recent commands, then what is useful on this page.
- Each row shows its shortcut, so people stop needing the menu.
- Dangerous commands ask first.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Search that needs the exact spelling | Tolerate typos |
| Results jump while someone is about to click | Hold the order of what is shown |
| Enter does nothing until a result is hovered | Preselect the first |
| Filters lost on back | In the URL |
| Enter while composing Japanese or Chinese submits | Check `isComposing` |
| A spinner on every key | Keep the old results |

## Done when

Tried with a typo, one letter, 60 letters, an accent, nothing found, a slow network,
and from start to end without a mouse.

**Report** which kind of finding it serves, the ranking you used, and what is not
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
