---
name: ordinary-responsive
description: 'Makes a screen work at every width from 320px to very wide: what stacks, scrolls, collapses or changes shape, with fluid layout and few breakpoints.'
argument-hint: '[a screen or path]'
---

# Responsive

Target: `$ARGUMENTS`

**Gate.** Only the width changes. Another language, input or platform is
`ordinary-adapt`.

## Decide per part, before CSS

| Part | Narrow | Wide |
|---|---|---|
| Navigation | up to 5 destinations in a bottom bar, or a menu | sidebar or top bar |
| Cards | one column | as many as fit at their minimum width |
| Table | the two columns that decide, the rest behind the row | the table |
| Form | one column | still one column |
| Two panels | one at a time, with a way back | side by side |
| Dialog | bottom sheet (`dialog-to-sheet`) | dialog |
| Main button | bottom, within reach | next to what it completes |
| Long text | full width with margins | stop at 65 characters |

Hiding is the last choice. What is hidden must be reachable in another way.

## Build it

1. **Start at 320px.** WCAG 1.4.10: no sideways scrolling, except tables, maps and code
   `[spec]`.
2. **Let the content decide.** `repeat(auto-fit, minmax(min(100%, 280px), 1fr))` needs
   no breakpoint.
3. **Widen slowly.** Add a breakpoint only where it breaks (`content-breakpoints`).
4. **Components ask their container,** `@container`. Pages ask the window.
5. **Fluid sizes for headlines and section spacing:** `clamp(1.75rem, 1.2rem + 2.5vw,
   3rem)`. Keep a `rem` part, so zoom works.
6. **Images:** `aspect-ratio`, `srcset`, `sizes`. On a phone a crop may beat a smaller
   picture.
7. **Full height is `100dvh`** or `svh`, not `100vh`. Add the safe areas.
8. **Very wide:** stop growing, and use the room for margins or a second panel.

## Find the overflow

```js
[...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1)
```

| Usual cause | Fix |
|---|---|
| A flex or grid child will not shrink | `min-width: 0`, `minmax(0, 1fr)` |
| A long word or address | `overflow-wrap: anywhere` |
| Fixed width | `width: min(100%, 480px)` |
| `100vw` with a scrollbar | `100%` |

**Done when** 320, 375, 768, 1024, 1440 and 1920 were looked at, with 200% zoom, a phone
on its side, and the longest content.

**Report** what changes at which width and why, and which devices you did not test.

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
