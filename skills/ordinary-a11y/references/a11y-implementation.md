# Accessibility in Practice

10 rules. `accessibility.md` is the WCAG cross-index; this is how you build it.

**Most accessibility is free if you use the platform.** Native elements ship with
keyboard support, real labels announce themselves, and a visible focus ring is
one CSS rule. When unsure, take the platform default over a custom rebuild, and
**remove ARIA rather than add it**.

Reviewing means two passes: **keyboard-only**, where every flow completes without
a mouse, then **screen-reader**, where every control announces a name, a role and
its state.

---

## `native-elements-first`: Don't Rebuild What Ships · **critical**

> The first rule of ARIA is not to use ARIA when a native element exists.

- `<button>` for actions, `<a href>` for navigation. **Never `<div onClick>`.**
- A real link supports Cmd/Ctrl/middle-click; an `<a>` without `href` does not, and does not appear in a screen reader's links list.
- **No ARIA is better than bad ARIA.** An incorrect role actively misdescribes the element, where a missing one merely under-describes it.
- **React Native on an iPhone: a slider is `accessibilityRole="adjustable"`.** `role` wins when both are there, and iOS makes nothing of `role="slider"`, so a swipe up or down no longer changes the value. Android and a browser do know it, so give it only to the browser.

SC references (2.1.1, 4.1.2) in `accessibility.md → Code-level checks`.

---

## `focus-visible`: Style the Right Pseudo-Class · **critical**

> `:focus-visible`, not bare `:focus`. Prefer the browser's own indicator.

**Why it holds.** `:focus-visible` carries the browser's heuristic for whether
focus arrived by keyboard or by pointer, keyboard users get a ring, mouse users
usually do not. That heuristic is better maintained than one you would write, and
it is free.

**If you must customise:** a project focus token or an explicit color, verified
**against every adjacent color it crosses, `currentColor` included**. At least a
**2px solid perimeter** or equivalent visible area. **Never `outline: none`
without a verified replacement.** Preserve system colors in forced-colors mode.

A ring one can see is SC 2.4.7 (AA), its 3:1 against what lies next to it is SC
1.4.11 (AA). The size, 2px all around, comes from SC 2.4.13 (AAA), which also asks
for 3:1 between the same place with focus and without. Ring geometry:
`interaction.md → button-design`.

---

## `keyboard-patterns`: Follow the APG · **critical**

| Key | Behaviour |
|---|---|
| Escape | closes overlays |
| Arrow keys | move **within** a composite widget |
| Tab | moves **between** widgets |
| Enter / Space | activate |

**`tabindex` takes exactly two values.** `0` joins the natural tab order; `-1`
allows programmatic focus. **Positive values override document order** and are
almost always a bug (SC 2.4.3), they also compound, since one positive value
pushes every natural element behind it.

**Composite widgets use roving tabindex.** The active item at `0`, every other
at `-1`.

---

## `focus-trap`: Trap on Open, Restore on Close · high

1. Set **`inert`** on the background content.
2. **Move focus inside** on open.
3. **Return focus to the trigger** on close.
4. **`overscroll-behavior: contain`** so the background does not scroll.

**Step 3 is the one that gets skipped**, and skipping it drops a keyboard user at
the top of the document with no indication of where they were.

---

## `hit-area-extension`: Grow the Target, Not the Glyph · high

> The area grows to the size of the device. What you see stays as it is, and the areas
> of two neighbours meet in the middle.

Which size on which device: `interaction.md → touch-target`.

**CSS.** A pseudo-element on the `<button>` or the `<label>`, never on the `<input>`,
because replaced elements do not draw `::before` and `::after` reliably.

```css
.icon-button { position: relative; --target: 24px; --gap: 8px; }
/* any-pointer, because a laptop with a touch screen says that its main pointer is fine */
@media (any-pointer: coarse) { .icon-button { --target: 44px; } }
.icon-button::after {
  content: ""; position: absolute; top: 50%; left: 50%; translate: -50% -50%;
  height: max(100%, var(--target));
  width: max(100%, var(--target));
}
/* In a row each one goes to the middle of the gap and no further. */
.row > .icon-button::after { width: min(max(100%, var(--target)), 100% + var(--gap)); }
```

**React Native.** `hitSlop` is what is missing, on each side.

```tsx
const target = Platform.select({ android: 48, default: 44 });
<Pressable hitSlop={Math.max(0, (target - size) / 2)} />
```

The area ends where the parent ends, says the documentation, and something drawn later
on top wins. So give the parent the room as padding. React Native Web leaves `hitSlop`
out: there an empty `View` with `position: 'absolute'` inside the button does the same.

**SwiftUI.** `frame` makes the room, `contentShape` makes the empty part of it answer.

```swift
Button(action: close) {
  Image(systemName: "xmark")
    .frame(minWidth: 44, minHeight: 44)
    .contentShape(Rectangle())
}
```

**Compose.** Material buttons do it by themselves, and `clickable` answers in 48dp even
when the thing is smaller. Then two can lie on each other, so keep the room in the
layout too. It goes before anything that sets a size.

```kotlin
Icon(Icons.Default.Close, "Close",
  Modifier.minimumInteractiveComponentSize().clickable { close() }.size(24.dp))
```

**Two that are close.** Never let areas overlap: an invisible 44px box around a 20px
control eats its neighbour. Three signs of 24px with a gap of 8px reach 32px across, and
no trick makes that 44. What to do then is in `touch-target`.

**The WCAG exception, exactly.** A target under 24px passes when a circle of 24px on its
centre meets no other target and no circle of another small one. **20px targets need a
4px gap.** So a small control is not a failure by itself: check the spacing, the equal
control, inline, user-agent and essential exceptions first.

**Nothing else catches the press.** Decorative layers get `pointer-events: none`, or a
glow swallows clicks meant for the control under it. And what looks pressable is
pressable all over: a checkbox and its label are one target.

**Test it.** Ask the page from the middle outwards what lies there, with
`document.elementFromPoint(x, y)`, and count how far the answer stays the same.

Sources, read 27 December 2026:
[hitSlop](https://reactnative.dev/docs/view#hitslop),
[Compose](https://developer.android.com/develop/ui/compose/accessibility/api-defaults).

---

## `form-controls`: Label, Type, and Never Block Paste · high

- Every input gets a `<label for>` or a wrapping `<label>`. **A placeholder is never a label.**
- **Label and control share one hit target**, with no dead zone between a checkbox and its text.
- Add **`autocomplete`** with a meaningful `name`, plus the **`type`** and **`inputmode`** that summon the right keyboard.
- **Never block paste.** People paste passwords and one-time codes; blocking it breaks password managers and undermines SC 3.3.8.

---

## `error-announcement`: Enabled Until Submitted · high

- **Keep submit enabled until the request starts**, then disable with a spinner and the original label. A submit disabled until the form is valid gives the user nothing to press and no explanation of why.
- **Validate on submit.**
- Mark failing fields **`aria-invalid="true"`**, point **`aria-describedby`** at the inline error, and **focus the first invalid field**.
- Use native **`disabled`** when a control is genuinely unavailable; reach for **`aria-disabled="true"`** only when it must stay focusable, then block pointer, keyboard and form behaviour in code and style the state explicitly.
- **A tooltip on a natively `disabled` control is unreachable.** Put the text beside it, or use `aria-disabled`.

---

## `live-regions`: Three Mechanisms, Three Jobs · high

| Mechanism | Carries |
|---|---|
| `aria-describedby` | field-specific validation, tied to a control |
| `role="status"` (polite) | non-urgent updates not tied to a control, toasts, result counts |
| `role="alert"` (assertive) | urgent untied errors, **and nothing else** |

**Repeated polite announcements need a stable empty region rendered before its
text updates.** Injecting the region and its content together is why the second
toast frequently goes unannounced, the region was not there to be watched.

**Dynamically inserted alerts vary in support**; test on the screen readers you
actually target. An `assertive` region for a routine toast interrupts whatever
the user was reading.

**React Native has three gaps.** An iPhone knows no live region at all: say it with
`AccessibilityInfo.announceForAccessibility()`. On Android `aria-live` works on a `View`
and does nothing on a `Text`, so write `accessibilityLiveRegion="polite"` there. And
TalkBack skips what has an opacity of 0: words that only it should hear get 0.01, in a
box of 1 by 1.

---

## `unknown-android-role`: A Role Android Does Not Know Ends the App · high `[spec]`

> `accessibilityRole` takes the words on React Native's list and no others. Android
> throws an error at any other, as soon as the element comes on screen.

An iPhone and a browser show nothing, and `as never` keeps TypeScript quiet too. These
words are safe on both systems: `adjustable` `alert` `button` `checkbox` `combobox`
`grid` `header` `image` `imagebutton` `keyboardkey` `link` `list` `menu` `menubar`
`menuitem` `none` `progressbar` `radio` `radiogroup` `scrollbar` `search`
`spinbutton` `summary` `switch` `tab` `tablist` `text` `timer` `togglebutton`
`toolbar`.

| You mean | Write |
|---|---|
| A row to pick from a list | `role="option"` |
| A dialog, an article, a status | `role="dialog"`, `role="article"`, `role="status"` |
| A heading | `accessibilityRole="header"` or `role="heading"` |
| `menuitemradio`, `menuitemcheckbox` | `accessibilityRole="radio"`, `accessibilityRole="checkbox"` |
| `listbox` | `accessibilityRole="list"` |

**`role` takes the words of the web.** It goes before `accessibilityRole`, and it
leaves out a word it does not know where the other one ends the app. It does not mend
a wrong word next to it: Android reads both, so take that one out.

**Where it doesn't.** In a `.web.tsx` file and behind `Platform.OS === 'web'` the words
of ARIA are right, because no phone gets there.

Sources: [accessibilityRole and role](https://reactnative.dev/docs/accessibility#accessibilityrole),
and the [list in React Native's own code](https://github.com/facebook/react-native/blob/main/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/uimanager/ReactAccessibilityDelegate.kt), read in version 0.88.

---

## `alt-by-purpose`: Describe the Job, Not the Picture · **critical**

| Image kind | Alt |
|---|---|
| Decorative | `alt=""` |
| Informative | the **meaning** |
| **Functional** | the **action** |

**A search icon button is `alt="Search"`, not `alt="magnifying glass"`.** The
alternative serves the equivalent *purpose*; for a control, the purpose is what
pressing it does.

Icon-only buttons need a descriptive `aria-label`. **Visible label text must
appear in the accessible name.** Decorative elements get `aria-hidden="true"`,
**never on a focusable element**, which would remove it from the accessibility
tree while leaving it in the tab order.

Full SC 1.1.1 treatment: `interaction.md → wcag-images`.

---

## Page structure and zoom

**Structure is navigation.** Headings describe their sections and form a coherent
outline: one `<h1>`, levels nested without skipping. Expose one visible primary
`<main>` landmark, and where repeated navigation precedes it, make a **"Skip to
content" link the first focusable element**. Anchored headings get
`scroll-margin-top`.

**Survive zoom.** The page works at **200%** and reflows at **320px** without
horizontal scrolling. **`min-height`, never fixed `height`**, on text containers.
Prefer `rem` breakpoints where they fit the codebase, and **never let the
viewport meta cap how far the reader can zoom.**

**Reduced motion**, extending `motion.md → reduced-motion`: wrap motion in
`@media (prefers-reduced-motion: no-preference)` so it is **opt-in**. Under
reduced motion, replace slides and scales with opacity crossfades and drop
parallax and autoplay entirely. Two rules hold **regardless** of the preference:
autoplaying media needs a visible pause control, and toasts carrying an action or
an error stay until dismissed.
