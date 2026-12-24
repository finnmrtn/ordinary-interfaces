---
name: ordinary-tokens
description: 'Creates or repairs design tokens: finds hard-coded values, merges near duplicates, names them by job, and moves the code over step by step.'
argument-hint: '[a path, or the tokens to fix]'
---

# Tokens

Target: `$ARGUMENTS`

**Gate.** Run `ordinary-scan` first. If tokens exist and are used, repair them. Do not
start a second set. For a single page, plain CSS variables at the top are enough.

## Three layers at most

| Layer | Example | Who uses it |
|---|---|---|
| Value | `blue-600: #2563eb` | only the next layer |
| Job | `text-muted`, `surface-raised`, `action` | all components |
| Component | `button-height` | that component, and only if it really differs |

Themes change the job layer and nothing else (`color-naming`).

## Do it

1. **Count** every value in use, with places: colours, spacing, sizes, radius, shadow,
   duration.
2. **Group near duplicates.** `#f4f4f5` and `#f5f5f5` are one grey. Show the pairs
   before merging: some differences are on purpose.
3. **Keep the most used value,** unless it fails contrast.
4. **Name by job, not by look.** `text-danger` survives a rebrand, `red` does not. Not
   by place either: `sidebar-gray` ends up everywhere.
5. **Start small:** about 6 text and surface colours, 1 accent, 3 states, 8 spacings, 5
   sizes, 3 radii `[convention]`. A token needs two users.
6. **Move over in slices:** one kind or folder per change, with screenshots before and
   after. They look the same, or the difference is listed.
7. **Keep old names as aliases** for one release, then remove them.
8. **Guard it** with a lint rule against raw values. Otherwise it grows back.

One source, and the rest is generated: CSS variables, Tailwind theme, Swift, Figma
variables.

## What usually goes wrong

| Look for | Fix |
|---|---|
| `gray-100` inside components | A job token |
| `dark:` on every element | The theme belongs in the token |
| 60 tokens, 12 used | Delete the others |
| A token used for its colour, not its job | The right one, or a new job (`token-role-discipline`) |

**Done when** the raw values left are listed with a reason, both themes were looked at,
and the lint rule runs.

**Report** values before and after, what was merged, what looks different, and what is
left.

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
