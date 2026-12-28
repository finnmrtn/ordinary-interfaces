---
name: ordinary-polish
description: 'Goes over a finished screen: removes what is not needed, then fixes alignment, radius, icons, press states and other small details.'
argument-hint: '[screen or component]'
allowed-tools: Read Glob Grep Bash(python3 *) Bash(npx --yes github:finnmrtn/ordinary-interfaces check *)
---

# Polish

Target: `$ARGUMENTS`

**Gate.** Is the structure settled? If the layout, hierarchy or states are still
wrong, polish is thrown away with them. Name the problem and the command that owns
it, and stop.

1. **Subtract.** Go through every border, icon, caption, shadow, badge and
   animation, and ask what is lost without it. If nothing is, delete it.
2. **Run the cues in `../ordinary-review/references/ai-tells.md`** over the files. With Node, first
   `npx --yes github:finnmrtn/ordinary-interfaces check <files>`, and take its findings as measured.
3. **Then fix, in this order:**

   | Look for | Rule |
   |---|---|
   | Edges that nearly line up | `align-to-shared-edges` |
   | Padding no larger than the gap inside it | `padding-gap-ratio`, use `ordinary-space` |
   | The same radius on a card and on what it contains | `concentric-radius` |
   | More than one depth style | `depth-strategy` |
   | Mixed icon sets or stroke weights | `icon-stroke-weight` |
   | Icons that are centred but look off | `icon-optical-balance` |
   | Hover with no pressed state | `hover-without-press` |
   | Numbers that shift as they change | `numbers-in-motion` |

4. **Consider one special moment,** only if everything else is even
   (`references/delight.md`). Suggest it, do not add it unasked.

**Done when** you have compared before and after at the same size, in both themes.

**Report** what was removed first, then a table of before, after and rule id. If
the screen was already fine, say so.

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
