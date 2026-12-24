---
name: ordinary-art
description: 'Gives a page or product an art direction of its own: one idea, one graphic device, a small palette and strong type, without cartoons or stock looks. Use when it is clean but forgettable.'
argument-hint: '[the page or product, and any references]'
---

# Art direction

Target: `$ARGUMENTS`

**Gate.** Is this a page people should remember, such as a landing page, a launch or a
showcase? A tool used all day gets the type and colour from here, and nothing else.

## 1. Read the references

If the user named sites or images, open them. For each, write down ground, type, colour,
graphic device and what stands in the middle. Take what they have in common. Never copy
a logo, a drawing or a layout.

## 2. Decide four things

Write them down before you draw, one line each:

| Decision | Good | Weak |
|---|---|---|
| **The object** | The real thing, exact and in use: the interface, the ticket, the file | An illustration about it |
| **The device** | One graphic idea from the subject, repeated: a line that is also the time, a card that opens, a shape that is also the amount | Blobs, gradients, floating shapes that mean nothing |
| **The palette** | One quiet ground, white for the thing in focus, one ink, one accent | Every section or card another colour |
| **The type** | One family in light weights, one large size and one small | Five sizes that are nearly the same |

## 3. Build it

1. **Object first.** Real names, real numbers, true states. Dense and small is fine if
   it is exact.
2. **Go close.** Find the one moment that matters and frame it as if the camera were near:
   three to five things in view, the focus 1.3 to 1.6 times its neighbours. What is less
   important is muted, or leaves the frame. Cut through a shape or a card, never
   through a word or a control, and let people scroll or drag to the rest.
3. **Solid, not outlined.** Flat filled shapes. The thing in focus is white with one soft
   shadow and a radius of 20 to 32px `[convention]`. Nothing else has a shadow or a border.
4. **Let the device do a job.** It leads the eye, marks a section or shows a quantity.
5. **Empty space is the frame.** Before adding a box, a colour or a label, try distance.
   Then take out one more thing.
6. **Headline** at 32 to 56px on a page, 24 to 28px inside a product, line height
   1.05 to 1.2, weight 400 to 500 `[convention]`. Only one thing on a screen is large.
7. **Break the pattern once per page,** and only once.

## What looks childish, loud or generic

| Look for | Instead |
|---|---|
| It shouts like a poster: blocks of colour, type cut off for effect | One ground, one white thing in focus, one accent. Loud only if the user asks for it |
| Everything has a thin outline, nothing leads | Take the outlines away, make one thing near and solid |
| Quiet, but it could be any product | The subject drawn exactly: its real parts, its real numbers |
| A decoration next to a plain list | Turn the list itself into the thing: a time line, a plan, a score |
| Emoji or cartoons as pictures | The real object, or pure geometry |
| Sun, plant, rocket, smiling faces | The subject's own material |
| Colour in equal amounts | Mostly ground and white, then ink, the accent in one or two places |
| Purple gradient, glass cards, glow | Flat colour and type |
| Decoration behind text | Leave it out, or beside it |
| A texture that takes seconds to draw | CSS, SVG or one small canvas, drawn once. No heavy shader |

**Done when** you can say the idea in one sentence, the page is recognisable with the
logo covered, text passes 4.5:1, and it still works at 390px.

**Report** the idea, the four decisions, what you took from which reference, and what is
a matter of taste for the user to judge.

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
