---
name: ordinary-shortcuts
description: 'Adds keyboard shortcuts to a product: which actions, which keys, sequences, a help list, and staying out of the way while typing.'
argument-hint: '[the product or screen]'
---

# Shortcuts

Target: `$ARGUMENTS`

**Gate.** People do this action many times a day, and it already works without a
shortcut. A shortcut is never the only way.

**Start from `examples/shortcuts.html`.** It works without a library. Take its
behaviour, and use the project's own component library, tokens and words. Its looks are
only a placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Choose the keys

| Kind | Use | Example |
|---|---|---|
| Works everywhere | what people know | Cmd or Ctrl K search, Esc close, `?` help |
| The most common actions | one letter, the first of the word | N for new |
| Going somewhere | two in a row | G then I for inbox |

Leave the browser its keys: T, W, N, L, R with Cmd or Ctrl, and F6. Avoid Ctrl plus Alt,
which types characters on many European keyboards.

## Build it

1. **One list** of key, name and action. It runs the shortcuts and it writes the help.
2. **Nothing single happens while typing:** in fields, in editors, and while an input
   method is composing.
3. **Single keys can be turned off** or changed. WCAG 2.1.4 `[spec]`.
4. **Compare the character, not the key position,** so `?` works on every layout.
5. **A sequence waits one second,** then starts over.
6. **Show the key where the action is,** in the menu and tooltip. That is how people
   learn it.
7. **Act at once.** No animation for something from the keyboard.

## What usually goes wrong

| Look for | Fix |
|---|---|
| `keydown` handlers all over the code | Move them into the list |
| It fires behind an open dialog | The top layer wins |
| "Ctrl" on a Mac | Show ⌘ there |

**Done when** each one works, none works in a text field, the help matches, and they can
be turned off.

**Report** what you built, how to try it, and what is not verified.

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
