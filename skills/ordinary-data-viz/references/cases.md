# Harder cases

A guide, not rules. Open the part you need.

## Data that is not whole

| Case | Do | Not |
|---|---|---|
| A period is missing | break the line, or leave the slot empty and name the reason in it | join across it, or show zero |
| The last period is unfinished | draw it differently and date it: "to 14 Dec" | compare it with full periods |
| Totals with gaps | say what is counted: "ten full months" | add up what is there and stay silent |
| Tiny groups | show the count, and drop averages of fewer than about 5 | a bar as solid as the others |
| Rows with unequal weight | size or fade by the count, such as reviews, or leave out the thin ones and say so | treat 3 reviews like 900 |

## Scale

- **Bars start at zero.** Their length is the value.
- **Lines and dots may start elsewhere** when the change matters. Label the ends with
  values, so nobody has to guess.
- **Log scale** for growth rates and for values that span a factor of 100. Only for
  people who read one often. Otherwise use an index.
- **Index to 100** compares growth and hides size. Say so in the line with the unit.
- **Two units** need two charts, stacked, sharing the time axis. A second axis lets you
  make any two lines agree.
- **One outlier squeezes the rest:** let it run off the edge with its value written
  there, or give it its own row.

## Many series

- **Up to 4:** label them all.
- **5 to 10:** one or two in colour, the rest quiet but still named.
- **More:** small multiples with one shared scale, the full set in pale behind each. Or
  show the few that carry the point.
- **Lines that end together:** one shared label, "five others, 102 to 116", beats five
  leader lines.

## Uncertainty

- The range is part of the finding. "Between 140 and 260" belongs in the text.
- A forecast changes its mark, such as an open dot or a broken line, and starts where
  the facts end.
- Say what the range means if you know it: "8 of 10 cases". If you do not, say
  "low to high estimate".

## Relations

- Say how strong it is in plain words: "a little", "hardly", "only up to €100".
- Mark one or two dots the reader will ask about.
- Dots that share a place are moved apart or made see-through.
- Two things moving together is not a cause. Do not write "because".

## Colour

- **Grey plus one** is enough for most charts. Quiet marks still show against the card.
- **Better and worse** never share a colour: `--chart-1` and `--chart-2`.
- **A reference line,** such as 100 or the target, looks different from every data line:
  dashed or in the ink colour, with its name.
- **Good and bad** need a sign or a word as well (`red-green-color-blindness`).
- **Ordered values:** one hue from pale to strong. **Around a middle:** two hues that
  fade to neutral.
- **Marks reach 3:1** against the ground if they carry meaning. Text in a mark's colour
  needs 4.5:1, so it is often a darker version.

## Building it

- **HTML for bars.** Rows in a real `<table>` or list wrap, resize and are read aloud.
- **SVG for lines and dots,** drawn from `clientWidth` in a `ResizeObserver`. A fixed
  `viewBox` that is scaled down shrinks the type with it.
- **Canvas** above about 2,000 marks, with the text still in HTML.
- **Text over a busy part** gets a halo in the ground colour: `paint-order: stroke`,
  a stroke of 4px.
- **Motion:** none on load. A change of data moves each mark from its old place, about
  300ms, and keeps the same mark for the same thing.
