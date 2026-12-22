# Building motion

A guide to implementing motion on the web. `motion.md` decides whether, how long and
which curve. This file covers which mechanism and what goes wrong.

## Pick the mechanism

| Situation | Use |
|---|---|
| Hover, press, open and closed, anything that can reverse | CSS transition |
| First appearance of an element | transition with `@starting-style` |
| Loop or fixed sequence nobody interrupts | CSS keyframes |
| Started from code, still no library | `element.animate()` |
| Follows a finger, then springs | Motion, or a small spring of your own |
| Element changes size or place in the layout | Motion `layout`, or FLIP by hand |
| Two whole views | View Transitions, with an instant fallback |
| Tied to scroll position | `animation-timeline`, inside `@supports` |

Do not add a library for a fade.

## Enter and exit without a library

```css
.popover {
  opacity: 1;
  transform: none;
  transition: opacity 180ms var(--ease-out), transform 180ms var(--ease-out),
              display 180ms allow-discrete, overlay 180ms allow-discrete;
}
.popover:not(:popover-open) {
  opacity: 0;
  transform: translateY(4px);
  transition-duration: 120ms;
}
@starting-style {
  .popover:popover-open { opacity: 0; transform: translateY(4px); }
}
```

The closed rule carries the shorter duration, which makes the exit faster. A browser
without `@starting-style` shows the popover at once, which is a fine fallback.

## Height

`height: auto` does not animate from zero by itself. In order of preference: do not
animate it; animate `grid-template-rows` from `0fr` to `1fr` with the child at
`overflow: hidden`; or use `interpolate-size: allow-keywords` as an enhancement. All
three run layout on every frame, so keep the area small.

## Moving something to a new place

FLIP keeps layout work out of the animation. Read the old box, change the layout,
read the new box, then animate the difference away:

```js
const first = el.getBoundingClientRect();
update();
const last = el.getBoundingClientRect();
el.animate(
  [{ transform: `translate(${first.x - last.x}px, ${first.y - last.y}px)` }, { transform: "none" }],
  { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
);
```

Scaling a box this way distorts its text and corners. Counter-scale the children, or
crossfade the contents.

## Motion for React

- `AnimatePresence` has to stay mounted, and its children need stable keys. An index
  as a key makes the wrong row leave.
- Use `initial={false}` so nothing animates on first load.
- Use `mode="popLayout"` when neighbours should close the gap at once.
- `layout` animates by scaling. Set `borderRadius` through `style`, so it can be
  corrected, and use `layout="position"` on text.
- Wrap the app in `<MotionConfig reducedMotion="user">`.

## Clip and mask

`clip-path: inset()` reveals without moving layout. It suits before and after
sliders, hold to confirm, and a tab highlight that recolours the text beneath it.
Animate between shapes with the same number of points.

## Drawing and morphing SVG

- Set `pathLength="1"` and animate `stroke-dashoffset` from 1 to 0. No measuring.
- Transforms on SVG parts need `transform-box: fill-box` and
  `transform-origin: center`.
- To turn one line icon into another, keep the same number of lines in both and move
  each one. Lines you do not need collapse to a point.

## Scroll

Content must be readable if the effect never runs. Start visible, and add the hidden
state only when the script or `@supports` confirms it can reveal it. Play once. Leave
the first screen alone.

## Performance

- `transform` and `opacity` can run without the main thread. `filter` and `clip-path`
  often can. Size, position, margin and shadow cannot (`animation-performance`).
- Animate a shadow by fading a pseudo-element that already has it.
- Read layout first, then write. Alternating them forces a layout each time.
- Stop loops when the element is off screen or the tab is hidden.
- Test with the CPU slowed down 4×, and on a mid-range phone.

## Reduced motion

```css
.panel { transition: opacity 120ms linear; }
@media (prefers-reduced-motion: no-preference) {
  .panel { transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out); }
}
```

Starting from the gentle version means a forgotten case is safe. Check JavaScript
animation separately with `matchMedia`, because CSS does not stop it.

## Finding the fault

1. Slow it to 10% in the Animations panel and name the first wrong frame.
2. Wrong place at the start: origin or starting values. Wrong in the middle: two
   things fading or two timings. Wrong at the end: a layout change on cleanup.
3. Trigger it twice quickly. A restart means keyframes. A jump means it starts from
   an assumed value and not from the current one.
4. Fine alone but choppy in the app: record a performance trace and look for long
   tasks.
5. Change one value, and say which.
