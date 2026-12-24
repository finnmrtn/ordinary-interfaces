---
name: ordinary-explore
description: 'Builds two to four genuinely different directions for one piece of UI behind a switcher, then keeps the one the user picks.'
argument-hint: '[what to explore]'
allowed-tools: Read Glob Grep Bash(python3 *)
---

# Explore

Brief: `$ARGUMENTS`

**Gate.** Is the decision really open? If the user already described what they
want, say so and switch to `ordinary-build`. Several answers to a settled question waste
everyone's time.

1. **Narrow it to one piece.** State in a sentence what it is, where it lives and
   what it has to do. "The dashboard" is too big. "The summary at the top of the
   dashboard" is right.
2. **Name the directions before building.** Two to four, each with a plain name and
   the axis it moves on: layout, density, tone, or how it is operated. If two
   differ only in colour or wording, they are one direction.
3. **Run `ordinary-scan`** and build all of them from the project's own tokens and
   components. If the piece exists already, the current version is the first entry,
   unchanged.
4. **Build them on one throwaway route** that production code never imports. Show
   one at a time at full size, with a switcher and arrow keys. Use the same
   realistic content in each, including the longest string you can expect.
5. **Give each the same care.** A rough version loses because it is rough, and that
   teaches nothing about the direction.

**Done when** every direction works, has been looked at in a browser, and can be
reached from the switcher.

**Report** the route, one line per direction on what it is good at and what it
costs, and your recommendation. Then stop and wait for a pick. After the pick,
move only that one into the real code, delete the route and the rest, and offer
`ordinary-taste` if the user gave a reason.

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
