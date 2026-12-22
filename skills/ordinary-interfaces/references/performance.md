# Performance

A guide to what people feel: the page arriving, staying still, and answering.
Animation frames are in `motion-build.md`.

| Metric | Good, at the 75th percentile | People notice |
|---|---|---|
| LCP | 2.5s or less | how long until there is something to look at |
| CLS | 0.1 or less | things moving under their finger |
| INP | 200ms or less | a tap that does nothing |

These are Google's published Core Web Vitals thresholds `[convention]`. Use field
data when it exists. A lab run on a fast laptop is a hint, not a result.

## Layout shift

Reserve the space before the content arrives:

| Cause | Fix |
|---|---|
| Image or video | `width` and `height` attributes, or `aspect-ratio` |
| Late font | `size-adjust` and metric overrides on the fallback, preload one file |
| Ad, embed, banner | a box with a minimum height, or place it over the page |
| Skeleton with another shape | match the real geometry or use a spinner (`loading-strategy`) |
| Changing number | `tabular-nums` and a reserved width (`numbers-in-motion`) |
| Scrollbar appearing | `scrollbar-gutter: stable` |
| Error text under a field | reserve the line |
| Bold on hover or when selected | reserve the bold width with a hidden copy |

To find them: slow the network, turn the cache off, reload, and log what moved.

```js
new PerformanceObserver((list) => {
  for (const e of list.getEntries())
    if (!e.hadRecentInput) console.log(e.value.toFixed(3), e.sources.map((s) => s.node));
}).observe({ type: "layout-shift", buffered: true });
```

The metric skips shifts soon after input. People do not, so check opening menus and
switching tabs by eye.

## Arriving

- Find the largest element on the first screen. Make it discoverable in the HTML, not
  added by script, and give that one image `fetchpriority="high"`.
- Never lazy-load the first screen. Lazy-load what is below it.
- Serve images at the size shown, in a modern format, with `srcset`.
- Subset fonts, ship `woff2`, and use as few files as the design needs.
- Send HTML with the content in it. Do not fetch in a chain.

## Answering

- Show the pressed state at once, then do the work.
- Split tasks longer than 50ms and let the browser paint between the parts.
- Render long lists virtually, but keep find-in-page and keyboard movement in mind.
- Keep typing in local state, and filter or save after it.

## Report

State the page, the device, the network, the number before and after, and whether it
came from the field or a lab. "Feels faster" is not a result.
