---
name: ordinary-toast-stack
description: 'Builds the stack for several toasts at once: collapsed behind each other, opening on hover, pausing, closing and being announced.'
argument-hint: '[what sends the toasts]'
---

# Toast stack

Target: `$ARGUMENTS`

**Gate.** Several messages can really arrive together. If not, one toast that replaces
the last is enough. Errors people must act on do not belong here. `ordinary-dialog`
decides what is a toast at all.

**Start from `examples/toast-stack.html`.** It works without a library. Take its
behaviour, and use the project's own component library, tokens and words. Its looks are
only a placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Values

| Part | Do |
|---|---|
| Visible | three at most (`toast-budget`) |
| Only plain messages | behind each other, 12px higher and 5% smaller each `[convention]` |
| New state of the same thing | changes the words in place. "Back online" replaces "You're offline" |
| One has an action | all lie open. "Undo" is never hidden behind another toast |
| Time | 5s, with undo 10s. It stands still on hover, on focus and in a hidden tab |
| An error | stays until closed |
| No room | the oldest plain message goes first, an error never |
| Opens | on hover, focus or tap, in 350ms |
| Leaves | in about 200ms, the way it came, or thrown to the side by finger or mouse |

## Build it

1. **One container that is always there,** with `aria-live="polite"`. Added later,
   screen readers miss the first message.
2. **Position from an index.** Each toast has `--i`, and CSS does the rest. A new one
   changes all numbers and everything slides.
3. **Transitions, not keyframes.** The next toast arrives while the last is still
   moving.
4. **Close the gaps between open toasts** with a pseudo-element, or the stack collapses
   under the pointer.
5. **Same message twice?** Count it up: "Archived (3)". Each press on Undo takes back
   one, the latest first.
6. **Undo also lives elsewhere,** such as in the trash. A toast is only the fast way.

Sonner does this in React. If the project has it, use it.

## What usually goes wrong

| Look for | Fix |
|---|---|
| It covers the main button on a phone | Other edge, or above the button |
| Different heights overlap | Measure each one, and add up the offsets |
| It covers half of a phone | Two lines at most, and merge what belongs together |
| Focus disappears with a closed toast | To the next toast, or back to the trigger |

**Done when** five arrive in a second, one is closed in the middle, one arrives while
the stack is open, and the keyboard can reach the actions.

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
