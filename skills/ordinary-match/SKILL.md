---
name: ordinary-match
description: 'Compares a build with its Figma file, screenshot or reference, measures the differences, and fixes them until they match. Use after or while turning a design into code.'
argument-hint: '[the design, and the page or path]'
---

# Match the design

Target: `$ARGUMENTS`

**Gate.** You need both: the design (a Figma link you can read, an export or a
screenshot) and the page running. With only one, say what is missing. If there is no
design yet, use `ordinary-explore`.

## 1. Read before you measure

- **Map to the project first.** Which component and which token is this? A design value
  of 15px next to a token of 16px is a question, not a new value.
- **Read the intent:** what is fixed, what fills, what hugs, what grows with the text.
- **List what the design does not show:** hover, focus, empty, error, long text, other
  widths. Those need a decision.

## 2. Compare

Same width as the frame, same content, fonts loaded. Take a screenshot and lay it over
the design, or put the numbers side by side with computed styles.

| Check in this order | Tolerance |
|---|---|
| Missing or extra elements, and wording | none |
| Font, size, weight, line height | none |
| Layout: order, alignment, widths | 1px |
| Spacing | 1px |
| Colour, opacity | the same token |
| Radius, border, shadow | none |
| Icons: size, stroke, optical position | 1px |

Text in Figma sits differently in its line box than in a browser. Compare the baseline,
not the box.

## 3. Fix

1. **From big to small.** A wrong line height moves everything below it, so fix it
   before you measure the rest.
2. **Fix the cause:** token, component, then page. No `margin-top: -3px`.
3. **Compare again** after each round. Stop when only listed exceptions are left.

## When the design is wrong

Contrast under 4.5:1, targets under 24px, text that breaks when longer: build it right,
and say so. Do not copy a fault, and do not change it quietly.

**Done when** each difference is fixed, or listed with a reason, at every width that was
designed. Then check one width that was not.

**Report** a table of element, design, build and decision, the open questions for the
designer, and what you could not compare.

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
