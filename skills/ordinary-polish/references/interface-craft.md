# System Craft

8 rules on layering and tokens, what separates a system from a pile of
components. All `[convention]`: practitioner craft, mostly from dark-mode product
UI.

---

## `surface-elevation`: Layering Should Whisper · high

> A layer should be felt as closer, not seen as a different colour.

**Numbers.** In dark mode, raise lightness by **2 to 4 points per level** and stop
after four or five levels `[convention]`. Side by side the step is just visible. In
use nobody could name it.

| Element | Level | Because |
|---|---|---|
| Sidebar | same as the page, with a dividing line | a second colour turns one page into two |
| Menu, popover | one above whatever opened it | on the same level it merges with the surface below |
| Text field | a little below its surroundings | it holds something, so it reads as recessed (`raised-vs-inset`) |

**Why it holds.** Shadows need light to block, and a dark surface has little of it.
Lightness takes over the job. Hue should stay the same at every level, or the layers
look like parts from different products.

**Where it doesn't.** A light theme can keep every surface white and separate them
with shadow. A modal over a dimmed page needs no extra step, because the dimming
already separates it.

---

## `border-discipline`: Findable, Not Visible · high

> Someone looking for the edge should find it. Nobody else should notice it.

**In code.** Take the border from the text colour at low alpha, not from a fixed
grey, so it works on every surface it meets:

```css
--border:        color-mix(in oklch, currentColor 10%, transparent);
--border-soft:   color-mix(in oklch, currentColor 6%, transparent);
--border-strong: color-mix(in oklch, currentColor 20%, transparent);
```

Three strengths and a separate focus ring cover a product UI. Form controls are the
exception: where the border is what identifies the control, it needs 3:1
(SC 1.4.11) `[spec]`.

**The test:** squint, or blur a screenshot by a few pixels. The groups should still
be there and the lines should not. (The same test checks `proximity`.)

Where a border exists only to suggest depth, `surfaces.md → shadow-as-border`
replaces it.

**A sub-pixel hairline is a device question, not a style one.** At
`devicePixelRatio: 1` a `0.5px` border rounds up to `1px` or disappears
depending on the engine, so it is specified as `1px` at low opacity and dropped
to `0.5px` only behind `@media (min-resolution: 2dppx)`. The worked example is
in `data-display.md → table-chrome`, where hairlines carry the most weight.

---

## `depth-strategy`: Pick One · high

> Choose one way to say "this is on top" and use it everywhere.

| Way | Good for | Cost |
|---|---|---|
| Lines | tables, editors, admin tools | too many lines become a grid of boxes |
| Shadow | light themes, cards, menus | nearly invisible on dark |
| Surface lightness | dark themes | needs a planned scale |

A product may use lines for structure and one other way for depth. It should not have
some cards with a line, some with a shadow and some with a tint, because then the
difference looks as if it means something and does not.

**Why it holds.** People read a repeated treatment as a rule. Three treatments for
one meaning teach them that the treatment means nothing.

**Where it doesn't.** Light and dark themes can differ, since shadows stop working
on dark. That is one strategy per theme, mapped through the same token.

Keep the radius in proportion to the element (`corner-radius-tone` caps it at half of
the shorter side).

---

## `token-architecture`: The Roles a Product UI Actually Needs · high

> Components ask for a role. Only the theme knows the value.

**The roles**, extending `color.md → color-naming`:

| Group | Roles |
|---|---|
| Text | default, secondary, disabled, on-accent |
| Surface | page, raised, overlay, recessed |
| Line | soft, default, strong |
| Accent | one, with its hover and pressed steps |
| Status | danger, warning, success, info |
| Control | background, line, focus ring |

**Keep control tokens separate from surface tokens**, even when they hold the same
value today. The first time inputs need more contrast than cards, a shared token
forces a change to both.

**Spacing needs the same treatment.** Name the few distances the product uses by
where they go: inside a control, inside a group, between groups, between sections.

**Why it holds.** A role can be re-pointed for dark mode, a brand or a contrast
setting without touching a component. A raw value has to be found and judged one use
at a time.

**The test:** switch the theme. Whatever does not change is a hard-coded value.

**Where it doesn't.** Charts, illustrations and brand marks may use primitives
directly. A role used exactly once is just a longer name for a value.

---

## `interactive-states`: Five, Plus Three for Data · high

> **default · hover · active · focus · disabled.** And for anything rendering
> data, **loading · empty · error**.

**Missing states feel broken**, and this is the most common gap in component work
as well as the cheapest to close. Treatments with numbers are in
`interaction.md → button-design`; the data states in full are `states.md`.

**Gradients and color are never decoration: color must mean something.**

---

## `tabular-numerals`: Fixed-Width Figures Wherever They Stack · medium

> `font-variant-numeric: tabular-nums` on tables, totals, counters, timers,
> badges and prices.

**Why it holds.** Proportional digits have different widths by design, so a
column of figures will not align on the decimal and a live counter visibly
twitches on every update. Tabular figures are drawn to one width specifically to
solve this.

Pair with reserving the width for the plausible maximum, so 9 → 10 does not
resize the container (`motion.md → numbers-in-motion`).

---

## `icon-restraint`: Icons Clarify or Go · medium

> If removing the icon loses no meaning, remove it.

**One icon set, period.** Mixed sets are visible immediately, including to people
who cannot say what is wrong. Standalone icons get a subtle background container
for presence. Sizing, stroke and optical alignment are in `depth-and-icons.md`.

---

## `default-tells`: Recognise Your Own Defaults · medium

> Ordinary is decided. Generic is undecided. They look different.

AI-generated design currently clusters around three looks. Each is legitimate for
*some* brief, and each appears regardless of subject, which is what makes them
defaults rather than choices:

1. **Warm cream background** near `#F4F1EA`, high-contrast serif display, terracotta accent near `#D97757`, the last being Anthropic's own interaction accent, so on a user's brief it reads as a tell.
2. **Near-black background** with a single bright acid-green or vermilion accent.
3. **Broadsheet layout.** Hairline rules, zero radius, dense newspaper columns.
4. **Violet-to-blue gradient with glass.** A gradient from roughly `#6366F1` to `#A855F7`, translucent blurred cards, a radial glow behind a centred hero. The most generated-looking of the four, because the gradient, the glass and the glow arrive together as one preset.

**When the user asks for one of these, build it.** Their direction decides. The rule
is about the parts nobody specified.

**The test:** for each visible choice, finish the sentence "this and not the usual
one, because...". A choice with no ending was a default. Pick the two or three that
matter most and decide them from the subject: its material, its vocabulary, its
audience. Leave the rest plain, because plain is a decision too.

Trying out directions is the `ordinary-explore` skill.
