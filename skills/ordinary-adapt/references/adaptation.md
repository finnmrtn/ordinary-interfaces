# Adaptation

A guide to taking a design somewhere else: another width, input, language, platform
or medium. Values are in `spacing-layout.md`.

## Start from the situation, not the size

Ask what changes: distance, grip, input, attention, time and connection. A phone is
not a narrow desktop. It is held in one hand, used for a minute, and often on a bad
network. That decides what stays on the screen. Width only decides where it goes.

For each element choose one, and write it down:

| Decision | When |
|---|---|
| **Keep** | the main task needs it |
| **Move** | needed, but not at once: behind a tab, a sheet or the next step |
| **Merge** | two elements do one job in the smaller space |
| **Change form** | a table becomes a list of records, a sidebar becomes a tab bar |
| **Drop** | the task finishes without it, and it can be reached elsewhere |

Never drop a feature silently because it was hard to fit.

## Structure that survives

- **Let content set the breakpoint** (`content-breakpoints`). Drag the window until
  something breaks and fix that width.
- **Components answer to their container.** A card in a sidebar and the same card in
  a wide column are the same viewport. Use container queries.
- **Give flex and grid children `min-width: 0`.** Without it, one long word widens
  the whole page.
- **Prefer intrinsic sizes.**
  `grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr))` needs no
  media query.
- **Use `dvh` or `svh` for full height on phones.** `100vh` is taller than what is
  visible while the browser bars show.
- **Keep source order equal to reading order.** Visual reordering breaks Tab.
- **Do not lock a height** around text.
- **Give hidden content a cue.** A row that scrolls sideways shows part of the next
  item (`progressive-disclosure-cue`).

## Input is separate from width

A small window can have a mouse and a large tablet can be touch only. Ask the
browser about the pointer:

```css
@media (hover: hover) and (pointer: fine) { /* hover styles, denser rows */ }
@media (any-pointer: coarse) { /* 44px targets, always-visible row actions */ }
```

`pointer` asks about the main one only. A laptop with a touch screen says `fine` there,
so size targets by `any-pointer`. The size for each device, from a phone to a car, is in
`interaction.md → touch-target`.

Anything shown on hover needs a second way in. Anything dragged needs buttons that
do the same (WCAG 2.5.7) `[spec]`.

## Language and direction

- Plan for growth of about 40%, and more for short labels (`translation-growth`).
- Use logical properties: `margin-inline-start`, `inset-inline-end`,
  `text-align: start`.
- Mirror layout and arrows. Do not mirror logos, clocks, media controls or numbers
  (`icons-rtl`).
- Dates, plurals, names and sort order come from `Intl`, not from string code.

## Other media

| To | What changes |
|---|---|
| **Print** | Remove navigation and controls, use black on white, print link targets, stop rows splitting with `break-inside: avoid`. Physical values are in `beyond-screen.md` |
| **Email** | One column near 600px, simple tables, styles inline, real text and not an image of text. Must read well with images blocked |
| **Large screen at a distance** | Size from viewing distance (`viewing-distance`), few items, focus that can be seen across a room, 66pt for what takes the focus on Apple TV |
| **Watch, glasses, car** | One task, few words, and targets of the device (`touch-target`) |
| **Embedded in another site** | Assume nothing about width, fonts or background. Do not trap scroll |

## Check

Drag from 320px to 1920px without stopping only at device presets. Then 200% text
zoom, 400% page zoom, `dir="rtl"`, the longest translation, and landscape on a phone
with the keyboard open.
