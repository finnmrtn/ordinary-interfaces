---
name: ordinary-dashboard
description: 'Designs, builds and fixes dashboards and overview pages: what goes first, which metrics earn a place, chart choice, density and live data. Use for any screen of metrics, KPIs or charts.'
argument-hint: '[the dashboard, or a path]'
---

# Dashboard

Target: `$ARGUMENTS`

A dashboard answers "is everything all right, and if not, where?" A page that only
shows numbers leaves that work to the reader.

## Gate: write down the question

Finish both sentences before touching the layout. Ask if you cannot.

1. "Someone opens this **[how often]** to find out **[question]**."
2. "If the answer is bad, they **[action]**."

No action means it is a report: use a document with a chart in it. Three different
questions mean three pages.

## Pick the shape

| They open it to | Shape | First thing on screen |
|---|---|---|
| check that all is well | **Status** | a sentence: "All 14 services normal" |
| see if we are on track | **Progress** | one number against its target |
| find what needs doing | **Queue** | the list, worst first, with the action in the row |
| work out why something changed | **Explore** | one large chart with filters |

A mixed page is usually a Queue with a number on top.

## Rank, then cut

Give every metric one test: **what would someone do differently if it doubled?** No
answer, no place. Then:

- **One lead.** The answer to the question, clearly larger than everything else
  (`visual-weight`, `von-restorff-effect`). Not four equal cards.
- **Two to four supporting numbers** that explain the lead. Readers hold about four
  things at once (`subitizing`).
- **The rest below, or behind a link.**

Every number carries three things: a **comparison** ("up 12% on last week"), a
**period**, and **how fresh** it is. A number without a comparison is trivia.

## Charts

| To show | Use |
|---|---|
| change over time | a line, five lines at most, the others in grey |
| a ranking or comparison | horizontal bars, sorted, starting at zero |
| parts of a whole | one stacked bar, or just the numbers (`pie-chart-problem`) |
| one value against a limit | a bar with a marked target, never a gauge |
| exact figures | a table |

Label the line itself, not a legend. Title it with the finding: "Refunds doubled in
March" and not "Refunds". Colour marks what matters, and red is only for bad
(`one-color-one-meaning`).

## Values

- Figures are `tabular-nums` (`tabular-numerals`). Right-align them in columns
  (`column-alignment`).
- Round for reading: 12.4k on the card, the exact figure on focus or in the table.
- Card padding is larger than the gap inside it (`padding-gap-ratio`).
- A status has a dot and a word (`status-encoding`).
- Live values never count up and never move the layout (`numbers-in-motion`).

## What usually goes wrong

| Look for | Fix |
|---|---|
| 3 or 4 identical stat cards in a row across the top | Make one the lead. Merge or drop the rest |
| A delta with an arrow and no period | "vs last week" |
| Green for up on churn, cost or errors | Colour by good or bad, not by direction |
| "Welcome back, Anna" as the largest text | The answer goes there |
| A small chart in every card with no axis | Remove it, or make it readable |
| A chart entrance on every refresh | Delete it (`animation-necessity`) |
| Date range chosen per card | One range for the page, kept in the URL |

## States

- **New account:** show the shape with one next step, not a wall of zeros
  (`empty-states`).
- **Zero and missing are different.** "0 refunds" is good news. "No data since
  09:40" is a warning (`partial-data`).
- **Stale:** say when it was last updated once it is old enough to mislead
  (`offline-stale`).
- **One source fails:** that card says so and offers a retry. The page stays.
- **Loading:** hold each card's size and reveal the lead first (`reveal-choreography`).

## Done when

- Someone new can answer the question from the first screen in five seconds. Test it
  by covering everything else.
- It has been seen with zero data, one failed source, and a number ten times larger.

**Report** the question, the chosen shape, what was cut and why, and what is not
verified. The table on the page belongs to `ordinary-data-table`.

## Shared by every ordinary skill

- **What wins:** WCAG, then what the user or `DESIGN.md` decided, then the project's
  own tokens, then the values here. Never add a second system to fix one value.
- **Evidence:** `[spec]` is required, `[measured]` has a source, `[convention]` is a
  default, and so is any number without a tag.
- **An id in brackets,** such as (`touch-target`), is a rule. `ordinary-rule` looks it up.
- **Paths** start in this skill's folder, `${CLAUDE_SKILL_DIR}`, and `../` is the
  skill next door. If it is not installed, do the step without it and say so.
- **Before calling it done:** text at 4.5:1, targets of at least 24px, visible focus,
  nothing by colour alone, usable at 320px. Look at it running, or say you could not.
