# Components

A guide to building the pieces: API, pointer behaviour, dragging, timing and when to
use a library. States and controls are in `interaction.md`, layers are in
`overlays.md`, and keyboard and ARIA are in `a11y-implementation.md`.

## Before writing one

Look for the native element, then the project's component, then a headless library
the project already installs. Write your own last. A home-made select usually lacks
type-ahead, a home-made dialog usually loses focus, and nobody notices until a
keyboard user does (`native-elements-first`).

## API

- **Name props by meaning.** `tone="danger"` survives a redesign. `red` does not.
- **One prop per axis, no contradictions.** `isPrimary` with `isGhost` allows a state
  that should not exist. `variant="primary"` does not.
- **Compose instead of configuring.** When a card reaches `showIcon`, `iconPosition`
  and `footerText`, let the caller pass children.
- **Pass through** `className`, `ref`, `id`, `aria-*` and event handlers to the real
  element.
- **Work controlled and uncontrolled,** and pick one on mount.
- **Do not set outer margin.** The parent owns the space around a component.

## Pointer behaviour

- **Act on release, show it on press.** The change appears on pointer down. The
  action runs on click, so sliding off cancels it (WCAG 2.5.2) `[spec]`.
- **Leave no dead gaps.** Two rows with a gap should share the space between them as
  target area.
- **Forgive diagonal movement** toward an open submenu. Keep it open while the
  pointer heads for it.
- **Wait before opening on hover,** about 300ms `[convention]`, and do not wait for
  the next one in the same group. Closing gets a short grace period too.
- **Content on hover can be hovered, dismissed with Esc, and stays** until the user
  leaves it (WCAG 1.4.13) `[spec]`.
- **Do not put essential information only in a tooltip.** Touch users never see it.

## Dragging

1. Start only after a few pixels of movement, so a click stays a click.
2. Call `setPointerCapture`, and ignore a second finger.
3. Follow the pointer exactly. Remember where on the object it was grabbed.
4. Set `touch-action` to the axis you do not handle: `pan-y` for a sideways swipe.
5. On release, decide from distance and speed together (`gesture-physics`).
6. Handle `pointercancel` like a release that did not commit.
7. Offer the same result without dragging: buttons, a menu or arrow keys.

## Timers

- Pause a toast's timer while it is hovered, focused, or in a hidden tab. Errors and
  toasts with an action do not expire (`toast-budget`).
- Delay a loading indicator, then hold it long enough not to flash
  (`loading-strategy`).
- Disable the button once a request is sent, keep its width, and re-enable it on
  failure.
- Debounce the request and not the typing. Ignore answers that arrive out of order.
- Clear every timer when the component goes away.

## Keyboard and wheel

- Check `event.isComposing` before acting on Enter. Otherwise you submit halfway
  through a Japanese or Chinese word.
- Do not take over browser shortcuts or bare letter keys while a field has focus.
- Contain scroll in overlays with `overscroll-behavior: contain`.
- Never block page zoom, and never turn vertical scrolling into something else.

## When to use a library

Use what is installed. Otherwise propose one, name its cost, and wait for a yes.
These are widely used for jobs that are hard to do well by hand. Read the docs of
the installed version before writing against it.

| Job | Options |
|---|---|
| Dialogs, menus, selects, tooltips | Base UI, Radix, React Aria |
| Command menu | cmdk |
| Toasts | Sonner |
| Positioning | CSS anchor positioning, Floating UI |
| Long lists | TanStack Virtual |
| Drag to reorder | dnd kit |
| Springs, exits, shared layout | Motion |
| Changing numbers | NumberFlow |
