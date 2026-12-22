---
name: ordinary-data-viz
description: 'Designs, builds and fixes single charts and data graphics: the point, the form, labels, colour, phone version and reading exact values. Use for any chart, graph, plot or infographic.'
argument-hint: '[the question and the data, or a path]'
---

# Data visualization

Target: `$ARGUMENTS`

What goes wrong is rarely the chart type. It is a line through a number, a tiny phone
version, a caveat left out, and a look that belongs to no one.

## Gate: what is the point?

1. **Read all of the data:** gaps, an unfinished last period, outliers, and columns
   nobody mentioned, such as a count that says how far to trust a row.
2. **Write the point as one sentence.** It becomes the title.
3. **Does it need a chart?** One number is a sentence. Five values are a table.

## Draw the point, not the data

If the point is a gap, a change or a share, plot **that**, not the two numbers it comes
from. The thing in the title should be the largest shape in the picture.

For gaps, two units, many series or ranges, see `references/cases.md`.

## Start from an example

Open the closest. Take its behaviour, **not its look**.

| `examples/` | Shows |
|---|---|
| `line.html` | a cause marked where it happened, reading by finger or keys |
| `ranked-bars.html` | a real table as the chart, the old value as an outline |
| `gap.html` | a difference drawn directly, missing and running periods |
| `distribution.html` | a spread as 100 dots, and the one group that matters |

## Give it a look

**In a project,** use its fonts, tokens and ground.

**Without one,** decide these three before any code:

1. **The object.** Where will it hang, and what printed or built thing belongs there: a
   timetable, a seed packet, a lab form, a receipt?
2. **The type of that object:** book serif, slab, condensed, typewriter or rounded. A
   neutral sans only if the object uses one.
3. **Its ground and one strong colour.**

A pastel panel, signal yellow with black, or white with a heavy sans and one red means
nobody decided.

**One loud thing** gets the colour. A story line is about 3 times thicker, but bars keep
one thickness, or their area lies. The rest shares one quiet tone. The title is at least
twice the size of the labels.

## Say what the bold version hides

Find what a sceptic would hold against it, and put it in the line under the title or at
the spot.

| If you | Then also say |
|---|---|
| draw a gap or a change | the level, and the gap as a share of it |
| name the extremes | what the rest did: "7 of 9 got faster" |
| show an average of few | how many, and if one of them moves it |
| start a scale above zero | that it does |
| use a second fill or line | what it is, beside it |
| assume or hide something | the assumption. Nothing vital waits for a click |
| group values | the step. More than 1/25 of the range hides the shape |
| show a mix over time | who lost. Lines show it, a stack shifts every band |

Experts also need the axis and their usual measures, such as the median.

## Words

- **Three layers at most:** title, one line with unit, period and the caveat, labels.
- **Say each number once.** Round: 150, not 149.6.
- **Label the thing itself,** not a legend.
- **Mark a cause where it happened.** Only one you were given.

## Nothing touches a number

Values sit outside the marks or in their own column. Targets, averages and gridlines
never run through them. Trend lines go behind the dots. End labels stay 20px apart and
close to their line.

## Draw it twice

A phone gets its own drawing at its real width (`ResizeObserver`): text of 12 to 14px,
labels above bars, fewer ticks, columns on their side, no dot under 4px.

Exact values are read by pointing, touch or arrow keys, and shown in the line under the
title. The text alternative states the finding (`alt-by-purpose`).

## Check it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/check-chart.mjs" chart.html
```

It measures collisions, small text, contrast and clipping, and saves pictures. Fix what
it finds, **open the pictures** and ask:

- With the title covered, do I still see the point? Would a sceptic accept it?
- What can still go?
- Do the numbers in the text match the file, calculated again?

## Done when

The check is clean and you have looked at both widths.

**Report** the point, what you left out, and what is not verified. Several charts on one
page belong to `ordinary-dashboard`.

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
