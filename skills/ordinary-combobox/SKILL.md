---
name: ordinary-combobox
description: 'Builds a field that suggests while typing: autocomplete, searchable select, pick one or several, with loading, no match and creating a new one.'
argument-hint: '[what is being chosen]'
---

# Combobox

Target: `$ARGUMENTS`

**Gate.** Under about 8 options, use radio buttons or a plain select. If the person
knows the answer by heart, such as their birthday, a text field is faster.

**Start from `examples/combobox.html`.** It works without a library. Take its behaviour,
and use the project's own component library, tokens and words. Its looks are only a
placeholder. If there is no project to match, design the whole screen too. **Read
`../ordinary-art/SKILL.md` first** and write down its four decisions. The moving thing
carries the look: go close to it. It is white, large and softly shadowed on one quiet
ground, solid shapes in place of outlines. Its neighbours are smaller, muted, and may
leave the frame. One accent, three to five things in view. No poster. No emoji as
pictures, no cartoons, no instructions paragraph. Check it against
`../ordinary-base/SKILL.md`.

## Behaviour

| Key | Does |
|---|---|
| Typing | opens and filters. The first match is active |
| Down, Up | moves and wraps. Opens the list if closed |
| Enter | takes the active one. If closed, submits the form |
| Esc | closes the list and nothing else |
| Leaving | keeps the last valid choice. Never leaves half a word as the value |

## Build it

1. **Focus stays in the input.** The list is pointed at with `aria-activedescendant`
   (`keyboard-patterns`).
2. **Match without accents or case,** and show names that start with the text first.
3. **Mark the active option** with more than colour, and the chosen one with a check.
4. **No match says so** and what to do. "Create 'Berlin'" if that is allowed.
5. **From a server:** wait about 200ms after typing `[convention]`, keep the old results
   meanwhile, and drop answers that arrive too late.
6. **Several choices** become removable tags. Backspace first selects the last one, then
   removes it.

If the project has a combobox from a headless library, use that one.

## What usually goes wrong

| Look for | Fix |
|---|---|
| Clicking an option closes the list first | Stop `mousedown` from taking focus |
| The list is cut off in a dialog | Put it in the top layer (`anchor-collision`) |
| Zoom on iPhone | 16px text (`ios-input-zoom`) |

**Done when** used only by keyboard, only by touch, with no match, with a slow server,
and with 500 options.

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
