---
name: ordinary-unify
description: 'Finds the same thing built several ways, such as five buttons or three date formats, picks one, and moves the others over.'
argument-hint: '[a kind of element, or a path]'
---

# Unify

Target: `$ARGUMENTS`

**Gate.** Are they really the same thing? Two pieces that look alike but change for
different reasons stay two. If you name one element and there is only one version of it,
there is nothing to do.

## 1. Collect

Search by look, by name and by behaviour, not only by component name. A `div` with
`onClick` is a button too.

| Look at | Typical doubles |
|---|---|
| Parts | buttons, badges, empty states, dialogs, avatars |
| Words | "Remove", "Delete" and "Trash" for one action (`consistent-vocabulary`) |
| Formats | dates, money, names, "just now" |
| Behaviour | here it saves by itself, there with a button |
| Icons | two sets, two line weights (`mixed-icon-sets`) |

Put them side by side: screenshot, place, number of uses, differences.

## 2. Sort each difference

- **On purpose:** a real need. It becomes an option, with a name for the need.
- **Drift:** nobody decided it. It goes.
- **Better:** a variant has solved something, such as focus. The winner takes it over.

If you cannot tell, ask. Show the picture.

## 3. Move over

1. **Choose the winner** by behaviour and accessibility first, then by number of uses.
   Improve it before moving anything.
2. **Few options.** If a component needs more than about 5 switches `[convention]`, it
   is two components, or it should take children.
3. **One place at a time,** most used first, each compared by screenshot.
4. **Delete the old one** in the same piece of work. Both together is worse than before.
5. **Write down the decision** in `DESIGN.md`, see `ordinary-taste`.

**Done when** a search finds one version, and nothing imports the old ones.

**Report** the versions found, the winner and why, what looks different now, and the
ones left alone with the reason.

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
