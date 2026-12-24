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
| **The device** | One graphic idea from the subject, repeated: a grid of dots that is also the data, a tab, a cut, a line that runs through | Blobs, gradients, floating shapes that mean nothing |
| **The palette** | Four or five colours with uneven amounts: one ground, one ink, one that shouts | Every card another pastel |
| **The type** | One family, very large and tight against small and quiet | Five sizes that are nearly the same |

## 3. Build it

1. **Object first.** Real names, real numbers, true states. Dense and small is fine if
   it is exact.
2. **Contrast of density.** A crowded, precise object on a calm ground, or a loud ground
   around a quiet object. Not both loud.
3. **Let the device do a job.** It leads the eye, marks a section or shows a quantity.
4. **Draw with geometry:** circles, bars, pixels, halftone, thin outlines, cropped
   letters. Crop boldly. Things that run off the edge look larger.
5. **Headline** at 48px and up, line height 0.95 to 1.05, spacing about -0.03em
   `[convention]`. A second sentence in a quieter colour does the work of a subtitle.
6. **Break the pattern once per page,** and only once.

## What looks childish, timid or generic

| Look for | Instead |
|---|---|
| White page, grey lines, one small accent | A ground in the main colour, and the object in full strength |
| A decoration next to a plain list | Turn the list itself into the thing: spines, tickets, tracks |
| Emoji or cartoons as pictures | The real object, or pure geometry |
| Sun, plant, rocket, smiling faces | The subject's own material |
| Everything rounded, every colour bright | Sharp and soft mixed, one bright colour |
| Colour in equal amounts | About 70, 20 and 10 percent |
| Purple gradient, glass cards, glow | Flat colour and type |
| Decoration behind text | Decoration beside it, at full strength |
| A texture that takes seconds to draw | CSS, SVG or one small canvas, drawn once. No heavy shader |

**Done when** you can say the idea in one sentence, the page is recognisable with the
logo covered, text passes 4.5:1, and it still works at 390px.

**Report** the idea, the four decisions, what you took from which reference, and what is
a matter of taste for the user to judge.

## Shared by every ordinary skill

- **What wins:** WCAG, then what the user or `DESIGN.md` decided, then the project's
  own tokens, then the values here. Never add a second system to fix one value.
- **Evidence:** `[spec]` is required, `[measured]` has a source, `[convention]` is a
  default, and so is any number without a tag.
- **An id in brackets,** such as (`touch-target`), is a rule. `ordinary-rule` looks it up.
- **Paths** start in this skill's folder, `${CLAUDE_SKILL_DIR}`, and `../` is the
  skill next door. If it is not installed, do the step without it and say so.
- **Before calling it done:** text at 4.5:1, targets of at least 24px, visible focus,
  nothing by colour alone, usable at 320px. Look at it running, or say you could not.
