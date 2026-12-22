---
name: ordinary-data-viz
description: 'Designs, builds and fixes single charts and data graphics: the point, the form, labels, colour, phone version and reading exact values. Use for any chart, graph, plot or infographic.'
argument-hint: '[the question and the data, or a path]'
---

# Data visualization

Target: `$ARGUMENTS`

## Gate: what is the point?

1. **Read all of the data:** gaps, an unfinished last period, outliers, and columns
   nobody mentioned, such as a count.
2. **Write the point as one sentence.** It becomes the title.
3. **Does it need a chart?** One number is a sentence. Five values are a table.

## Draw the point, not the data

If the point is a gap, a change or a share, plot **that**, not the two numbers it comes
from. The thing in the title should be the largest shape in the picture.

**What was asked is drawn,** not left to the footer. Asked about a total, the total gets
the first mark, and its parts follow.

For gaps, two units, many series or ranges: `references/cases.md`.

## Start from an example

Open the closest and start from its code: look, tokens and behaviour.

| `examples/` | Shows |
|---|---|
| `line.html` | a cause marked where it happened, reading by finger or keys |
| `ranked-bars.html` | a real table as the chart, the old value as a thin mark |
| `gap.html` | a difference drawn directly, missing and running periods |
| `distribution.html` | a spread in fine steps, and the one group that matters |

## Order the card

1. **Title:** the finding. Under it, only unit and period.
2. **One main value,** clearly the biggest text, after its short name. Beside it, what it
   means: "+300 ahead", "5 of 7 short", or what to do: "Order today".
3. **One picture.** Choose it from the question: how full, in range, what comes, ahead or
   behind. It repeats no words, and carries only the labels it cannot be read without.
4. **One muted line** for the caveat.

## Give it a look

**In a project,** use its tokens. With shadcn/ui, use its `Card`, its `ChartContainer` and
`--chart-1` to `--chart-5`.

**Without one,** build the calm card, light and dark.

- **One card:** 1px border, radius 12px, hardly any shadow.
- **One sans,** title 18px semibold, main value 30px, line 14px muted, labels 12px.
- **Neutral marks, and colour for what the title names,** on its mark, value and name. One
  thing: `--chart-1`. A second, such as the loser: `--chart-2`, never a darker grey.
- **Thin structure:** three or four horizontal lines in the border colour. No axis line
  except zero, no ticks, no frame.
- **Soft marks:** bars with 4px corners, all one thickness. Story line 2.5px, others 1.5px.

## Say what the bold version hides

Find what a sceptic would hold against it, and put it at the spot or in the
muted line.

| If you | Then also say |
|---|---|
| draw a gap or a change | the level, and the gap as a share of it |
| name the extremes | what the rest did: "7 of 9 got faster" |
| show an average of few | how many, and if one of them moves it |
| start a scale above zero | that it does |
| assume or hide something | the assumption. Nothing vital waits for a click |
| write for experts | their measures on the chart: median, p95 |
| group values | the step. More than 1/25 of the range hides the shape |
| show a mix over time | who lost. Lines show it, a stack shifts every band |

## Words

- **Say each number once,** rounded.
- **Label the thing itself,** not a legend.
- **A note sits within 12px of its mark.** Causes only if you were given them.

## Nothing touches a number

Values sit outside the marks or in their own column. No target or gridline runs through
them. End labels stay 20px apart, close to their line.

## Draw it twice

A phone gets its own drawing at its real width (`ResizeObserver`): text of 12 to 14px,
labels above
bars, fewer ticks, columns on their side, all 16px inside the card. No dot under 4px.

Exact values are read by pointing, touch or arrow keys, in a small bordered tooltip.
The text alternative states the finding (`alt-by-purpose`).

## Check it

```bash
node "${CLAUDE_SKILL_DIR}/scripts/check-chart.mjs" chart.html
```

Fix what it finds, **open the pictures** it saves and ask:

- With the title covered, do I still see the point?
- Do the numbers in the text match the file, calculated again?

## Done when

The check is clean and you have looked at both widths.

**Report** the point, what you left out and did not verify. Several charts on one page
belong to `ordinary-dashboard`.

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
